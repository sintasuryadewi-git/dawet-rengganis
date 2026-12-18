-- ============================================================================
-- SIAP — Struktur Gaji per Karyawan & Bonus Disiplin Mingguan
-- ============================================================================
-- Menjawab tiga keterbatasan yang ditemukan saat merancang gaji karyawan baru:
--
--   1. Tunjangan kinerja, uang makan, uang transport, dan bonus disiplin
--      hanya ada di payroll_settings — satu baris, satu nilai untuk SEMUA
--      karyawan. Tidak mungkin memberi staf kedai tunjangan kinerja
--      Rp110.000 tanpa menempelkan angka yang sama ke orang bergaji pokok
--      tiga kali lipat.
--
--   2. Bonus disiplin bersifat semua-atau-tidak untuk sebulan penuh. Telat
--      enam menit sekali pada tanggal 3 menghanguskan seluruh bonus, dan
--      selama sisa bulan tidak ada lagi alasan finansial untuk tepat waktu.
--
--   3. sop_daily.submitted hanya BOOLEAN — tidak ada jam submit, jadi
--      "laporan telat submit" tidak bisa diukur sama sekali.
--
-- Aman dijalankan berkali-kali (idempoten).
-- Jalankan di: Supabase Dashboard > SQL Editor > New query > Run
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Komponen tunjangan & bonus per karyawan
-- ----------------------------------------------------------------------------
-- NULL = ikut pengaturan global di payroll_settings. Itu sengaja: karyawan
-- lama tidak berubah gajinya sedikit pun sampai kolomnya diisi.
-- 0 adalah nilai yang SAH dan berbeda dari NULL (mis. tanpa uang transport).
ALTER TABLE employees
  ADD COLUMN IF NOT EXISTS tunj_kinerja_maks     BIGINT,
  ADD COLUMN IF NOT EXISTS tunj_makan_harian     BIGINT,
  ADD COLUMN IF NOT EXISTS tunj_transport_harian BIGINT,
  ADD COLUMN IF NOT EXISTS bonus_disiplin        BIGINT;

COMMENT ON COLUMN employees.tunj_kinerja_maks IS
  'Tunjangan kinerja maksimum per bulan. NULL = ikut payroll_settings.';
COMMENT ON COLUMN employees.bonus_disiplin IS
  'Bonus disiplin penuh per bulan. NULL = ikut payroll_settings.';

ALTER TABLE employees
  DROP CONSTRAINT IF EXISTS employees_komponen_tidak_negatif;
ALTER TABLE employees
  ADD CONSTRAINT employees_komponen_tidak_negatif CHECK (
    coalesce(tunj_kinerja_maks, 0)     >= 0 AND
    coalesce(tunj_makan_harian, 0)     >= 0 AND
    coalesce(tunj_transport_harian, 0) >= 0 AND
    coalesce(bonus_disiplin, 0)        >= 0
  );

-- ----------------------------------------------------------------------------
-- 2. Jam submit laporan SOP
-- ----------------------------------------------------------------------------
ALTER TABLE sop_daily
  ADD COLUMN IF NOT EXISTS submitted_at TIMESTAMP WITH TIME ZONE;

COMMENT ON COLUMN sop_daily.submitted_at IS
  'Kapan laporan SOP ditekan submit. NULL pada baris lama — dianggap tepat waktu.';

-- Baris lama tidak punya jam submit. Dibiarkan NULL dan diperlakukan
-- "tepat waktu" supaya gaji periode yang sudah dibayar tidak berubah.

-- ----------------------------------------------------------------------------
-- 3. Parameter bonus mingguan
-- ----------------------------------------------------------------------------
ALTER TABLE payroll_settings
  ADD COLUMN IF NOT EXISTS bonus_mode          TEXT  NOT NULL DEFAULT 'bulanan',
  ADD COLUMN IF NOT EXISTS bonus_tingkat       INT[] NOT NULL DEFAULT '{100,60,30,0}',
  ADD COLUMN IF NOT EXISTS sop_batas_jam       TEXT,
  ADD COLUMN IF NOT EXISTS telat_maks_menit    INT   NOT NULL DEFAULT 15,
  ADD COLUMN IF NOT EXISTS sop_jatah_bulanan   INT   NOT NULL DEFAULT 0;

-- Jatah telat dinilai per MINGGU, bukan per bulan. Versi sebelumnya dari
-- berkas ini sempat membuat kolom bulanan; dibuang karena fiturnya belum
-- pernah aktif, jadi tidak ada data yang hilang.
ALTER TABLE payroll_settings DROP COLUMN IF EXISTS telat_jatah_bulanan;
ALTER TABLE payroll_settings
  ADD COLUMN IF NOT EXISTS telat_jatah_mingguan  INT     NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS telat_hanguskan_semua BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE payroll_settings
  DROP CONSTRAINT IF EXISTS payroll_settings_bonus_mode_valid;
