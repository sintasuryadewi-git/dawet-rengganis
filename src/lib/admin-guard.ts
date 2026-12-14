import { getCurrentHrUser, roleAllowed, type HrRole, type HrUser } from './hr-auth';

/**
 * Pembaca sesi admin yang tidak pernah melempar.
 *
 * getCurrentHrUser() memanggil Supabase langsung; bila env belum lengkap
 * atau Supabase sedang bermasalah, panggilan itu melempar dan route
 * menjawab 500. Pemanggil tanpa sesi seharusnya mendapat 401 yang jelas,
 * bukan galat server — dan gangguan sesaat tidak boleh terlihat seperti
 * kerusakan aplikasi.
 */
export async function getAdminUserAman(): Promise<HrUser | null> {
  try {
    return await getCurrentHrUser();
  } catch {
    return null;
  }
}

export { roleAllowed };
export type { HrRole, HrUser };
