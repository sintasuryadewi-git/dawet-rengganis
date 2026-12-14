import { AksesDitolak, jagaDashboard } from '@/lib/admin-gate';
import KaryawanClient from './KaryawanClient';

/**
 * Kelola Karyawan — SERVER COMPONENT ber-gerbang.
 */
export const dynamic = 'force-dynamic';

const IZIN = ['owner', 'admin'] as const;

export default async function Halaman() {
  const { user, ditolak } = await jagaDashboard('/dashboard/karyawan', [...IZIN]);
  if (ditolak) return <AksesDitolak peran={user.role} izin={[...IZIN]} />;
  return <KaryawanClient />;
}
