import { getSupabaseServer } from './supabaseServer';
import { getSupabaseAdmin, isAdminConfigured } from './supabaseAdmin';

/**
 * Identitas mitra yang sedang login (SERVER-ONLY).
 * Sesi dibaca dari cookie Supabase Auth, lalu dicocokkan ke baris
 * mitra_dropship lewat auth_user_id.
 */
export interface MitraUser {
  authUserId: string;
  email: string | null;
  mitraId: string;
  nama: string;
  noHp: string;
  kota: string | null;
  status: string;
}

export async function getCurrentMitra(): Promise<MitraUser | null> {
  if (!isAdminConfigured()) return null;

  const supa = getSupabaseServer();
  const { data: { user } } = await supa.auth.getUser();
  if (!user) return null;

  const supabaseAdmin = getSupabaseAdmin();
  const { data, error } = await supabaseAdmin
    .from('mitra_dropship')
    .select('id, nama, no_hp, kota, status, email')
    .eq('auth_user_id', user.id)
    .maybeSingle();
  if (error || !data) return null;

  return {
    authUserId: user.id,
    email: (data.email as string) ?? user.email ?? null,
    mitraId: data.id as string,
    nama: data.nama as string,
    noHp: data.no_hp as string,
    kota: (data.kota as string) ?? null,
    status: data.status as string,
  };
}

/** Periode berjalan (WIB) dalam format YYYY-MM. */
export function periodeWIB(): string {
  return new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 7);
}
