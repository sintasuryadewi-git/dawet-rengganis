import { getSupabaseServer } from './supabaseServer';
import { getSupabaseAdmin, isAdminConfigured } from './supabaseAdmin';

/**
 * Autentikasi & peran HR (server-side).
 *
 * Peran diambil dari tabel app_users (lihat supabase/hr_schema.sql). Sesi login
 * dibaca dari cookie Supabase Auth; peran dilookup via service role agar tidak
 * bergantung pada policy RLS app_users.
 */
export type HrRole = 'staff' | 'manager' | 'owner' | 'admin';

export interface HrUser {
  userId: string;
  email: string | null;
  role: HrRole | null;
  cabang: string | null;
  employeeId: string | null;
}

export async function getCurrentHrUser(): Promise<HrUser | null> {
  const supa = getSupabaseServer();
  const {
    data: { user },
  } = await supa.auth.getUser();
  if (!user) return null;

  let role: HrRole | null = null;
  let cabang: string | null = null;
  let employeeId: string | null = null;
  if (isAdminConfigured()) {
    const { data } = await getSupabaseAdmin()
      .from('app_users')
      .select('role, cabang, employee_id')
      .eq('auth_user_id', user.id)
      .single();
    role = (data?.role as HrRole) ?? null;
    cabang = (data?.cabang as string) ?? null;
    employeeId = (data?.employee_id as string) ?? null;
  }
  return { userId: user.id, email: user.email ?? null, role, cabang, employeeId };
}

export function roleAllowed(role: HrRole | null, allowed: HrRole[]): boolean {
  return Boolean(role && allowed.includes(role));
}
