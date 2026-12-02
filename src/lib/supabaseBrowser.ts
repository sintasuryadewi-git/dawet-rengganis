import { createBrowserClient } from '@supabase/ssr';

/**
 * Klien Supabase untuk BROWSER (komponen client) berbasis cookie sesi.
 * Dipakai halaman login HR untuk signInWithPassword. ANON key saja.
 */
export function getSupabaseBrowser() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || '',
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
  );
}
