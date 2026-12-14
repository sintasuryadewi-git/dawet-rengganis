import { NextResponse } from 'next/server';
import { getCurrentMitra } from '@/lib/mitra-auth';
import { catatPenjualan, hapusPenjualan } from '@/lib/mitra-pos';

/**
 * Pencatatan penjualan harian mitra.
 * Pemeriksaan stok dan harga pokok ada di fungsi SQL, bukan di sini:
 * harga pokok dibaca dari tabel produk, tidak pernah dari apa yang
 * dikirim aplikasi.
 */
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const mitra = await getCurrentMitra();
  if (!mitra) return NextResponse.json({ success: false, error: 'Harus login sebagai mitra.' }, { status: 401 });
  if (mitra.status !== 'aktif') {
    return NextResponse.json({ success: false, error: 'Kemitraan belum aktif.' }, { status: 403 });
  }

  let body: {
    tanggal?: string; pelanggan?: string; catatan?: string;
    items?: Array<{ produkId?: string; qty?: number; hargaJual?: number }>;
  };
  try { body = await request.json(); } catch {
    return NextResponse.json({ success: false, error: 'Body JSON tidak valid.' }, { status: 400 });
  }

  const items = (Array.isArray(body.items) ? body.items : [])
    .map((i) => ({
      produkId: String(i.produkId || ''),
      qty: Math.round(Number(i.qty) || 0),
      hargaJual: Math.round(Number(i.hargaJual) || 0),
    }))
    .filter((i) => i.produkId && i.qty > 0)
    .slice(0, 50);

  if (items.length === 0) {
    return NextResponse.json({ success: false, error: 'Belum ada botol yang diisi jumlahnya.' }, { status: 400 });
  }

  const hasil = await catatPenjualan({
    mitraId: mitra.mitraId,
    tanggal: String(body.tanggal || ''),
    pelanggan: String(body.pelanggan || '').trim().slice(0, 80),
    catatan: String(body.catatan || '').trim().slice(0, 300),
    items,
  });
  if (!hasil.ok) return NextResponse.json({ success: false, error: hasil.error }, { status: 400 });
  return NextResponse.json({ success: true, kode: hasil.kode, laba: hasil.laba, omzet: hasil.omzet });
}

export async function DELETE(request: Request) {
  const mitra = await getCurrentMitra();
  if (!mitra) return NextResponse.json({ success: false, error: 'Harus login sebagai mitra.' }, { status: 401 });

  const id = String(new URL(request.url).searchParams.get('id') || '');
  if (!id) return NextResponse.json({ success: false, error: 'Catatan tidak disebutkan.' }, { status: 400 });

  const hasil = await hapusPenjualan(mitra.mitraId, id);
  if (!hasil.ok) return NextResponse.json({ success: false, error: hasil.error }, { status: 400 });
  return NextResponse.json({ success: true });
}
