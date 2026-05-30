-- ========================================================
-- DATABASE SCHEMA: VISITOR ANALYTICS & JOURNEY TRACKER
-- ========================================================

-- 1. Table for tracking unique visitor sessions
CREATE TABLE IF NOT EXISTS analytics_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  visitor_id VARCHAR(100) NOT NULL, -- Anonymous identifier stored in localStorage
  device_category VARCHAR(20) NOT NULL, -- 'mobile', 'desktop', 'tablet'
  os VARCHAR(50) NOT NULL, -- 'iOS', 'Android', 'macOS', 'Windows', etc.
  browser VARCHAR(50) NOT NULL, -- 'Chrome', 'Safari', 'Firefox', etc.
  referrer TEXT, -- HTTP referer header
  traffic_source VARCHAR(50) NOT NULL DEFAULT 'Direct', -- 'Direct', 'WhatsApp', 'Instagram', 'Affiliate', etc.
  affiliate_code VARCHAR(100), -- Referrer code if landing carries ?ref=...
  utm_source VARCHAR(100),
  utm_medium VARCHAR(100),
  utm_campaign VARCHAR(100),
  timezone_region VARCHAR(100), -- Estimated timezone locale e.g. 'Asia/Jakarta'
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Indexing for optimized filtering
CREATE INDEX IF NOT EXISTS idx_analytics_sessions_date ON analytics_sessions(created_at);
CREATE INDEX IF NOT EXISTS idx_analytics_sessions_source ON analytics_sessions(traffic_source);

-- 2. Table for tracking individual page view and action events
CREATE TABLE IF NOT EXISTS analytics_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES analytics_sessions(id) ON DELETE CASCADE NOT NULL,
  event_type VARCHAR(50) NOT NULL, -- 'page_view', 'add_to_cart', 'checkout_init', 'order_success'
  event_data JSONB, -- Dynamic payload containing details like path or values
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Indexing for conversion funnel calculations
CREATE INDEX IF NOT EXISTS idx_analytics_events_type ON analytics_events(event_type);
CREATE INDEX IF NOT EXISTS idx_analytics_events_session ON analytics_events(session_id);
