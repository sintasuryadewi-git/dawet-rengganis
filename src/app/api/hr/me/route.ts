import { NextResponse } from 'next/server';
import { getAdminUserAman } from '@/lib/admin-guard';

/**
 * Identitas pemakai yang sedang login, untuk rangka menu.
 * Dipakai AdminLayout agar hanya menampilkan menu yang memang bisa
 * dibuka peran itu — menu yang pasti berujung "Akses ditolak" lebih
 * baik tidak ditampilkan sama sekali.
 */
export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await getAdminUserAman();
  if (!user) return NextResponse.json({ success: false }, { status: 401 });
  return NextResponse.json({ success: true, email: user.email, peran: user.role });
}
