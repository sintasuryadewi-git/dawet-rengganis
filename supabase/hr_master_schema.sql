-- ========================================================
-- TAHAP 1 — MASTER DATA DAPAT LAYARNYA, + JAHITAN CABANG & TENANT
-- SIAP · Dawet Rengganis
-- ========================================================
--
-- APA YANG DIPERBAIKI
--
-- Tiga hal penting selama ini punya TABEL tapi tidak punya LAYAR: parameter
-- payroll, master SOP, dan titik lokasi absensi. Tiap perubahan kecil
-- karena itu harus lewat SQL. Berkas ini menyiapkan datanya; layarnya ada
-- di PR yang sama.
--
-- Satu lagi yang lebih halus: employees.cabang adalah TEKS BEBAS, dan
-- geofence mencocokkannya ke store_locations.nama dengan persamaan teks
-- PERSIS. Jadi "Gresik" dan "gresik" adalah dua cabang berbeda, dan yang
-- satu tidak punya titik lokasi — absensinya gagal tanpa petunjuk sebabnya.
-- Selama hanya ada satu lokasi ini tidak terasa; begitu ada dua, ini jadi
-- sumber bug yang sulit dilacak.
--
-- CARA MENJALANKAN
--   Supabase → SQL Editor → tempel seluruh isi → Run. Aman diulang.
-- ========================================================


-- ========================================================
-- 1. CABANG PUNYA ALAMAT DAN BOLEH BELUM PUNYA TITIK
-- ========================================================
-- store_locations sudah berperan sebagai tabel cabang (nama, titik, radius).
-- Yang kurang cuma dua: alamat untuk dibaca manusia, dan kemungkinan sebuah
-- cabang terdaftar SEBELUM titik geofence-nya diukur. Tanpa itu, cabang baru
-- tidak bisa dibuat dari layar — harus menyiapkan koordinat lebih dulu.
alter table public.store_locations add column if not exists alamat text;
alter table public.store_locations alter column lat drop not null;
alter table public.store_locations alter column lng drop not null;


-- ========================================================
-- 2. KARYAWAN MENUNJUK CABANG, BUKAN MENGETIK NAMANYA
-- ========================================================
alter table public.employees
  add column if not exists branch_id uuid references public.store_locations(id);

-- Cabang yang namanya sudah diketik di data karyawan tapi belum punya baris
-- sendiri, dibuatkan sekarang — tanpa titik, supaya ketahuan bahwa geofence-nya
-- memang belum diatur, bukan ditebak dengan koordinat karangan.
insert into public.store_locations (nama, radius_m, aktif)
select distinct trim(e.cabang), 100, true
  from public.employees e
 where coalesce(trim(e.cabang), '') <> ''
   and not exists (
     select 1 from public.store_locations s
      where lower(trim(s.nama)) = lower(trim(e.cabang))
   )
on conflict (nama) do nothing;

-- Tautkan, dengan pencocokan yang mengabaikan besar-kecil huruf dan spasi
-- berlebih — persis yang tidak dilakukan geofence selama ini.
update public.employees e
   set branch_id = s.id
  from public.store_locations s
 where e.branch_id is null
   and lower(trim(e.cabang)) = lower(trim(s.nama));

create index if not exists idx_employees_branch on public.employees(branch_id);


-- ========================================================
-- 3. PARAMETER PAYROLL YANG BELUM ADA
-- ========================================================
-- Karyawan bulanan yang masuk atau keluar di tengah bulan sekarang menerima
-- gaji pokok SEBULAN PENUH — sistem tidak memprorata sama sekali. Itu
-- merugikan usaha, bukan karyawan, dan cara proratanya adalah keputusan
-- bisnis. Jadi disediakan sebagai pilihan, dengan bawaan 'tidak' = persis
-- perilaku sekarang. Tidak ada yang berubah sampai owner memilih sendiri.
alter table public.payroll_settings
  add column if not exists proration_mode text not null default 'tidak';

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'payroll_proration_check') then
    alter table public.payroll_settings add constraint payroll_proration_check
      check (proration_mode in ('tidak','hari_kerja','hari_kalender'));
  end if;
end $$;


-- ========================================================
-- 4. JAHITAN TENANT
-- ========================================================
-- Kolom ini TIDAK mengubah perilaku apa pun hari ini: semua baris diisi satu
-- tenant yang sama, tidak ada layar baru, tidak ada yang terasa berbeda.
--
-- Gunanya hanya satu. Menambah kolom pemilik ke tabel yang isinya sedikit itu
-- gampang; menambahkannya ke dua tahun data sambil menebak baris mana milik
-- siapa, tidak. Mulai hari ini setiap baris baru punya pemilik yang jelas,
-- jadi kalau nanti ada mitra yang memakai sistem ini, pemisahannya jadi
-- migrasi — bukan penulisan ulang.
create table if not exists public.tenants (
  id         uuid primary key default gen_random_uuid(),
  nama       text not null unique,
  jenis      text not null default 'pusat' check (jenis in ('pusat','mitra')),
  aktif      boolean not null default true,
  created_at timestamptz not null default timezone('utc'::text, now())
);

insert into public.tenants (id, nama, jenis)
values ('00000000-0000-0000-0000-000000000001', 'Dawet Rengganis', 'pusat')
on conflict (id) do nothing;

do $$
declare
  t text;
  daftar text[] := array[
    'employees','store_locations','schedules','attendance',
    'sop_master','sop_daily','payslips','leave_requests'
  ];
begin
  foreach t in array daftar loop
    if exists (select 1 from information_schema.tables
                where table_schema = 'public' and table_name = t) then
      execute format(
        'alter table public.%I add column if not exists tenant_id uuid not null '
        || 'default ''00000000-0000-0000-0000-000000000001'' references public.tenants(id)', t);
      execute format('create index if not exists idx_%s_tenant on public.%I(tenant_id)', t, t);
    end if;
  end loop;
end $$;

alter table public.tenants enable row level security;
-- Tanpa policy anon, sama seperti seluruh tabel HR: akses hanya lewat server.


-- ========================================================
-- 5. PERIKSA HASIL
-- ========================================================
select
  (select count(*) from public.store_locations)                       as jumlah_cabang,
  (select count(*) from public.employees where branch_id is null)     as karyawan_belum_tertaut,  -- harus 0
  (select count(*) from public.store_locations where lat is null)     as cabang_tanpa_titik,      -- atur lewat layar
  (select count(*) from information_schema.columns
    where table_name = 'payroll_settings'
      and column_name in ('lembur_per_jam','bpjs_persen_bulanan','proration_mode')) as parameter_baru, -- harus 3
  (select count(*) from information_schema.columns
    where table_schema = 'public' and column_name = 'tenant_id')      as tabel_ber_tenant;       -- harus 8
