-- ========================================================
-- DATABASE SCHEMA: HR / ABSENSI & PAYROLL (SIAP) — DAWET RENGGANIS
-- Fase 1: fondasi data, peran, lokasi kedai (geofence), jadwal, absensi,
--         SOP harian + validasi berfoto, parameter payroll.
-- ========================================================
--
-- CATATAN KEAMANAN (berbeda dari tabel lain di repo ini):
-- Data HR (gaji, PII karyawan) bersifat sensitif. Berbeda dengan tabel
-- affiliate/stempel yang memberi akses penuh ke role 'anon', seluruh tabel
-- HR di bawah ini MENGAKTIFKAN RLS TANPA policy untuk 'anon'/'authenticated'.
-- Artinya: client (anon key) TIDAK bisa membaca/menulis tabel ini langsung.
-- Semua akses HR HARUS lewat API route server-side memakai SERVICE ROLE
-- (lihat src/lib/supabaseAdmin.ts), yang melewati RLS, dengan otorisasi
-- peran diperiksa di dalam route. Ini mencegah kebocoran data gaji via anon key.
-- ========================================================

-- ========================================================
-- 1. PERAN PENGGUNA HR
-- ========================================================
CREATE TABLE IF NOT EXISTS app_users (
  auth_user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('staff','manager','owner','admin')),
  employee_id UUID,
  cabang TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ========================================================
-- 2. LOKASI KEDAI (GEOFENCE)
-- ========================================================
CREATE TABLE IF NOT EXISTS store_locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nama TEXT NOT NULL UNIQUE,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  radius_m INT NOT NULL DEFAULT 100 CHECK (radius_m > 0),
  aktif BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ========================================================
-- 3. KARYAWAN (3 basis bayar: Bulanan | Harian | Per Jam)
-- ========================================================
CREATE TABLE IF NOT EXISTS employees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  nama TEXT NOT NULL,
  posisi TEXT,
  cabang TEXT NOT NULL,
  pola_jadwal TEXT NOT NULL DEFAULT 'Shift' CHECK (pola_jadwal IN ('Shift','Non-Shift')),
  basis_bayar TEXT NOT NULL DEFAULT 'Bulanan' CHECK (basis_bayar IN ('Bulanan','Harian','Per Jam')),
  status_kontrak TEXT,                           -- Tetap | PKWT | Harian Lepas
  gaji_pokok BIGINT NOT NULL DEFAULT 0,          -- dipakai basis Bulanan
  tunj_jabatan BIGINT NOT NULL DEFAULT 0,        -- dipakai basis Bulanan
  upah_harian BIGINT NOT NULL DEFAULT 0,         -- dipakai basis Harian / Panggilan
  upah_per_jam BIGINT NOT NULL DEFAULT 0,        -- dipakai basis Per Jam
  aktif BOOLEAN NOT NULL DEFAULT TRUE,
  tgl_masuk DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_employees_cabang ON employees(cabang);
CREATE INDEX IF NOT EXISTS idx_employees_auth ON employees(auth_user_id);

-- Lengkapi FK app_users.employee_id setelah employees ada
ALTER TABLE app_users
  DROP CONSTRAINT IF EXISTS app_users_employee_fk;
ALTER TABLE app_users
  ADD CONSTRAINT app_users_employee_fk
  FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE SET NULL;

-- ========================================================
-- 4. JADWAL (shift tetap + shift EVENT dengan jam custom)
-- kode: P | S | M | REG | EVT | OFF
-- jam_in/jam_out & nama_event diisi khusus untuk EVT (acara / juru masak panggilan)
-- ========================================================
CREATE TABLE IF NOT EXISTS schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  tanggal DATE NOT NULL,
  kode TEXT NOT NULL CHECK (kode IN ('P','S','M','REG','EVT','OFF')),
  jam_in TIME,
  jam_out TIME,
  nama_event TEXT,
  UNIQUE (employee_id, tanggal)
);
CREATE INDEX IF NOT EXISTS idx_schedules_emp_tgl ON schedules(employee_id, tanggal);

-- ========================================================
-- 5. ABSENSI (hasil clock in/out, terverifikasi geofence)
-- ========================================================
CREATE TABLE IF NOT EXISTS attendance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  tanggal DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'Hadir'
    CHECK (status IN ('Hadir','Telat','Izin','Sakit','Cuti','Alpha','Libur')),
  jam_in TIME,
  jam_out TIME,
  menit_telat INT NOT NULL DEFAULT 0,
  jam_lembur NUMERIC NOT NULL DEFAULT 0,
  clockin_lat DOUBLE PRECISION,
  clockin_lng DOUBLE PRECISION,
  clockin_dist_m INT,                            -- jarak terukur saat clock in (audit)
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE (employee_id, tanggal)
);
CREATE INDEX IF NOT EXISTS idx_attendance_emp_tgl ON attendance(employee_id, tanggal);

