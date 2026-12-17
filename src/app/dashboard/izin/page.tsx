import { AksesDitolak, jagaDashboard } from '@/lib/admin-gate';
import IzinClient from './IzinClient';

/**
 * Pengajuan Izin & Cuti — SERVER COMPONENT ber-gerbang.
 *
 * Manager dan admin boleh MELIHAT antreannya, tapi hanya owner yang boleh
 * memutus: izin menyangkut uang, dan leveling aksesnya mengikuti aturan yang
 * sama dengan konfirmasi top-up dan klaim rusak di kemitraan.
 */
export const dynamic = 'force-dynamic';

const IZIN = ['owner', 'admin', 'manager'] as const;

export default async function Halaman() {
  const { user, ditolak } = await jagaDashboard('/dashboard/izin', [...IZIN]);
  if (ditolak) return <AksesDitolak peran={user.role} izin={[...IZIN]} />;
  return <IzinClient peran={user.role ?? ''} />;
}
