-- ========================================================
-- TAHAP 0 — PENGAJUAN IZIN / CUTI / SAKIT + PERBAIKAN DASAR PAYROLL
-- SIAP · Dawet Rengganis
-- ========================================================
--
-- MASALAH YANG DIPERBAIKI BERKAS INI
--
-- Tabel attendance sejak awal menerima status Izin, Sakit, dan Cuti, tetapi
-- satu-satunya yang pernah menulis ke sana adalah tombol clock-in — dan
-- clock-in hanya bisa menulis Hadir atau Telat. Tidak ada form izin, tidak
-- ada layar koreksi. Akibatnya status itu tidak pernah terpakai.
--
-- Di mesin payroll ada baris: const st = d.status || 'Alpha'. Hari terjadwal
-- tanpa baris absensi dihitung Alpha. Jadi sakit dengan surat dokter, izin
-- yang disetujui owner, dan membolos tanpa kabar tercatat sama persis —
-- dan ketiganya memotong upah, menggerus tunjangan kinerja lewat SOP yang
-- "terlewat", serta menghanguskan bonus disiplin.
--
-- ATURAN YANG DIPUTUSKAN OWNER (14 Des 2026)
--
--   Cuti disetujui ............. dibayar penuh, bonus aman
--   Sakit + surat dokter ....... dibayar penuh, bonus aman
--   Sakit tanpa surat .......... tidak dibayar, bonus hangus
--   Izin ....................... tidak dibayar, bonus hangus
--   Alpha ...................... tidak dibayar, bonus hangus
--
--   Jatah cuti ................. 12 hari kerja per tahun kalender
--   Maksimal per bulan ......... 2 kali pengambilan
--   Maksimal sekali ambil ...... 2 hari berturut-turut
--   Yang menyetujui ............ HANYA owner
--
-- Hari yang tidak masuk tidak dinilai SOP-nya, apa pun statusnya: tidak ada
-- SOP yang bisa dikerjakan di hari seseorang tidak bekerja.
--
-- CARA MENJALANKAN
--   Buka Supabase → SQL Editor → tempel seluruh isi berkas ini → Run.
--   Aman dijalankan berulang kali.
-- ========================================================


-- ========================================================
-- 1. BUCKET PRIVAT UNTUK SURAT DOKTER
-- ========================================================
-- Surat dokter adalah data kesehatan karyawan. Bucket 'nota-struk' yang
-- dipakai mitra bersifat PUBLIK — siapa pun yang menebak URL-nya bisa
-- membukanya. Surat dokter tidak boleh ke sana. Bucket di bawah privat:
-- hanya service role (server) yang bisa membacanya, dan halaman owner
-- membukanya lewat tautan bertanda tangan yang kedaluwarsa.
insert into storage.buckets (id, name, public)
values ('berkas-izin', 'berkas-izin', false)
on conflict (id) do nothing;


-- ========================================================
-- 2. KOLOM TAMBAHAN DI ABSENSI
-- ========================================================
-- dibayar : apakah hari ini dibayar. Diisi saat persetujuan izin.
--           Hadir/Telat selalu true. Alpha selalu false.
--           Cuti true. Sakit true HANYA bila surat dokter dilampirkan.
-- sumber  : dari mana baris ini berasal — supaya bisa ditelusuri siapa
--           menulis apa saat ada yang bertanya soal gajinya.
alter table public.attendance add column if not exists dibayar boolean;
alter table public.attendance add column if not exists sumber text
  not null default 'clockin';
alter table public.attendance add column if not exists catatan text;
alter table public.attendance add column if not exists dikoreksi_oleh text;
alter table public.attendance add column if not exists dikoreksi_at timestamptz;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'attendance_sumber_check'
  ) then
    alter table public.attendance add constraint attendance_sumber_check
      check (sumber in ('clockin','izin','koreksi','sistem'));
  end if;
end $$;

-- Baris lama: semuanya hasil clock-in, jadi semuanya hari yang dibayar.
update public.attendance
   set dibayar = true
 where dibayar is null
   and status in ('Hadir','Telat');


