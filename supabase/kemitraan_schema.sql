-- ===== KEMITRAAN DROPSHIPPER — DAWET RENGGANIS =====
-- Jalankan sekali di Supabase SQL Editor. Aman diulang (IF NOT EXISTS).
-- RLS aktif tanpa policy anon -> hanya bisa diakses service role (dari server).

CREATE TABLE IF NOT EXISTS mitra_dropship (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nama TEXT NOT NULL,
  no_hp TEXT NOT NULL,
  kota TEXT,
  pengalaman TEXT,
  sumber TEXT,
  status TEXT NOT NULL DEFAULT 'baru'
    CHECK (status IN ('baru','diproses','aktif','ditolak')),
  catatan TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_mitra_dropship_created ON mitra_dropship(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_mitra_dropship_status ON mitra_dropship(status);

ALTER TABLE mitra_dropship ENABLE ROW LEVEL SECURITY;
