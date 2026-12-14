-- =============================================================
-- SATU LOGIN — membersihkan sisa sistem login lama.
-- JALANKAN HANYA SETELAH kamu berhasil masuk lewat /hr/login
-- dengan akun berperan owner. Sebelum itu, jangan dijalankan.
-- =============================================================

-- 1) PERIKSA DULU: ada akun berperan owner?
-- Kalau hasilnya kosong, BERHENTI — jalankan bagian 3 lebih dulu.
select u.email, a.role, a.cabang
  from public.app_users a
  join auth.users u on u.id = a.auth_user_id
 order by a.role;

-- 2) HAPUS KREDENSIAL LAMA DARI TABEL
-- Username dan password dashboard lama tersimpan apa adanya di sini dan
-- terbaca oleh siapa pun yang bisa membuka Supabase. Aplikasi sudah tidak
-- membacanya lagi, jadi isinya dikosongkan. Kolomnya dibiarkan ada supaya
-- peramban yang masih memegang versi lama aplikasi tidak error.
update public.store_settings
   set admin_username = null,
       admin_password = null;

-- 3) BILA BELUM PUNYA AKUN OWNER
-- Buat akunnya dulu di Supabase → Authentication → Users → Add user,
-- lalu jalankan ini dengan email yang sama:
--
-- insert into public.app_users (auth_user_id, role)
-- select id, 'owner' from auth.users where email = 'email-kamu@contoh.com'
-- on conflict (auth_user_id) do update set role = 'owner';

-- 4) PERIKSA HASIL
select
  (select count(*) from public.app_users where role = 'owner') as akun_owner,
  (select count(*) from public.store_settings
     where admin_password is not null) as kredensial_lama_tersisa;
