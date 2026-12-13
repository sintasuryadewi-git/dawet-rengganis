-- ===== DASHBOARD MITRA — DAWET RENGGANIS =====
-- Jalankan sekali di Supabase SQL Editor. Aman diulang.

-- 1) Mitra butuh email (untuk akun login) & tautan ke akun Supabase Auth
ALTER TABLE mitra_dropship ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE mitra_dropship ADD COLUMN IF NOT EXISTS auth_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_mitra_dropship_auth ON mitra_dropship(auth_user_id);

-- 2) Target & progres bulanan tiap mitra (dasar gamifikasi dashboard)
CREATE TABLE IF NOT EXISTS mitra_target (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mitra_id UUID NOT NULL REFERENCES mitra_dropship(id) ON DELETE CASCADE,
  periode TEXT NOT NULL,                       -- 'YYYY-MM'
  target_omset BIGINT NOT NULL DEFAULT 0,
  harga_per_botol BIGINT NOT NULL DEFAULT 0,
  botol_terjual INT NOT NULL DEFAULT 0,        -- dilaporkan sendiri oleh mitra
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE (mitra_id, periode)
);
CREATE INDEX IF NOT EXISTS idx_mitra_target_mitra ON mitra_target(mitra_id, periode);

ALTER TABLE mitra_target ENABLE ROW LEVEL SECURITY;
