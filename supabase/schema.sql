-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create products table
CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(100) NOT NULL,
  description TEXT,
  price INTEGER NOT NULL,
  image_url TEXT,
  is_available BOOLEAN DEFAULT true,
  slug VARCHAR(100) UNIQUE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create members table
CREATE TABLE IF NOT EXISTS members (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(100) NOT NULL,
  phone VARCHAR(20) UNIQUE NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create shipping_zones table
CREATE TABLE IF NOT EXISTS shipping_zones (
  id VARCHAR(20) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  cost INTEGER NOT NULL
);

-- Create orders table
CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_number VARCHAR(20) UNIQUE NOT NULL,
  customer_id UUID,
  customer_name VARCHAR(100) NOT NULL,
  customer_phone VARCHAR(20) NOT NULL,
  fulfillment_type VARCHAR(20) CHECK (fulfillment_type IN ('pickup', 'delivery')),
  pickup_datetime TIMESTAMP WITH TIME ZONE,
  delivery_address TEXT,
  delivery_zone VARCHAR(100),
  shipping_cost INTEGER DEFAULT 0,
  subtotal INTEGER NOT NULL,
  total_amount INTEGER NOT NULL,
  payment_status VARCHAR(20) DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'expired', 'cancelled')),
  order_status VARCHAR(20) DEFAULT 'diterima' CHECK (order_status IN ('diterima', 'diproses', 'siap', 'dikirim', 'selesai')),
  xendit_invoice_id VARCHAR(100),
  xendit_payment_url TEXT,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create order_items table
CREATE TABLE IF NOT EXISTS order_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
  product_id UUID,
  product_name VARCHAR(100) NOT NULL,
  product_price INTEGER NOT NULL,
  quantity INTEGER NOT NULL,
  subtotal INTEGER NOT NULL
);

-- ---------------------------------------------------------
-- SEED DATA SETUP
-- ---------------------------------------------------------

-- 1. Insert 10 Real Products
INSERT INTO products (id, name, description, price, image_url, is_available, slug) VALUES
('a0000000-0000-0000-0000-000000000001', 'Dawet Rengganis Original (Reguler)', 'Kesegaran dawet asli Nusantara dengan resep tradisional keraton, disajikan dengan kuah santan gurih segar dan saus gula aren murni premium.', 15000, 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=500&q=80', true, 'dawet-rengganis-original-reguler'),
('a0000000-0000-0000-0000-000000000002', 'Dawet Rengganis Original (Large)', 'Kesegaran dawet asli Nusantara ukuran besar yang memuaskan dahaga, dengan kuah santan gurih segar dan gula aren murni premium keraton.', 20000, 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=500&q=80', true, 'dawet-rengganis-original-large'),
('a0000000-0000-0000-0000-000000000003', 'Dawet Rengganis Salted Caramel (Reguler)', 'Sentuhan modern bersanding dengan warisan Nusantara. Kombinasi manis gurih gurih dari saus salted caramel khas Rengganis.', 15000, 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=500&q=80', true, 'dawet-rengganis-salted-caramel-reguler'),
('a0000000-0000-0000-0000-000000000004', 'Dawet Rengganis Salted Caramel (Large)', 'Kombinasi modern-tradisional dalam porsi besar yang mewah. Perpaduan gurih salted caramel dan dawet tradisional kenyal khas Rengganis.', 20000, 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=500&q=80', true, 'dawet-rengganis-salted-caramel-large'),
('a0000000-0000-0000-0000-000000000005', 'Dawet Rengganis Pandan (Reguler)', 'Aroma wangi daun pandan suji asli yang harum meresap ke dalam bulir dawet, disajikan dengan kuah santan segar dan gula aren manis legit.', 15000, 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=500&q=80', true, 'dawet-rengganis-pandan-reguler'),
('a0000000-0000-0000-0000-000000000006', 'Dawet Rengganis Pandan (Large)', 'Aroma harum pandan suji murni dalam ukuran besar. Memberikan ketenangan rasa Nusantara yang premium, segar, dan menenangkan.', 20000, 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=500&q=80', true, 'dawet-rengganis-pandan-large'),
('a0000000-0000-0000-0000-000000000007', 'Dawet Rengganis Creme Brulee (Reguler)', 'Menu pencuci mulut ala Prancis berpadu dengan kelezatan dawet Nusantara. Dilengkapi dengan topping caramel bakar yang renyah dan harum.', 15000, 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=500&q=80', true, 'dawet-rengganis-creme-brulee-reguler'),
('a0000000-0000-0000-0000-000000000008', 'Dawet Rengganis Creme Brulee (Large)', 'Ukuran besar sensasi creme brulee mewah. Kenikmatan karamel bakar renyah di atas kuah santan gurih khas Rengganis dalam porsi jumbo.', 20000, 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=500&q=80', true, 'dawet-rengganis-creme-brulee-large'),
('a0000000-0000-0000-0000-000000000009', 'Dawet Rengganis Taro (Reguler)', 'Bulir dawet tradisional premium berpadu dengan kelembutan rasa taro (talas) yang creamy, legit, dan harum aromatik.', 15000, 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=500&q=80', true, 'dawet-rengganis-taro-reguler'),
('a0000000-0000-0000-0000-000000000010', 'Dawet Rengganis Taro (Large)', 'Kenikmatan taro creamy lembut porsi jumbo. Menawarkan kepuasan rasa dawet modern dengan sentuhan tradisi Nusantara yang kental.', 20000, 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=500&q=80', true, 'dawet-rengganis-taro-large')
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  price = EXCLUDED.price,
  image_url = EXCLUDED.image_url,
  is_available = EXCLUDED.is_available;

-- 2. Insert 3 Shipping Zones
INSERT INTO shipping_zones (id, name, description, cost) VALUES
('zona1', 'Surabaya Pusat / Timur / Selatan', 'Radius <15km dari outlet', 10000),
('zona2', 'Surabaya Barat / Utara / Sidoarjo', 'Radius 15km - 25km', 15000),
('zona3', 'Gresik / Bangkalan / Radius Jauh', 'Radius >25km', 20000)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  cost = EXCLUDED.cost;