-- ========================================================
-- 2b. DUA PARAMETER PAYROLL YANG SELAMA INI TIDAK BISA DIUBAH
-- ========================================================
-- Mesin payroll memakai tarif lembur per jam dan persentase BPJS, tetapi
-- kolomnya tidak pernah ada di payroll_settings — jadi keduanya terkunci di
-- nilai bawaan kode. Ditambahkan di sini supaya layar pengaturan di Tahap 1
-- punya sebelas parameter yang lengkap, bukan sembilan.
alter table public.payroll_settings
  add column if not exists lembur_per_jam int not null default 15000;
alter table public.payroll_settings
  add column if not exists bpjs_persen_bulanan int not null default 4;


-- ========================================================
-- 3. PENGAJUAN IZIN / CUTI / SAKIT
-- ========================================================
create table if not exists public.leave_requests (
  id            uuid primary key default gen_random_uuid(),
  employee_id   uuid not null references public.employees(id) on delete cascade,
  jenis         text not null check (jenis in ('Cuti','Sakit','Izin')),
  tgl_mulai     date not null,
  tgl_selesai   date not null,
  alasan        text,
  surat_path    text,                       -- path di bucket privat 'berkas-izin'
  status        text not null default 'menunggu'
                check (status in ('menunggu','disetujui','ditolak','dibatalkan')),
  dibayar       boolean,                    -- ditetapkan saat disetujui
  hari_kerja    int,                        -- hari terjadwal non-OFF, dihitung saat disetujui
  catatan_owner text,
  diputus_oleh  text,
  diputus_at    timestamptz,
  created_at    timestamptz not null default timezone('utc'::text, now()),
  constraint leave_rentang_benar check (tgl_selesai >= tgl_mulai),
  -- Aturan owner: sekali ambil cuti maksimal 2 hari berturut-turut.
  -- Sakit tidak dibatasi — orang bisa sakit seminggu.
  constraint leave_cuti_maks_2_hari
    check (jenis <> 'Cuti' or (tgl_selesai - tgl_mulai) <= 1)
);
create index if not exists idx_leave_emp_tgl
  on public.leave_requests(employee_id, tgl_mulai);
create index if not exists idx_leave_status
  on public.leave_requests(status, tgl_mulai);

alter table public.leave_requests enable row level security;
-- Sengaja tanpa policy anon/authenticated, sama seperti seluruh tabel HR:
-- akses hanya lewat API server memakai service role, peran diperiksa di route.


-- ========================================================
-- 4. SISA KUOTA CUTI
-- ========================================================
-- Kuota dihitung dalam HARI KERJA, bukan hari kalender: cuti yang jatuh di
-- hari OFF seseorang tidak memakan jatahnya. Ini mengikuti cara payroll
-- menghitung — hari tanpa jadwal atau berkode OFF memang dilewati.
create or replace function public.hr_sisa_cuti(
  p_employee_id uuid,
  p_acuan       date default current_date
) returns jsonb
language sql
security definer
set search_path = public
as $$
  with batas as (
    select date_trunc('year',  p_acuan)::date as awal_tahun,
           (date_trunc('year',  p_acuan) + interval '1 year')::date  as akhir_tahun,
           date_trunc('month', p_acuan)::date as awal_bulan,
           (date_trunc('month', p_acuan) + interval '1 month')::date as akhir_bulan
  ),
  terpakai as (
    select coalesce(sum(l.hari_kerja), 0) as hari
      from public.leave_requests l, batas b
     where l.employee_id = p_employee_id
       and l.jenis  = 'Cuti'
       and l.status = 'disetujui'
       and l.tgl_mulai >= b.awal_tahun
       and l.tgl_mulai <  b.akhir_tahun
  ),
  bulan_ini as (
    select count(*) as kali
      from public.leave_requests l, batas b
     where l.employee_id = p_employee_id
       and l.jenis  = 'Cuti'
       and l.status = 'disetujui'
       and l.tgl_mulai >= b.awal_bulan
       and l.tgl_mulai <  b.akhir_bulan
  )
  select jsonb_build_object(
    'jatah_tahun',      12,
    'terpakai',         terpakai.hari,
    'sisa',             greatest(12 - terpakai.hari, 0),
    'ambil_bulan_ini',  bulan_ini.kali,
    'maks_per_bulan',   2,
    'sisa_ambil_bulan', greatest(2 - bulan_ini.kali, 0)
  )
  from terpakai, bulan_ini;
$$;


