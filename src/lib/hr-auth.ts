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

/**
 * Tentukan karyawan yang "diwakili" oleh aksi (clock-in, submit SOP).
 * - Staff: HANYA boleh atas dirinya sendiri (employeeId dari sesi; body diabaikan).
 * - Manager/owner/admin: boleh bertindak atas karyawan lain bila body.employeeId diisi
 *   (mis. uji coba / koreksi), selain itu default ke dirinya sendiri.
 * Mencegah staff mengabsen atas nama orang lain dengan menebak UUID.
 */
export function resolveActingEmployeeId(
  user: HrUser,
  bodyEmployeeId?: string
): { employeeId: string | null; error?: string } {
  if (bodyEmployeeId && roleAllowed(user.role, ['manager', 'owner', 'admin'])) {
    return { employeeId: bodyEmployeeId };
  }
  if (user.employeeId) return { employeeId: user.employeeId };
  return {
    employeeId: null,
    error: 'Akun Anda belum ditautkan ke data karyawan. Hubungi admin.',
  };
}
