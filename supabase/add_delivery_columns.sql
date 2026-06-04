-- Migration to add distance-based delivery columns to orders table in Supabase
ALTER TABLE orders 
ADD COLUMN IF NOT EXISTS delivery_lat NUMERIC,
ADD COLUMN IF NOT EXISTS delivery_lng NUMERIC,
ADD COLUMN IF NOT EXISTS delivery_distance_km NUMERIC,
ADD COLUMN IF NOT EXISTS delivery_city VARCHAR(100),
ADD COLUMN IF NOT EXISTS delivery_district VARCHAR(100),
ADD COLUMN IF NOT EXISTS delivery_village VARCHAR(100);

-- Migration to add distance-based delivery settings to store_settings table
ALTER TABLE store_settings
ADD COLUMN IF NOT EXISTS delivery_cost_per_km INTEGER DEFAULT 3000,
ADD COLUMN IF NOT EXISTS delivery_min_cost INTEGER DEFAULT 5000,
ADD COLUMN IF NOT EXISTS delivery_max_distance_km NUMERIC DEFAULT 25,
ADD COLUMN IF NOT EXISTS delivery_is_active BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS store_lat NUMERIC DEFAULT -7.2905,
ADD COLUMN IF NOT EXISTS store_lng NUMERIC DEFAULT 112.7565,
ADD COLUMN IF NOT EXISTS delivery_whatsapp_number VARCHAR(20) DEFAULT '6285231954540';

