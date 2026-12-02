import { redirect } from 'next/navigation';
import { getCurrentHrUser, roleAllowed } from '@/lib/hr-auth';
import { computePayrollForPeriod } from '@/lib/hrPayroll';
import type { PayrollResult } from '@/lib/payroll';
import PayrollClient from './PayrollClient';

/**
 * Halaman Payroll — SERVER COMPONENT ber-gerbang.
 * Hanya peran owner/admin yang boleh melihat (data gaji sensitif).
 * Perhitungan dijalankan server-side (service role); tidak ada data gaji
 * yang bisa diakses tanpa sesi login berperan.
 */
export const dynamic = 'force-dynamic';

function currentPeriodWIB(): string {
  const d = new Date(Date.now() + 7 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 7);
}

export default async function PayrollPage({
  searchParams,
}: {
  searchParams: { period?: string; cabang?: string };
}) {
  const user = await getCurrentHrUser();
  if (!user) redirect('/hr/login?next=/dashboard/payroll');

  if (!roleAllowed(user.role, ['owner', 'admin'])) {
    return (
      <main className="min-h-screen bg-[#efe2cc] grid place-items-center p-6">
        <div className="max-w-sm text-center bg-[#fffbf3] border border-[#e6d6ba] rounded-2xl p-7">
          <h1 className="text-lg font-bold text-[#d1431f] mb-2">Akses ditolak</h1>
          <p className="text-sm text-[#243528]">
            Halaman payroll hanya untuk peran <b>owner</b> atau <b>admin</b>.
            Peran akun ini: <b>{user.role ?? 'belum diatur'}</b>.
          </p>
        </div>
      </main>
    );
  }

  const period =
    searchParams.period && /^\d{4}-\d{2}$/.test(searchParams.period)
      ? searchParams.period
      : currentPeriodWIB();

  let rows: PayrollResult[] = [];
  let error: string | null = null;
  try {
    rows = await computePayrollForPeriod(period, searchParams.cabang);
  } catch (e) {
    error = (e as Error).message;
  }

  return <PayrollClient rows={rows} period={period} error={error} />;
}
