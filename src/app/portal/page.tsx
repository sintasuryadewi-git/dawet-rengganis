import { redirect } from 'next/navigation';
import { getCurrentHrUser } from '@/lib/hr-auth';
import { getStaffDashboard } from '@/lib/hrStaff';
import PortalDashboard from './PortalDashboard';

/**
 * Dashboard Karyawan — SERVER COMPONENT ber-gerbang sesi login.
 * Menampilkan status hari ini, rekap bulan berjalan, "gaji berjalan"
 * (telat/SOP mengikis tunjangan kinerja — upah dasar aman), dan status
 * bonus disiplin bulanan. employeeId diambil dari sesi, bukan input manual.
 */
export const dynamic = 'force-dynamic';

export default async function PortalPage({
  searchParams,
}: {
  searchParams: { period?: string };
}) {
  const user = await getCurrentHrUser();
  if (!user) redirect('/hr/login?next=/portal');

  if (!user.employeeId) {
    return (
      <main className="min-h-screen bg-[#efe2cc] grid place-items-center p-6">
        <div className="max-w-sm text-center bg-[#fffbf3] border border-[#e6d6ba] rounded-2xl p-7">
          <h1 className="text-lg font-bold text-[#a85716] mb-2">Akun belum ditautkan</h1>
          <p className="text-sm text-[#243528]">
            Akun <b>{user.email}</b> belum terhubung ke data karyawan. Minta admin
            menautkan akun ini ke karyawan di tabel <code>app_users</code>.
          </p>
        </div>
      </main>
    );
  }

  const period =
    searchParams.period && /^\d{4}-\d{2}$/.test(searchParams.period)
      ? searchParams.period
      : undefined;

  const data = await getStaffDashboard(user.employeeId, period);
  if (!data) {
    return (
      <main className="min-h-screen bg-[#efe2cc] grid place-items-center p-6">
        <div className="max-w-sm text-center bg-[#fffbf3] border border-[#e6d6ba] rounded-2xl p-7">
          <h1 className="text-lg font-bold text-[#d1431f] mb-2">Data tidak ditemukan</h1>
          <p className="text-sm text-[#243528]">Data karyawan untuk akun ini tidak ada atau non-aktif.</p>
        </div>
      </main>
    );
  }

  return <PortalDashboard data={data} />;
}