-- ========================================================
-- 6. SOP HARIAN + VALIDASI BERFOTO
-- ========================================================
CREATE TABLE IF NOT EXISTS sop_master (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  urutan INT NOT NULL DEFAULT 0,
  teks TEXT NOT NULL,
  aktif BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS sop_daily (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  tanggal DATE NOT NULL,
  done_item_ids UUID[] NOT NULL DEFAULT '{}',
  submitted BOOLEAN NOT NULL DEFAULT FALSE,
  approved BOOLEAN NOT NULL DEFAULT FALSE,
  photo_path TEXT,                               -- path di bucket Storage 'bukti-validasi'
  validated_by UUID REFERENCES employees(id) ON DELETE SET NULL,
  validated_at TIMESTAMP WITH TIME ZONE,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE (employee_id, tanggal)
);
CREATE INDEX IF NOT EXISTS idx_sop_daily_emp_tgl ON sop_daily(employee_id, tanggal);

-- ========================================================
-- 7. PARAMETER PAYROLL (single row) & SNAPSHOT SLIP
-- ========================================================
CREATE TABLE IF NOT EXISTS payroll_settings (
  id INT PRIMARY KEY DEFAULT 1,
  toleransi_telat INT NOT NULL DEFAULT 5,
  pengurang_kinerja_per_menit INT NOT NULL DEFAULT 1000,
  pengurang_sop_per_item INT NOT NULL DEFAULT 2000,
  tunj_kinerja_maks INT NOT NULL DEFAULT 300000,
  bonus_disiplin INT NOT NULL DEFAULT 150000,
  bonus_disiplin_aktif BOOLEAN NOT NULL DEFAULT TRUE,
  tunj_makan_harian INT NOT NULL DEFAULT 20000,
  tunj_transport_harian INT NOT NULL DEFAULT 15000,
  pembagi_upah_harian INT NOT NULL DEFAULT 26,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);
INSERT INTO payroll_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS payslips (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  periode TEXT NOT NULL,                          -- 'YYYY-MM'
  rincian JSONB NOT NULL,                         -- snapshot komponen saat difinalisasi
  netto BIGINT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE (employee_id, periode)
);
CREATE INDEX IF NOT EXISTS idx_payslips_emp_periode ON payslips(employee_id, periode);

-- ========================================================
-- 8. SEED CONTOH (opsional — aman dijalankan berkali-kali)
-- ========================================================
INSERT INTO store_locations (nama, lat, lng, radius_m) VALUES
  ('Kedai Utama', -7.15600, 112.65600, 100)
ON CONFLICT (nama) DO NOTHING;

INSERT INTO sop_master (urutan, teks) VALUES
  (1, 'Cek & siapkan stok bahan (dawet, gula aren, santan, es)'),
  (2, 'Bersihkan & sanitasi area kerja + peralatan'),
  (3, 'Cek kebersihan diri & kerapian seragam'),
  (4, 'Buka kedai & siapkan display produk'),
  (5, 'Catat penjualan & setor kas harian'),
  (6, 'Update stok akhir & tutup kedai sesuai checklist')
ON CONFLICT DO NOTHING;

-- ========================================================
-- 9. ROW LEVEL SECURITY — aktif, tanpa policy publik.
-- Hanya service role (server) yang melewati RLS. Client anon TIDAK bisa akses.
-- ========================================================
ALTER TABLE app_users        ENABLE ROW LEVEL SECURITY;
ALTER TABLE store_locations  ENABLE ROW LEVEL SECURITY;
ALTER TABLE employees        ENABLE ROW LEVEL SECURITY;
ALTER TABLE schedules        ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance       ENABLE ROW LEVEL SECURITY;
ALTER TABLE sop_master       ENABLE ROW LEVEL SECURITY;
ALTER TABLE sop_daily        ENABLE ROW LEVEL SECURITY;
ALTER TABLE payroll_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE payslips         ENABLE ROW LEVEL SECURITY;

-- Fungsi bantu peran (dipakai Fase berikutnya bila beralih ke RLS berbasis JWT).
CREATE OR REPLACE FUNCTION my_role() RETURNS TEXT LANGUAGE SQL STABLE AS $$
  SELECT role FROM app_users WHERE auth_user_id = auth.uid()
$$;
CREATE OR REPLACE FUNCTION my_cabang() RETURNS TEXT LANGUAGE SQL STABLE AS $$
  SELECT cabang FROM app_users WHERE auth_user_id = auth.uid()
$$;

-- CATATAN: sengaja TIDAK ada "CREATE POLICY ... TO anon". Lihat catatan keamanan di atas.
-- Saat auth peran (staff/manager/owner) sudah memakai Supabase Auth JWT (Fase lanjut),
-- tambahkan policy SELECT berbasis my_role()/my_cabang() agar client bisa baca-sendiri
-- tanpa harus lewat service role. Untuk sekarang, semua akses lewat API server.
