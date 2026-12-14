import { NextResponse } from 'next/server';
import { getCurrentMitra } from '@/lib/mitra-auth';
import { ajukanKlaim, getKlaimMitra } from '@/lib/mitra-klaim';

/**
 * Klaim barang rusak oleh mitra.
 * Batas waktu, keabsahan bukti, dan jumlah botol diperiksa di fungsi SQL,
 * bukan di sini, supaya tidak ada jalan pintas lewat pemanggil lain.
 */
export const dynamic = 'force-dynamic';

export async function GET() {
  const mitra = await getCurrentMitra();
  if (!mitra) return NextResponse.json({ success: false, error: 'Harus login sebagai mitra.' }, { status: 401 });
  return NextResponse.json({ success: true, klaim: await getKlaimMitra(mitra.mitraId) });
}

export async function POST(request: Request) {
  const mitra = await getCurrentMitra();
  if (!mitra) return NextResponse.json({ success: false, error: 'Harus login sebagai mitra.' }, { status: 401 });
  if (mitra.status !== 'aktif') {
    return NextResponse.json({ success: false, error: 'Kemitraan belum aktif.' }, { status: 403 });
  }

  let body: {
    pesananId?: string; jumlahBotol?: number; deskripsi?: string;
    buktiUrl?: string; buktiTipe?: string; buktiWaktu?: string;
    nama?: string; ukuran?: string;
  };
  try { body = await request.json(); } catch {
    return NextResponse.json({ success: false, error: 'Body JSON tidak valid.' }, { status: 400 });
  }

  const pesananId = String(body.pesananId || '');
  if (!pesananId) {
    return NextResponse.json({ success: false, error: 'Pesanan belum dipilih.' }, { status: 400 });
  }

  const buktiUrl = String(body.buktiUrl || '').trim();
  if (!buktiUrl) {
    return NextResponse.json(
      { success: false, error: 'Bukti video atau foto wajib diunggah.' },
      { status: 400 },
    );
  }

  const buktiWaktu = String(body.buktiWaktu || '').trim();
  if (!buktiWaktu) {
    return NextResponse.json(
      {
        success: false,
        error:
          'Berkas yang kamu pilih tidak punya waktu rekam, jadi tidak bisa dipakai sebagai bukti. ' +
          'Rekam langsung dari kamera, jangan kirim ulang hasil unduhan dari chat.',
      },
      { status: 400 },
    );
  }

  const deskripsi = String(body.deskripsi || '').trim();
  if (deskripsi.length < 10) {
    return NextResponse.json(
      { success: false, error: 'Tuliskan dulu kerusakannya, minimal satu kalimat.' },
      { status: 400 },
    );
  }

  const hasil = await ajukanKlaim({
    mitraId: mitra.mitraId,
    pesananId,
    nama: String(body.nama || '').trim().slice(0, 60) || null,
    ukuran: String(body.ukuran || '').trim().slice(0, 10) || null,
    jumlahBotol: Math.round(Number(body.jumlahBotol) || 0),
    deskripsi: deskripsi.slice(0, 600),
    buktiUrl: buktiUrl.slice(0, 1000),
    buktiTipe: String(body.buktiTipe || 'video') === 'foto' ? 'foto' : 'video',
    buktiWaktu,
  });
  if (!hasil.ok) return NextResponse.json({ success: false, error: hasil.error }, { status: 400 });
  return NextResponse.json({ success: true, id: hasil.klaimId });
}
