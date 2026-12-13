import { NextResponse } from 'next/server';
import { getCurrentMitra } from '@/lib/mitra-auth';
import { getKatalog } from '@/lib/mitra-order';

/** Katalog botol khusus mitra. Hanya untuk mitra yang sudah login & aktif. */
export const dynamic = 'force-dynamic';

export async function GET() {
  const mitra = await getCurrentMitra();
  if (!mitra) return NextResponse.json({ success: false, error: 'Harus login sebagai mitra.' }, { status: 401 });
  if (mitra.status !== 'aktif') {
    return NextResponse.json({ success: false, error: 'Kemitraan belum aktif.' }, { status: 403 });
  }
  return NextResponse.json({ success: true, katalog: await getKatalog() });
}
