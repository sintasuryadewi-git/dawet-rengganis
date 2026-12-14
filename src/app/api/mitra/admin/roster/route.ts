import { NextResponse } from 'next/server';
import { getAdminUserAman, roleAllowed } from '@/lib/admin-guard';
import { getRosterMitra, setWilayahMitra, tambahFollowUp, ubahFollowUp } from '@/lib/mitra-roster';

/**
 * Daftar mitra per wilayah, aktif dan tidak aktif, beserta daftar
 * follow-up pengaktifan kembali.
 *
 * Mengelola follow-up dan memperbaiki wilayah adalah pekerjaan operasional,
 * jadi boleh owner/admin/manager. Yang menyentuh saldo ada di rute lain.
 */
export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await getAdminUserAman();
  if (!user) return NextResponse.json({ success: false, error: 'Harus login.' }, { status: 401 });
  if (!roleAllowed(user.role, ['owner', 'admin', 'manager'])) {
    return NextResponse.json({ success: false, error: 'Akses ditolak.' }, { status: 403 });
  }
  return NextResponse.json({ success: true, mitra: await getRosterMitra(), peran: user.role });
}

export async function POST(request: Request) {
  const user = await getAdminUserAman();
  if (!user) return NextResponse.json({ success: false, error: 'Harus login.' }, { status: 401 });
  if (!roleAllowed(user.role, ['owner', 'admin', 'manager'])) {
    return NextResponse.json({ success: false, error: 'Akses ditolak.' }, { status: 403 });
  }

  let body: {
    aksi?: string; mitraIds?: string[]; promo?: string; catatan?: string;
    id?: string; status?: string; mitraId?: string; wilayah?: string;
  };
  try { body = await request.json(); } catch {
    return NextResponse.json({ success: false, error: 'Body JSON tidak valid.' }, { status: 400 });
  }

  if (body.aksi === 'followup') {
    const hasil = await tambahFollowUp({
      mitraIds: Array.isArray(body.mitraIds) ? body.mitraIds.map(String).slice(0, 200) : [],
      promo: String(body.promo || '').trim().slice(0, 200),
      catatan: String(body.catatan || '').trim().slice(0, 400),
      oleh: user.userId,
    });
    if (!hasil.ok) return NextResponse.json({ success: false, error: hasil.error }, { status: 400 });
    return NextResponse.json({ success: true, ditambah: hasil.ditambah });
  }

  if (body.aksi === 'ubah-followup') {
    const id = String(body.id || '');
    const status = String(body.status || '');
    if (!id || !['terbuka', 'dihubungi', 'selesai'].includes(status)) {
      return NextResponse.json({ success: false, error: 'Permintaan tidak lengkap.' }, { status: 400 });
    }
    const hasil = await ubahFollowUp(id, status as 'terbuka' | 'dihubungi' | 'selesai');
    if (!hasil.ok) return NextResponse.json({ success: false, error: hasil.error }, { status: 400 });
    return NextResponse.json({ success: true });
  }

  if (body.aksi === 'wilayah') {
    const mitraId = String(body.mitraId || '');
    if (!mitraId) return NextResponse.json({ success: false, error: 'Mitra tidak disebutkan.' }, { status: 400 });
    const hasil = await setWilayahMitra(mitraId, String(body.wilayah || '').slice(0, 40));
    if (!hasil.ok) return NextResponse.json({ success: false, error: 'Gagal menyimpan wilayah.' }, { status: 400 });
    return NextResponse.json({ success: true });
  }

  return NextResponse.json({ success: false, error: 'Aksi tidak dikenal.' }, { status: 400 });
}
