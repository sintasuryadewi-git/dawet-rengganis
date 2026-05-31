-- Add OTP security columns to affiliates table for 2FA verification
ALTER TABLE affiliates ADD COLUMN IF NOT EXISTS otp_code VARCHAR(10) DEFAULT NULL;
ALTER TABLE affiliates ADD COLUMN IF NOT EXISTS otp_expires_at TIMESTAMP WITH TIME ZONE DEFAULT NULL;
