import { NextResponse } from 'next/server';
import { getCurrentMitra } from '@/lib/mitra-auth';
import { ajukanTopup, getTopupMitra } from '@/lib/mitra-topup';

/**
 * Pengajuan top-up saldo oleh mitra.
 * Bukti transfer wajib — tanpa itu pengajuan ditolak di server, bukan
 * hanya di tampilan, supaya bukti tidak pernah hilang di chat.
 */
export const dynamic = 'force-dynamic';

export async function GET() {
  const mitra = await getCurrentMitra();
  if (!mitra) return NextResponse.json({ success: false, error: 'Harus login sebagai mitra.' }, { status: 401 });
  return NextResponse.json({ success: true, topup: await getTopupMitra(mitra.mitraId) });
}

export async function POST(request: Request) {
  const mitra = await getCurrentMitra();
  if (!mitra) return NextResponse.json({ success: false, error: 'Harus login sebagai mitra.' }, { status: 401 });
  if (mitra.status !== 'aktif') {
    return NextResponse.json({ success: false, error: 'Kemitraan belum aktif.' }, { status: 403 });
  }

  let body: { nominal?: number; metode?: string; tanggalTransfer?: string; buktiUrl?: string; catatan?: string };
  try { body = await request.json(); } catch {
    return NextResponse.json({ success: false, error: 'Body JSON tidak valid.' }, { status: 400 });
  }

  const nominal = Math.round(Number(body.nominal) || 0);
  if (nominal <= 0) {
    return NextResponse.json({ success: false, error: 'Nominal top-up belum diisi.' }, { status: 400 });
  }
  if (nominal > 100_000_000) {
    return NextResponse.json({ success: false, error: 'Nominal terlalu besar. Hubungi admin untuk jumlah sebesar ini.' }, { status: 400 });
  }
  const buktiUrl = String(body.buktiUrl || '').trim();
  if (!buktiUrl) {
    return NextResponse.json(
      { success: false, error: 'Bukti transfer belum diunggah. Tanpa bukti, pengajuan tidak bisa dikirim.' },
      { status: 400 },
    );
  }

  const hasil = await ajukanTopup(mitra.mitraId, {
    nominal,
    metode: String(body.metode || 'Transfer bank').slice(0, 60),
    tanggalTransfer: /^\d{4}-\d{2}-\d{2}$/.test(String(body.tanggalTransfer || '')) ? String(body.tanggalTransfer) : null,
    buktiUrl: buktiUrl.slice(0, 1000),
    catatan: String(body.catatan || '').trim().slice(0, 300) || null,
  });
  if (!hasil.ok) return NextResponse.json({ success: false, error: hasil.pesan }, { status: 500 });
  return NextResponse.json({ success: true, id: hasil.id });
}
