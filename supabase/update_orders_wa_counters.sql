-- Add WhatsApp notification click counters to orders table
ALTER TABLE orders ADD COLUMN IF NOT EXISTS wa_confirm_pay_count INTEGER DEFAULT 0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS wa_ready_pickup_count INTEGER DEFAULT 0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS wa_shipping_count INTEGER DEFAULT 0;
