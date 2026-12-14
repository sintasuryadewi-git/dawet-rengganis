import { AksesDitolak, jagaDashboard } from '@/lib/admin-gate';
import MitraWilayahClient from './MitraWilayahClient';

/**
 * Mitra per Wilayah — SERVER COMPONENT ber-gerbang.
 */
export const dynamic = 'force-dynamic';

const IZIN = ['owner', 'admin', 'manager'] as const;

export default async function Halaman() {
  const { user, ditolak } = await jagaDashboard('/dashboard/mitra-wilayah', [...IZIN]);
  if (ditolak) return <AksesDitolak peran={user.role} izin={[...IZIN]} />;
  return <MitraWilayahClient peran={user.role ?? ''} />;
}
