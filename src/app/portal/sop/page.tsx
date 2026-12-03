import { redirect } from 'next/navigation';
import { getCurrentHrUser } from '@/lib/hr-auth';
import SopClient from './SopClient';

/**
 * SOP harian staff — SERVER COMPONENT ber-gerbang sesi login.
 * Karyawan diambil dari sesi; tidak ada input UUID manual.
 */
export const dynamic = 'force-dynamic';

export default async function SopPage() {
  const user = await getCurrentHrUser();
  if (!user) redirect('/hr/login?next=/portal/sop');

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

  return <SopClient />;
}
