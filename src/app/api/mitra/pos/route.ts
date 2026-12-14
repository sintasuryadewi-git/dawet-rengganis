import { NextResponse } from 'next/server';
import { getCurrentMitra } from '@/lib/mitra-auth';
import { getKoreksi, getPenjualan, getStok } from '@/lib/mitra-pos';

/** Stok, penjualan, dan koreksi milik mitra yang sedang login. */
export const dynamic = 'force-dynamic';

export async function GET() {
  const mitra = await getCurrentMitra();
  if (!mitra) return NextResponse.json({ success: false, error: 'Harus login sebagai mitra.' }, { status: 401 });
  const [stok, penjualan, koreksi] = await Promise.all([
    getStok(mitra.mitraId), getPenjualan(mitra.mitraId), getKoreksi(mitra.mitraId),
  ]);
  return NextResponse.json({ success: true, stok, penjualan, koreksi });
}
