import { AksesDitolak, jagaDashboard } from '@/lib/admin-gate';
import { computePayrollForPeriod } from '@/lib/hrPayroll';
import { getSlipTerkunci, getStatusPeriode, type StatusPeriode } from '@/lib/payroll-kunci';
import type { PayrollResult } from '@/lib/payroll';
import PayrollClient from './PayrollClient';

/**
 * Payroll (SIAP) — SERVER COMPONENT ber-gerbang.
 * Perhitungan dijalankan di server (service role); tidak ada data gaji
 * yang bisa diakses tanpa sesi login berperan.
 */
export const dynamic = 'force-dynamic';

const IZIN = ['owner', 'admin'] as const;

function periodeBerjalanWIB(): string {
  const d = new Date(Date.now() + 7 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 7);
}

export default async function Halaman({
  searchParams,
}: {
  searchParams: { period?: string; cabang?: string };
}) {
  const { user, ditolak } = await jagaDashboard('/dashboard/payroll', [...IZIN]);
  if (ditolak) return <AksesDitolak peran={user.role} izin={[...IZIN]} />;

  const period =
    searchParams.period && /^\d{4}-\d{2}$/.test(searchParams.period)
      ? searchParams.period
      : periodeBerjalanWIB();

  let rows: PayrollResult[] = [];
  let error: string | null = null;
  let status: StatusPeriode | null = null;
  try {
    status = await getStatusPeriode(period);
    if (status.status === 'terkunci') {
      // Periode terkunci dibaca dari POTRET, bukan dihitung ulang. Inilah
      // inti perbaikannya: setelah dibayar, angkanya tidak boleh berubah
      // karena data mentahnya disentuh belakangan.
      const peta = await getSlipTerkunci(period);
      rows = Object.values(peta);
    } else {
      rows = await computePayrollForPeriod(period, searchParams.cabang);
    }
  } catch (e) {
    error = (e as Error).message;
  }

  return (
    <PayrollClient
      rows={rows}
      period={period}
      error={error}
      status={status}
      bolehKunci={user.role === 'owner'}
    />
  );
}
