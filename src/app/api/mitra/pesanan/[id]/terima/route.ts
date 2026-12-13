import { NextResponse } from 'next/server';
import { getCurrentMitra } from '@/lib/mitra-auth';
import { konfirmasiTerima } from '@/lib/mitra-order';
import { hariIniWIB } from '@/lib/mitra-bisnis';

/**
 * Mitra menandai barang sudah diterima — satu-satunya jalan pesanan
 * menjadi 'selesai'. Admin tidak menutup pesanan sepihak.
 */
export const dynamic = 'force-dynamic';

export async function POST(_request: Request, { params }: { params: { id: string } }) {
  const mitra = await getCurrentMitra();
  if (!mitra) return NextResponse.json({ success: false, error: 'Harus login sebagai mitra.' }, { status: 401 });

  const ok = await konfirmasiTerima(mitra.mitraId, params.id, hariIniWIB());
  if (!ok) {
    return NextResponse.json(
      { success: false, error: 'Pesanan tidak ditemukan atau belum berstatus dikirim.' },
      { status: 400 },
    );
  }
  return NextResponse.json({ success: true });
}
