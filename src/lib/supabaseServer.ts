import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

/**
 * Klien Supabase untuk SERVER (Server Component / Route Handler) berbasis
 * cookie sesi Supabase Auth. Dipakai untuk membaca sesi login peran HR.
 *
 * Memakai ANON key (aman di server) + cookie sesi; RLS tetap berlaku sesuai
 * user yang login. Untuk operasi yang melewati RLS (tulis data HR sensitif),
 * tetap gunakan supabaseAdmin (service role), bukan klien ini.
 *
 * Dibuat per-request (bukan di level atas modul) agar build aman.
 */
export function getSupabaseServer() {
  const cookieStore = cookies();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
  return createServerClient(url, anon, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        // Di Server Component, set cookie bisa dilarang — abaikan dengan aman.
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          /* no-op pada RSC */
        }
      },
    },
  });
}
