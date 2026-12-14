import { NextResponse } from 'next/server';
import { getAdminUserAman, roleAllowed } from '@/lib/admin-guard';
import { getRingkasan } from '@/lib/mitra-ringkasan';

/**
 * Ringkasan dan rekap kemitraan untuk sisi admin.
 * Hanya membaca, jadi terbuka untuk owner/admin/manager.
 */
export const dynamic = 'force-dynamic';

const TANGGAL = /^\d{4}-\d{2}-\d{2}$/;

export async function GET(request: Request) {
  const user = await getAdminUserAman();
  if (!user) return NextResponse.json({ success: false, error: 'Harus login.' }, { status: 401 });
  if (!roleAllowed(user.role, ['owner', 'admin', 'manager'])) {
    return NextResponse.json({ success: false, error: 'Akses ditolak.' }, { status: 403 });
  }

  const q = new URL(request.url).searchParams;
  const mentahDari = String(q.get('dari') || '');
  const mentahSampai = String(q.get('sampai') || '');
  let dari = TANGGAL.test(mentahDari) ? mentahDari : null;
  let sampai = TANGGAL.test(mentahSampai) ? mentahSampai : null;

  // Rentang terbalik diluruskan, bukan ditolak: yang dimaksud jelas, dan
  // menolaknya hanya membuat orang mengetik ulang.
  if (dari && sampai && dari > sampai) [dari, sampai] = [sampai, dari];

  const label = String(q.get('label') || '').slice(0, 60) || 'Semua periode';
  return NextResponse.json({
    success: true,
    ringkasan: await getRingkasan(dari, sampai, label),
    peran: user.role,
  });
}
