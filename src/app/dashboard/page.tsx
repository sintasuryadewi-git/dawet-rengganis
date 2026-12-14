import { AksesDitolak, jagaDashboard } from '@/lib/admin-gate';
import { getBerandaOwner } from '@/lib/dashboard-ringkasan';
import RingkasanClient from './RingkasanClient';

/**
 * Beranda pengelola — SERVER COMPONENT ber-gerbang.
 * Angka kemitraan diambil di server (service role); angka toko tetap
 * dibaca di peramban seperti sebelumnya.
 */
export const dynamic = 'force-dynamic';

const IZIN = ['owner', 'admin'] as const;

export default async function Halaman() {
  const { user, ditolak } = await jagaDashboard('/dashboard', [...IZIN]);
  if (ditolak) return <AksesDitolak peran={user.role} izin={[...IZIN]} />;

  const beranda = await getBerandaOwner();
  return <RingkasanClient beranda={beranda} />;
}
