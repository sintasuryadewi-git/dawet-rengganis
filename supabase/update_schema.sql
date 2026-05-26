-- Update schema.sql to add promotion engine, stock management, and dynamic coupon rules

-- 1. Add promotion and stock columns to products table
ALTER TABLE products 
ADD COLUMN IF NOT EXISTS tagline TEXT,
ADD COLUMN IF NOT EXISTS discount_price INTEGER,
ADD COLUMN IF NOT EXISTS promo_type VARCHAR(20) DEFAULT 'none' CHECK (promo_type IN ('none', 'discount', 'buy_get')),
ADD COLUMN IF NOT EXISTS buy_qty INTEGER,
ADD COLUMN IF NOT EXISTS get_free_qty INTEGER,
ADD COLUMN IF NOT EXISTS stock INTEGER DEFAULT 50;

-- 2. Create coupons table
CREATE TABLE IF NOT EXISTS coupons (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code VARCHAR(50) UNIQUE NOT NULL,
  discount_type VARCHAR(20) NOT NULL CHECK (discount_type IN ('percentage', 'flat')),
  discount_value INTEGER NOT NULL,
  min_purchase INTEGER,
  is_active BOOLEAN DEFAULT true,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Add coupon details and discounts to orders table
ALTER TABLE orders
ADD COLUMN IF NOT EXISTS coupon_code VARCHAR(50),
ADD COLUMN IF NOT EXISTS coupon_discount INTEGER DEFAULT 0;

-- 4. Add free cup indicator to order items
ALTER TABLE order_items
ADD COLUMN IF NOT EXISTS free_quantity INTEGER DEFAULT 0;

-- 5. Seed default coupons
INSERT INTO coupons (code, discount_type, discount_value, min_purchase, is_active, description) VALUES
('RENGGANIS_HEBAT', 'percentage', 10, 40000, true, 'Diskon 10% minimal pembelian Rp 40.000'),
('FAMILY_PACK', 'flat', 10000, 50000, true, 'Potongan langsung Rp 10.000 untuk minimal pembelian Rp 50.000')
ON CONFLICT (code) DO NOTHING;
