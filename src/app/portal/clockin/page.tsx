import { redirect } from 'next/navigation';
import { getCurrentHrUser } from '@/lib/hr-auth';
import ClockInClient from './ClockInClient';

/**
 * Clock In/Out — SERVER COMPONENT ber-gerbang sesi login.
 * Karyawan diambil dari sesi (API /api/hr/clockin memverifikasi ulang),
 * tidak ada lagi input UUID manual.
 */
export const dynamic = 'force-dynamic';

export default async function ClockInPage() {
  const user = await getCurrentHrUser();
  if (!user) redirect('/hr/login?next=/portal/clockin');

  if (!user.employeeId) {
    return (
      <main className="min-h-screen bg-[#efe2cc] grid place-items-center p-6">
        <div className="max-w-sm text-center bg-[#fffbf3] border border-[#e6d6ba] rounded-2xl p-7">
          <h1 className="text-lg font-bold text-[#a85716] mb-2">Akun belum ditautkan</h1>
          <p className="text-sm text-[#243528]">
            Akun <b>{user.email}</b> belum terhubung ke data karyawan. Hubungi admin.
          </p>
        </div>
      </main>
    );
  }

  return <ClockInClient />;
}
