-- ========================================================
-- DATABASE SCHEMA: STEMPEL DIGITAL LOYALTY DAWET RENGGANIS
-- ========================================================

-- 1. Table for Loyalty Configuration Settings (Single row config)
CREATE TABLE IF NOT EXISTS loyalty_configs (
  id INT PRIMARY KEY DEFAULT 1,
  stamps_required INT NOT NULL DEFAULT 25,
  reward_description TEXT NOT NULL DEFAULT 'Gratis 1 Cup Dawet Reguler',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Seed initial config if not exists
INSERT INTO loyalty_configs (id, stamps_required, reward_description, is_active)
VALUES (1, 25, 'Gratis 1 Cup Dawet Reguler', TRUE)
ON CONFLICT (id) DO NOTHING;

-- 2. Table for Accumulated Member Stamps
CREATE TABLE IF NOT EXISTS member_stamps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id UUID REFERENCES members(id) ON DELETE CASCADE UNIQUE NOT NULL,
  current_stamps INT NOT NULL DEFAULT 0 CHECK (current_stamps >= 0),
  total_earned INT NOT NULL DEFAULT 0 CHECK (total_earned >= 0),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Index for fast member loyalty lookup
CREATE INDEX IF NOT EXISTS idx_member_stamps_member ON member_stamps(member_id);

-- 3. Table for Stamp Requests Queue (Real-Time cashier approval queue)
CREATE TABLE IF NOT EXISTS stamp_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id UUID REFERENCES members(id) ON DELETE CASCADE NOT NULL,
  stamps_requested INT NOT NULL DEFAULT 1 CHECK (stamps_requested > 0),
  status VARCHAR(20) NOT NULL DEFAULT 'pending', -- 'pending', 'approved', 'rejected'
  qr_code_id VARCHAR(100),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  processed_at TIMESTAMP WITH TIME ZONE
);

-- Index for live kasir queues
CREATE INDEX IF NOT EXISTS idx_stamp_requests_status ON stamp_requests(status);
CREATE INDEX IF NOT EXISTS idx_stamp_requests_member ON stamp_requests(member_id);

-- 4. Table for Reward Redemptions Ledger
CREATE TABLE IF NOT EXISTS stamp_redemptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id UUID REFERENCES members(id) ON DELETE CASCADE NOT NULL,
  reward_description TEXT NOT NULL DEFAULT 'Gratis 1 Cup Dawet Reguler',
  redeemed_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Index for redemption audits
CREATE INDEX IF NOT EXISTS idx_stamp_redemptions_member ON stamp_redemptions(member_id);
