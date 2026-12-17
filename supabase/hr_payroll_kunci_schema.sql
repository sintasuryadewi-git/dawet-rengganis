-- ========================================================
-- TAHAP 2 — PERIODE PAYROLL YANG DIKUNCI, LEMBUR YANG DISETUJUI
-- SIAP · Dawet Rengganis
-- ========================================================
--
-- MASALAH YANG DIPERBAIKI
--
-- 1. Gaji bulan lalu masih bisa berubah setelah dibayar.
--    Tabel `payslips` ada sejak awal dan TIDAK ADA SATU BARIS KODE PUN yang
--    menulis ke sana. Artinya setiap kali halaman payroll dibuka, angkanya
--    dihitung ULANG dari data mentah saat itu juga. Kalau SOP bulan lalu
--    divalidasi terlambat minggu ini, atau absensi dikoreksi, gaji bulan
--    lalu ikut berubah — padahal sudah dibayar.
--
--    Tanpa potret terkunci, tidak ada "gaji bulan Oktober". Yang ada hanya
--    "hasil hitungan hari ini atas data Oktober".
--
-- 2. Lembur dibayar tanpa persetujuan dan tanpa batas.
--    Jam lembur dihitung otomatis dari jam pulang. Pulang telat karena
--    mengobrol tercatat sama dengan lembur yang memang diminta.
--
-- CARA MENJALANKAN
--   Supabase → SQL Editor → tempel seluruh isi → Run. Aman diulang.
-- ========================================================


-- ========================================================
-- 1. STATUS PERIODE PAYROLL
-- ========================================================
create table if not exists public.payroll_periods (
  periode         text primary key,              -- 'YYYY-MM'
  status          text not null default 'terbuka'
                  check (status in ('terbuka','terkunci')),
  jumlah_karyawan int,
  total_netto     bigint,
  dikunci_oleh    text,
  dikunci_at      timestamptz,
  dibuka_oleh     text,
  dibuka_at       timestamptz,
  alasan_buka     text,
  tenant_id       uuid not null default '00000000-0000-0000-0000-000000000001',
  updated_at      timestamptz not null default timezone('utc'::text, now())
);
alter table public.payroll_periods enable row level security;

-- Potret slip menyimpan seluruh komponen, termasuk rincian per hari, supaya
-- pertanyaan "kenapa gaji saya segini" bisa dijawab berbulan-bulan kemudian
-- tanpa menghitung ulang apa pun.
alter table public.payslips add column if not exists dikunci_at timestamptz;
alter table public.payslips add column if not exists dikunci_oleh text;
create index if not exists idx_payslips_periode on public.payslips(periode);


-- ========================================================
-- 2. LEMBUR PERLU DISETUJUI
-- ========================================================
-- jam_lembur yang sudah ada tetap jadi angka MENTAH hasil hitungan jam
-- pulang. Yang dibayar hanya yang disetujui. Baris lama ditandai disetujui
-- supaya gaji yang sudah terlanjur dibayar tidak berubah angkanya.
alter table public.attendance
  add column if not exists lembur_disetujui boolean not null default false;
alter table public.attendance add column if not exists lembur_disetujui_oleh text;

update public.attendance
   set lembur_disetujui = true
 where jam_lembur > 0
   and lembur_disetujui = false
   and tanggal < date_trunc('month', current_date)::date;

alter table public.payroll_settings
  add column if not exists lembur_maks_jam_harian int not null default 4;


