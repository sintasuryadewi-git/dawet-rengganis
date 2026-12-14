import { AksesDitolak, jagaDashboard } from '@/lib/admin-gate';
import ValidasiClient from './ValidasiClient';

/**
 * Validasi SOP — SERVER COMPONENT ber-gerbang.
 */
export const dynamic = 'force-dynamic';

const IZIN = ['manager', 'owner', 'admin'] as const;

export default async function Halaman() {
  const { user, ditolak } = await jagaDashboard('/dashboard/validasi', [...IZIN]);
  if (ditolak) return <AksesDitolak peran={user.role} izin={[...IZIN]} />;
  return <ValidasiClient />;
}
