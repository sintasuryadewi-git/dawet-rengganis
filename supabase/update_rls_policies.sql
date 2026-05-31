-- ====================================================================
-- MIGRATION: UPDATE RLS POLICIES FOR ANONYMOUS PORTAL-FIRST ACCESS
-- ====================================================================
-- Karena portal afiliasi menggunakan akses berbasis Kode Referral (Tanpa Supabase Auth standard JWT),
-- seluruh query server-side Next.js berjalan di bawah role 'anon'.
-- Kebijakan di bawah ini memberikan izin kepada role 'anon' agar fitur Atur Target,
-- Views Manual, dan Laporan Grafik Klik dapat berfungsi dengan sempurna.

-- 1. Izin CRUD penuh untuk Atur Target Komisi (affiliate_goals) bagi anon
DROP POLICY IF EXISTS affiliate_goals_all_anon ON affiliate_goals;
CREATE POLICY affiliate_goals_all_anon ON affiliate_goals 
  FOR ALL TO anon 
  USING (true)
  WITH CHECK (true);

-- 2. Izin CRUD penuh untuk Pencatatan Views (affiliate_self_reported_views) bagi anon
DROP POLICY IF EXISTS affiliate_self_views_all_anon ON affiliate_self_reported_views;
CREATE POLICY affiliate_self_views_all_anon ON affiliate_self_reported_views 
  FOR ALL TO anon 
  USING (true)
  WITH CHECK (true);

-- 3. Izin Baca (SELECT) data Klik (affiliate_clicks) bagi anon untuk visualisasi grafik funnel
DROP POLICY IF EXISTS affiliate_clicks_select_anon ON affiliate_clicks;
CREATE POLICY affiliate_clicks_select_anon ON affiliate_clicks 
  FOR SELECT TO anon 
  USING (true);
