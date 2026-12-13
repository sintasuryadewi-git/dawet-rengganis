-- =============================================================
-- Foto landing page kemitraan (/kemitraan)
-- Jalankan sekali di Supabase → SQL Editor → New query → Run.
-- Aman diulang: memakai IF NOT EXISTS.
-- =============================================================

alter table public.store_settings
  add column if not exists kemitraan_media jsonb not null default '{}'::jsonb;

comment on column public.store_settings.kemitraan_media is
  'Foto landing page /kemitraan: heroLandscapeUrl, botol150Url, botol250Url, prosesUrl, komunitasUrl, teksturUrl';

-- Pastikan baris pengaturan toko sudah ada (id = 1).
insert into public.store_settings (id)
select 1
where not exists (select 1 from public.store_settings where id = 1);
