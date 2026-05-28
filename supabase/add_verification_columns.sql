-- Add verification status columns to leads table
ALTER TABLE leads ADD COLUMN IF NOT EXISTS phone_verified BOOLEAN DEFAULT FALSE;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS instagram_verified BOOLEAN DEFAULT FALSE;
