import { NextResponse } from 'next/server';
import { getCurrentMitra } from '@/lib/mitra-auth';
import { buatPesanan, getPesanan } from '@/lib/mitra-order';

/**
 * Pesanan mitra.
 *  GET  -> daftar pesanan milik mitra yang sedang login
 *  POST -> buat pesanan baru (saldo dipotong di dalam satu transaksi SQL)
 *
 * Harga tidak pernah diambil dari body; klien hanya mengirim produk dan jumlah.
 */
export const dynamic = 'force-dynamic';

export async function GET() {
  const mitra = await getCurrentMitra();
  if (!mitra) return NextResponse.json({ success: false, error: 'Harus login sebagai mitra.' }, { status: 401 });
  return NextResponse.json({ success: true, pesanan: await getPesanan(mitra.mitraId) });
}

export async function POST(request: Request) {
  const mitra = await getCurrentMitra();
  if (!mitra) return NextResponse.json({ success: false, error: 'Harus login sebagai mitra.' }, { status: 401 });
  if (mitra.status !== 'aktif') {
    return NextResponse.json({ success: false, error: 'Kemitraan belum aktif.' }, { status: 403 });
  }

  let body: {
    metode?: string; tanggalTerima?: string; alamat?: string; catatan?: string;
    items?: { produkId?: string; qty?: number }[];
  };
  try { body = await request.json(); } catch {
    return NextResponse.json({ success: false, error: 'Body JSON tidak valid.' }, { status: 400 });
  }

  const metode = body.metode === 'ambil' ? 'ambil' : 'kirim';
  const items = (Array.isArray(body.items) ? body.items : [])
    .map((i) => ({ produkId: String(i?.produkId || ''), qty: Math.max(0, Math.round(Number(i?.qty) || 0)) }))
    .filter((i) => i.produkId && i.qty > 0);

  if (items.length === 0) {
    return NextResponse.json({ success: false, error: 'Keranjang masih kosong.' }, { status: 400 });
  }
  if (metode === 'kirim' && !String(body.alamat || '').trim()) {
    return NextResponse.json({ success: false, error: 'Alamat pengiriman belum diisi.' }, { status: 400 });
  }

  const potong = (v: unknown, max: number) => String(v || '').trim().slice(0, max) || null;
  const tanggal = /^\d{4}-\d{2}-\d{2}$/.test(String(body.tanggalTerima || '')) ? String(body.tanggalTerima) : null;

  const hasil = await buatPesanan(mitra.mitraId, {
    metode,
    tanggalTerima: tanggal,
    alamat: metode === 'kirim' ? potong(body.alamat, 400) : null,
    catatan: potong(body.catatan, 300),
    items,
  });

  if (!hasil.ok) {
    return NextResponse.json(
      { success: false, error: hasil.pesan, kode: hasil.kode, kurang: hasil.kurang ?? 0 },
      { status: hasil.kode === 'GAGAL' ? 500 : 400 },
    );
  }
  return NextResponse.json({ success: true, ...hasil });
}
