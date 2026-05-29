-- SQL Migration to create store_settings and promo_banners tables in Supabase

-- 1. Create store_settings table
CREATE TABLE IF NOT EXISTS store_settings (
  id INTEGER PRIMARY KEY DEFAULT 1,
  logo_text VARCHAR(100) NOT NULL DEFAULT 'Dawet Rengganis',
  logo_letter VARCHAR(10) NOT NULL DEFAULT 'R',
  logo_image_url TEXT DEFAULT '',
  address TEXT NOT NULL DEFAULT 'Jl Bratang Gede No.30, Surabaya',
  hours VARCHAR(100) NOT NULL DEFAULT '08.00 - 21.00',
  qris_image_url TEXT DEFAULT '',
  bank_accounts JSONB DEFAULT '[]'::jsonb,
  admin_username VARCHAR(100) DEFAULT 'admin',
  admin_password VARCHAR(100) DEFAULT 'admin',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  CONSTRAINT single_row CHECK (id = 1)
);

-- Seed default branding settings
INSERT INTO store_settings (id, logo_text, logo_letter, address, hours, bank_accounts, admin_username, admin_password)
VALUES (
  1, 
  'Dawet Rengganis', 
  'R', 
  'Jl Bratang Gede No.30, Surabaya', 
  '08.00 - 21.00',
  '[{"id": "b1", "bankName": "BCA (Bank Central Asia)", "accountNumber": "1234-567-89", "accountHolder": "Rengganis Dawet Surabaya"}]'::jsonb,
  'admin',
  'admin'
)
ON CONFLICT (id) DO NOTHING;

-- 2. Create promo_banners table
CREATE TABLE IF NOT EXISTS promo_banners (
  id SERIAL PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  subtitle TEXT NOT NULL,
  image_url TEXT NOT NULL,
  tag VARCHAR(100) NOT NULL,
  coupon_code VARCHAR(100) DEFAULT '',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Seed default promo banners
INSERT INTO promo_banners (id, title, subtitle, image_url, tag, coupon_code) VALUES
(1, 'Spesial Promo Nusantara', 'Makin Hemat! Gunakan kode kupon RENGGANIS_HEBAT untuk diskon 10% minimal pembelian Rp 40.000!', 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=1000&q=80', 'Diskon Bundling', 'RENGGANIS_HEBAT'),
(2, 'Family Gathering Special', 'Nikmati potongan langsung Rp 10.000 dengan kode kupon FAMILY_PACK minimal pembelian Rp 50.000!', 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?w=1000&q=80', 'Promo Keluarga', 'FAMILY_PACK'),
(3, 'Beli 2 Gratis 1 Dawet Reguler', 'Nikmati Promo Beli 2 Gratis 1 untuk Dawet Original Reguler. Otomatis aktif saat pemesanan!', 'https://images.unsplash.com/photo-1511578314322-379afb476865?w=1000&q=80', 'Buy 2 Get 1', '')
ON CONFLICT (id) DO NOTHING;
