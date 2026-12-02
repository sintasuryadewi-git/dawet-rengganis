import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Supabase ADMIN client — SERVER ONLY.
 *
 * Memakai SERVICE ROLE KEY sehingga melewati Row Level Security. Dipakai khusus
 * oleh API route HR (absensi, payroll, validasi) yang menyimpan data sensitif.
 * JANGAN pernah meng-import file ini dari komponen client — service role key
 * tidak boleh sampai ke browser.
 *
 * PENTING: klien dibuat LAZY (hanya saat dipanggil), bukan di level atas modul.
 * Kalau dibuat di atas, `next build` mengevaluasi modul saat "collecting page
 * data" dan createClient akan melempar "supabaseKey is required" bila env belum
 * diset — sehingga build gagal. Dengan lazy, build aman; error hanya muncul
 * saat request nyata bila env belum dikonfigurasi.
 *
 * Env yang dibutuhkan (set di server/hosting, bukan NEXT_PUBLIC_):
 *   SUPABASE_URL                 (boleh pakai NEXT_PUBLIC_SUPABASE_URL)
 *   SUPABASE_SERVICE_ROLE_KEY
 */
const supabaseUrl =
  process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

let _admin: SupabaseClient | null = null;

export function getSupabaseAdmin(): SupabaseClient {
  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error(
      'Supabase admin belum dikonfigurasi: set SUPABASE_URL & SUPABASE_SERVICE_ROLE_KEY di server.'
    );
  }
  if (!_admin) {
    _admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  }
  return _admin;
}

export function isAdminConfigured(): boolean {
  return Boolean(supabaseUrl && serviceRoleKey);
}
