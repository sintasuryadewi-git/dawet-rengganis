import { AksesDitolak, jagaDashboard } from '@/lib/admin-gate';
import JadwalClient from './JadwalClient';

/**
 * Jadwal Shift — SERVER COMPONENT ber-gerbang.
 */
export const dynamic = 'force-dynamic';

const IZIN = ['owner', 'admin'] as const;

export default async function Halaman() {
  const { user, ditolak } = await jagaDashboard('/dashboard/jadwal', [...IZIN]);
  if (ditolak) return <AksesDitolak peran={user.role} izin={[...IZIN]} />;
  return <JadwalClient />;
}
