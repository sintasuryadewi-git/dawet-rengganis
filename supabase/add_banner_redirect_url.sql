-- SQL Migration to add redirect_url to promo_banners in Supabase

ALTER TABLE promo_banners ADD COLUMN IF NOT EXISTS redirect_url TEXT DEFAULT '';
