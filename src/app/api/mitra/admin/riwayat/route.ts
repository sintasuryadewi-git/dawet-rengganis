import { NextResponse } from 'next/server';
import { getAdminUserAman, roleAllowed } from '@/lib/admin-guard';
import { getPesanan } from '@/lib/mitra-order';
import { getKlaimMitra } from '@/lib/mitra-klaim';

/**
 * Riwayat pesanan satu mitra, untuk dibuka dari kartu mitra.
 * Hanya membaca, jadi terbuka untuk owner/admin/manager.
 */
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const user = await getAdminUserAman();
  if (!user) return NextResponse.json({ success: false, error: 'Harus login.' }, { status: 401 });
  if (!roleAllowed(user.role, ['owner', 'admin', 'manager'])) {
    return NextResponse.json({ success: false, error: 'Akses ditolak.' }, { status: 403 });
  }

  const mitraId = String(new URL(request.url).searchParams.get('mitraId') || '');
  if (!mitraId) {
    return NextResponse.json({ success: false, error: 'Mitra tidak disebutkan.' }, { status: 400 });
  }

  const [pesanan, klaim] = await Promise.all([getPesanan(mitraId), getKlaimMitra(mitraId)]);
  return NextResponse.json({ success: true, pesanan, klaim });
}
