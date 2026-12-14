import { AksesDitolak, jagaDashboard } from '@/lib/admin-gate';
import AffiliateClient from './AffiliateClient';

/**
 * Kemitraan Afiliasi — SERVER COMPONENT ber-gerbang.
 * Dulu halaman ini hanya dijaga sesi peramban; sekarang peran dibaca
 * dari Supabase sebelum halamannya dikirim.
 */
export const dynamic = 'force-dynamic';

const IZIN = ['owner', 'admin'] as const;

export default async function Halaman() {
  const { user, ditolak } = await jagaDashboard('/dashboard/affiliate', [...IZIN]);
  if (ditolak) return <AksesDitolak peran={user.role} izin={[...IZIN]} />;
  return <AffiliateClient />;
}
