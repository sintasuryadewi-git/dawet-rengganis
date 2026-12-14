import { AksesDitolak, jagaDashboard } from '@/lib/admin-gate';
import MitraMateriAdminClient from './MitraMateriAdminClient';

/**
 * Materi & Event Mitra — SERVER COMPONENT ber-gerbang.
 */
export const dynamic = 'force-dynamic';

const IZIN = ['owner', 'admin', 'manager'] as const;

export default async function Halaman() {
  const { user, ditolak } = await jagaDashboard('/dashboard/mitra-materi', [...IZIN]);
  if (ditolak) return <AksesDitolak peran={user.role} izin={[...IZIN]} />;
  return <MitraMateriAdminClient peran={user.role ?? ''} />;
}
