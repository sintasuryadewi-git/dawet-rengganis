import { AksesDitolak, jagaDashboard } from '@/lib/admin-gate';
import MitraPesananClient from './MitraPesananClient';

/**
 * Pesanan & Top-Up Mitra — SERVER COMPONENT ber-gerbang.
 */
export const dynamic = 'force-dynamic';

const IZIN = ['owner', 'admin', 'manager'] as const;

export default async function Halaman() {
  const { user, ditolak } = await jagaDashboard('/dashboard/mitra-pesanan', [...IZIN]);
  if (ditolak) return <AksesDitolak peran={user.role} izin={[...IZIN]} />;
  return <MitraPesananClient peran={user.role ?? ''} />;
}