ALTER TABLE payroll_settings
  ADD CONSTRAINT payroll_settings_bonus_mode_valid
    CHECK (bonus_mode IN ('bulanan', 'mingguan', 'pilar'));

ALTER TABLE payroll_settings
  DROP CONSTRAINT IF EXISTS payroll_settings_telat_masuk_akal;
ALTER TABLE payroll_settings
  ADD CONSTRAINT payroll_settings_telat_masuk_akal CHECK (
    telat_jatah_mingguan >= 0 AND telat_jatah_mingguan <= 7 AND
    telat_maks_menit     >= 0 AND telat_maks_menit     <= 480 AND
    sop_jatah_bulanan    >= 0 AND sop_jatah_bulanan    <= 31
  );

COMMENT ON COLUMN payroll_settings.telat_jatah_mingguan IS
  'Mode pilar: berapa kali telat yang masih dimaafkan dalam SATU MINGGU.';
COMMENT ON COLUMN payroll_settings.telat_hanguskan_semua IS
  'Mode pilar: telat melewati jatah/batas menghanguskan seluruh bonus, bukan hanya bagian absensi.';
COMMENT ON COLUMN payroll_settings.telat_maks_menit IS
  'Mode pilar: sekali telat melewati menit ini, pilar absensi hangus walau jatah belum habis.';

-- Jenjang harus menurun dan berada di 0..100. Tanpa ini, jenjang yang
-- salah ketik (mis. {100,120}) akan membayar bonus lebih besar justru
-- ketika karyawan tidak tertib.
CREATE OR REPLACE FUNCTION hr_tingkat_valid(t INT[]) RETURNS BOOLEAN
LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE i INT;
BEGIN
  IF t IS NULL OR array_length(t, 1) IS NULL OR array_length(t, 1) < 2 THEN
    RETURN FALSE;
  END IF;
  FOR i IN array_lower(t, 1)..array_upper(t, 1) LOOP
    IF t[i] < 0 OR t[i] > 100 THEN RETURN FALSE; END IF;
    IF i > array_lower(t, 1) AND t[i] > t[i - 1] THEN RETURN FALSE; END IF;
  END LOOP;
  RETURN TRUE;
END $$;

ALTER TABLE payroll_settings
  DROP CONSTRAINT IF EXISTS payroll_settings_bonus_tingkat_valid;
ALTER TABLE payroll_settings
  ADD CONSTRAINT payroll_settings_bonus_tingkat_valid
    CHECK (hr_tingkat_valid(bonus_tingkat));

-- Jam batas submit: kosong atau 'HH:MM'.
ALTER TABLE payroll_settings
  DROP CONSTRAINT IF EXISTS payroll_settings_sop_batas_jam_valid;
ALTER TABLE payroll_settings
  ADD CONSTRAINT payroll_settings_sop_batas_jam_valid
    CHECK (sop_batas_jam IS NULL OR sop_batas_jam ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$');

COMMENT ON COLUMN payroll_settings.bonus_mode IS
  'bulanan = semua-atau-tidak sebulan. mingguan = dipecah & dinilai per minggu. pilar = dibagi dua (absensi, laporan SOP) dan dinilai terpisah sebulan.';
COMMENT ON COLUMN payroll_settings.bonus_tingkat IS
  'Persen bonus menurut jumlah HARI tidak tertib dalam satu minggu. Indeks 0 = nol hari.';

-- ----------------------------------------------------------------------------
-- 4. Verifikasi
-- ----------------------------------------------------------------------------
SELECT
  (SELECT count(*) FROM information_schema.columns
     WHERE table_name = 'employees'
       AND column_name IN ('tunj_kinerja_maks','tunj_makan_harian',
                           'tunj_transport_harian','bonus_disiplin')) AS kolom_karyawan,
  (SELECT count(*) FROM information_schema.columns
     WHERE table_name = 'payroll_settings'
       AND column_name IN ('bonus_mode','bonus_tingkat','sop_batas_jam',
                           'telat_jatah_mingguan','telat_maks_menit',
                           'sop_jatah_bulanan','telat_hanguskan_semua')) AS kolom_setting,
  (SELECT count(*) FROM information_schema.columns
     WHERE table_name = 'sop_daily' AND column_name = 'submitted_at') AS kolom_sop;
-- Harapan: kolom_karyawan = 4, kolom_setting = 7, kolom_sop = 1
