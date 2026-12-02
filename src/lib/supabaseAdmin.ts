import { createClient } from '@supabase/supabase-js';

/**
 * Supabase ADMIN client — SERVER ONLY.
 *
 * Memakai SERVICE ROLE KEY sehingga melewati Row Level Security. Dipakai khusus
 * oleh API route HR (absensi, payroll, validasi) yang menyimpan data sensitif.
 * JANGAN pernah meng-import file ini dari komponen client — service role key
 * tidak boleh sampai ke browser.
 *
 * Env yang dibutuhkan (set di server/hosting, bukan NEXT_PUBLIC_):
 *   SUPABASE_URL                 (boleh pakai NEXT_PUBLIC_SUPABASE_URL)
 *   SUPABASE_SERVICE_ROLE_KEY
 */
const supabaseUrl =
  process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

export const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

export function isAdminConfigured(): boolean {
  return Boolean(supabaseUrl && serviceRoleKey);
}
