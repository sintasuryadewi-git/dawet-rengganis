import { NextResponse } from 'next/server';
import { getCurrentMitra } from '@/lib/mitra-auth';
import { catatKoreksi } from '@/lib/mitra-pos';

/** Koreksi stok: botol pecah, kedaluwarsa, hilang, atau hasil hitung ulang. */
export const dynamic = 'force-dynamic';

const TIPE = ['rusak', 'kedaluwarsa', 'hilang', 'opname', 'lainnya'];

export async function POST(request: Request) {
  const mitra = await getCurrentMitra();
  if (!mitra) return NextResponse.json({ success: false, error: 'Harus login sebagai mitra.' }, { status: 401 });
  if (mitra.status !== 'aktif') {
    return NextResponse.json({ success: false, error: 'Kemitraan belum aktif.' }, { status: 403 });
  }

  let body: { nama?: string; ukuran?: string; qty?: number; tipe?: string; catatan?: string };
  try { body = await request.json(); } catch {
    return NextResponse.json({ success: false, error: 'Body JSON tidak valid.' }, { status: 400 });
  }

  const nama = String(body.nama || '').trim();
  const ukuran = String(body.ukuran || '').trim();
  const qty = Math.round(Number(body.qty) || 0);
  if (!nama || !ukuran) {
    return NextResponse.json({ success: false, error: 'Produk belum dipilih.' }, { status: 400 });
  }
  if (!qty) {
    return NextResponse.json({ success: false, error: 'Jumlah koreksi belum diisi.' }, { status: 400 });
  }
  if (Math.abs(qty) > 10_000) {
    return NextResponse.json({ success: false, error: 'Jumlah koreksi terlalu besar.' }, { status: 400 });
  }

  const tipe = TIPE.includes(String(body.tipe)) ? String(body.tipe) : 'lainnya';
  const hasil = await catatKoreksi({
    mitraId: mitra.mitraId, nama, ukuran, qty, tipe,
    catatan: String(body.catatan || '').trim().slice(0, 200),
  });
  if (!hasil.ok) return NextResponse.json({ success: false, error: hasil.error }, { status: 400 });
  return NextResponse.json({ success: true });
}
