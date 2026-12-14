import { NextResponse } from 'next/server';
import { getCurrentMitra } from '@/lib/mitra-auth';
import { ajukanEvent, getEventMitra } from '@/lib/mitra-event';

/** Pengajuan acara besar oleh mitra. */
export const dynamic = 'force-dynamic';

const TANGGAL = /^\d{4}-\d{2}-\d{2}$/;

export async function GET() {
  const mitra = await getCurrentMitra();
  if (!mitra) return NextResponse.json({ success: false, error: 'Harus login sebagai mitra.' }, { status: 401 });
  return NextResponse.json({ success: true, event: await getEventMitra(mitra.mitraId) });
}

export async function POST(request: Request) {
  const mitra = await getCurrentMitra();
  if (!mitra) return NextResponse.json({ success: false, error: 'Harus login sebagai mitra.' }, { status: 401 });
  if (mitra.status !== 'aktif') {
    return NextResponse.json({ success: false, error: 'Kemitraan belum aktif.' }, { status: 403 });
  }

  let body: {
    jenis?: string; namaAcara?: string; tanggal?: string; porsi?: number;
    lokasi?: string; kontak?: string; catatan?: string;
  };
  try { body = await request.json(); } catch {
    return NextResponse.json({ success: false, error: 'Body JSON tidak valid.' }, { status: 400 });
  }

  const namaAcara = String(body.namaAcara || '').trim();
  if (namaAcara.length < 3) {
    return NextResponse.json({ success: false, error: 'Tulis dulu nama atau keterangan acaranya.' }, { status: 400 });
  }

  const hasil = await ajukanEvent({
    mitraId: mitra.mitraId,
    jenis: String(body.jenis || 'lainnya').slice(0, 20),
    namaAcara: namaAcara.slice(0, 120),
    tanggal: TANGGAL.test(String(body.tanggal || '')) ? String(body.tanggal) : null,
    porsi: Math.max(0, Math.round(Number(body.porsi) || 0)),
    lokasi: String(body.lokasi || '').trim().slice(0, 160),
    kontak: String(body.kontak || '').trim().slice(0, 120),
    catatan: String(body.catatan || '').trim().slice(0, 600),
  });
  if (!hasil.ok) return NextResponse.json({ success: false, error: hasil.error }, { status: 400 });
  return NextResponse.json({ success: true, kode: hasil.kode });
}
