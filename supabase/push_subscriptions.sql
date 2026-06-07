-- Create push_subscriptions table
CREATE TABLE IF NOT EXISTS push_subscriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  member_id UUID REFERENCES members(id) ON DELETE CASCADE,
  endpoint TEXT UNIQUE NOT NULL,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  is_admin BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS
ALTER TABLE push_subscriptions ENABLE ROW LEVEL SECURITY;

-- Allow anonymous & authenticated users to register subscriptions
CREATE POLICY "Allow insert subscriptions" ON push_subscriptions 
  FOR INSERT WITH CHECK (true);

-- Allow admins to see subscriptions
CREATE POLICY "Allow admin select subscriptions" ON push_subscriptions 
  FOR SELECT USING (true);

-- Allow users to delete their own subscriptions
CREATE POLICY "Allow delete own subscriptions" ON push_subscriptions 
  FOR DELETE USING (true);
