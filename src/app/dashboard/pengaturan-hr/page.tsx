import { AksesDitolak, jagaDashboard } from '@/lib/admin-gate';
import PengaturanClient from './PengaturanClient';

/** Pengaturan HR — mengubah cara gaji dihitung, jadi owner/admin saja. */
export const dynamic = 'force-dynamic';

const IZIN = ['owner', 'admin'] as const;

export default async function Halaman() {
  const { user, ditolak } = await jagaDashboard('/dashboard/pengaturan-hr', [...IZIN]);
  if (ditolak) return <AksesDitolak peran={user.role} izin={[...IZIN]} />;
  return <PengaturanClient />;
}
