-- Model kemitraan (dropshipper / stockist) pada pendaftar mitra.
ALTER TABLE mitra_dropship ADD COLUMN IF NOT EXISTS model TEXT;