-- ========================================================
-- 5. KEPUTUSAN OWNER ATAS PENGAJUAN
-- ========================================================
-- Seluruh keputusan terjadi di dalam satu transaksi dengan baris pengajuan
-- TERKUNCI. Tanpa kunci itu, dua klik beruntun pada tombol "Setujui" bisa
-- menulis absensi dua kali dan memakan jatah cuti dua kali.
--
-- Kuota diperiksa ULANG di dalam kunci, bukan hanya di layar: layar bisa
-- menampilkan sisa kuota yang sudah basi.
create or replace function public.hr_putuskan_izin(
  p_id      uuid,
  p_setuju  boolean,
  p_catatan text,
  p_oleh    text
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v         public.leave_requests%rowtype;
  v_hari    int := 0;
  v_dibayar boolean;
  v_kuota   jsonb;
  v_ditulis int := 0;
begin
  select * into v from public.leave_requests where id = p_id for update;
  if not found then raise exception 'PENGAJUAN_TIDAK_DITEMUKAN'; end if;
  if v.status <> 'menunggu' then raise exception 'PENGAJUAN_SUDAH_DIPUTUS:%', v.status; end if;

  if not p_setuju then
    update public.leave_requests
       set status = 'ditolak', dibayar = false, catatan_owner = p_catatan,
           diputus_oleh = p_oleh, diputus_at = now()
     where id = p_id;
    return jsonb_build_object('ok', true, 'status', 'ditolak');
  end if;

  -- Hari kerja yang benar-benar terkena: hari terjadwal yang bukan OFF.
  select count(*) into v_hari
    from public.schedules s
   where s.employee_id = v.employee_id
     and s.tanggal between v.tgl_mulai and v.tgl_selesai
     and s.kode <> 'OFF';

  if v.jenis = 'Cuti' then
    v_kuota := public.hr_sisa_cuti(v.employee_id, v.tgl_mulai);
    if (v_kuota->>'sisa_ambil_bulan')::int < 1 then
      raise exception 'KUOTA_BULAN_HABIS:%', v_kuota->>'ambil_bulan_ini';
    end if;
    if v_hari > (v_kuota->>'sisa')::int then
      raise exception 'KUOTA_TAHUN_HABIS:%', v_kuota->>'sisa';
    end if;
  end if;

  -- Satu-satunya pembeda sakit dibayar dan tidak: surat dokternya ada atau tidak.
  v_dibayar := case
    when v.jenis = 'Cuti'  then true
    when v.jenis = 'Sakit' then (v.surat_path is not null and v.surat_path <> '')
    else false
  end;

  -- Tulis absensi HANYA untuk hari kerja terjadwal. Hari OFF tidak perlu
  -- barisnya: payroll memang melewatinya.
  insert into public.attendance (employee_id, tanggal, status, dibayar, sumber, catatan, updated_at)
  select v.employee_id, s.tanggal, v.jenis, v_dibayar, 'izin',
         'Pengajuan ' || v.jenis || ' disetujui', now()
    from public.schedules s
   where s.employee_id = v.employee_id
     and s.tanggal between v.tgl_mulai and v.tgl_selesai
     and s.kode <> 'OFF'
  on conflict (employee_id, tanggal) do update
    set status = excluded.status, dibayar = excluded.dibayar,
        sumber = 'izin', catatan = excluded.catatan, updated_at = now();
  get diagnostics v_ditulis = row_count;

  update public.leave_requests
     set status = 'disetujui', dibayar = v_dibayar, hari_kerja = v_hari,
         catatan_owner = p_catatan, diputus_oleh = p_oleh, diputus_at = now()
   where id = p_id;

  return jsonb_build_object(
    'ok', true, 'status', 'disetujui', 'dibayar', v_dibayar,
    'hari_kerja', v_hari, 'absensi_ditulis', v_ditulis
  );
end;
$$;


-- ========================================================
-- 6. PERIKSA HASIL
-- ========================================================
select
  (select count(*) from information_schema.columns
    where table_name = 'attendance'
      and column_name in ('dibayar','sumber','catatan','dikoreksi_oleh','dikoreksi_at')
  ) as kolom_absensi_baru,            -- harus 5
  (select count(*) from information_schema.tables
    where table_name = 'leave_requests') as tabel_pengajuan,   -- harus 1
  (select count(*) from pg_proc
    where proname in ('hr_sisa_cuti','hr_putuskan_izin')) as fungsi_baru,  -- harus 2
  (select count(*) from storage.buckets where id = 'berkas-izin') as bucket; -- harus 1