-- ========================================================
-- 3. KUNCI PERIODE
-- ========================================================
-- Perhitungan gajinya sendiri hidup di TypeScript, jadi server mengirim
-- hasilnya ke sini sebagai jsonb. Yang dikerjakan fungsi ini: memastikan
-- satu periode hanya bisa dikunci SEKALI, dan menulis seluruh slip dalam
-- satu transaksi dengan baris periode TERKUNCI.
--
-- Tanpa kunci itu, dua klik beruntun pada "Kunci periode" bisa menulis dua
-- set potret dari dua hasil hitungan yang berbeda.
create or replace function public.hr_kunci_periode(
  p_periode text,
  p_oleh    text,
  p_slip    jsonb
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_status   text;
  v_jumlah   int := 0;
  v_total    bigint := 0;
  item       jsonb;
begin
  if p_periode !~ '^\d{4}-\d{2}$' then
    raise exception 'PERIODE_TIDAK_SAH:%', p_periode;
  end if;

  insert into public.payroll_periods (periode) values (p_periode)
  on conflict (periode) do nothing;

  select status into v_status
    from public.payroll_periods where periode = p_periode for update;
  if v_status = 'terkunci' then
    raise exception 'PERIODE_SUDAH_TERKUNCI:%', p_periode;
  end if;

  if jsonb_typeof(p_slip) <> 'array' or jsonb_array_length(p_slip) = 0 then
    raise exception 'TIDAK_ADA_SLIP';
  end if;

  for item in select * from jsonb_array_elements(p_slip) loop
    insert into public.payslips (employee_id, periode, rincian, netto, dikunci_at, dikunci_oleh)
    values (
      (item->>'employee_id')::uuid, p_periode, item->'rincian',
      (item->>'netto')::bigint, now(), p_oleh
    )
    on conflict (employee_id, periode) do update
      set rincian = excluded.rincian, netto = excluded.netto,
          dikunci_at = now(), dikunci_oleh = p_oleh;
    v_jumlah := v_jumlah + 1;
    v_total  := v_total + (item->>'netto')::bigint;
  end loop;

  update public.payroll_periods
     set status = 'terkunci', jumlah_karyawan = v_jumlah, total_netto = v_total,
         dikunci_oleh = p_oleh, dikunci_at = now(), updated_at = now()
   where periode = p_periode;

  return jsonb_build_object(
    'ok', true, 'periode', p_periode,
    'jumlah_karyawan', v_jumlah, 'total_netto', v_total
  );
end;
$$;


-- ========================================================
-- 4. BUKA KEMBALI PERIODE
-- ========================================================
-- Potret slipnya TIDAK dihapus. Membuka periode berarti mengizinkan
-- perhitungan ulang, bukan menghapus bukti apa yang sudah dibayar — kalau
-- potretnya hilang, tidak ada lagi yang bisa dibandingkan saat ada selisih.
create or replace function public.hr_buka_periode(
  p_periode text,
  p_oleh    text,
  p_alasan  text
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_status text;
begin
  if coalesce(trim(p_alasan), '') = '' then
    raise exception 'ALASAN_WAJIB';
  end if;

  select status into v_status
    from public.payroll_periods where periode = p_periode for update;
  if not found or v_status <> 'terkunci' then
    raise exception 'PERIODE_TIDAK_TERKUNCI:%', p_periode;
  end if;

  update public.payroll_periods
     set status = 'terbuka', dibuka_oleh = p_oleh, dibuka_at = now(),
         alasan_buka = left(p_alasan, 500), updated_at = now()
   where periode = p_periode;

  return jsonb_build_object('ok', true, 'periode', p_periode);
end;
$$;


-- ========================================================
-- 5. PERIKSA HASIL
-- ========================================================
select
  (select count(*) from information_schema.tables
    where table_name = 'payroll_periods')                              as tabel_periode,     -- 1
  (select count(*) from information_schema.columns
    where table_name = 'attendance'
      and column_name in ('lembur_disetujui','lembur_disetujui_oleh'))  as kolom_lembur,      -- 2
  (select count(*) from information_schema.columns
    where table_name = 'payroll_settings'
      and column_name = 'lembur_maks_jam_harian')                       as batas_lembur,      -- 1
  (select count(*) from pg_proc
    where proname in ('hr_kunci_periode','hr_buka_periode'))            as fungsi_baru;       -- 2
