import { AksesDitolak, jagaDashboard } from '@/lib/admin-gate';
import AbsensiClient from './AbsensiClient';

/**
 * Koreksi Absensi — SERVER COMPONENT ber-gerbang.
 *
 * Mengubah status sehari berarti mengubah gaji, jadi hanya owner/admin.
 */
export const dynamic = 'force-dynamic';

const IZIN = ['owner', 'admin'] as const;

export default async function Halaman() {
  const { user, ditolak } = await jagaDashboard('/dashboard/absensi', [...IZIN]);
  if (ditolak) return <AksesDitolak peran={user.role} izin={[...IZIN]} />;
  return <AbsensiClient />;
}
