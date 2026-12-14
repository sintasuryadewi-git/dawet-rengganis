import { NextResponse } from 'next/server';
import { getAdminUserAman, roleAllowed } from '@/lib/admin-guard';
import { getKontenAdmin, hapusKonten, simpanKonten } from '@/lib/mitra-konten';

/**
 * Pengelolaan materi untuk sisi admin.
 * Materi dilihat dan disunting oleh owner/admin/manager — tidak ada uang
 * yang berpindah di sini, jadi tidak perlu dikunci owner.
 */
export const dynamic = 'force-dynamic';

const KATEGORI = ['sosmed', 'katalog', 'flyer'];
const JENIS = ['promo', 'edukasi', 'testimoni', 'resep', 'dapur', 'penawaran'];
const FORMAT = ['foto', 'video', 'carousel', 'story', 'teks', 'pdf'];
const TANGGAL = /^\d{4}-\d{2}-\d{2}$/;

export async function GET() {
  const user = await getAdminUserAman();
  if (!user) return NextResponse.json({ success: false, error: 'Harus login.' }, { status: 401 });
  if (!roleAllowed(user.role, ['owner', 'admin', 'manager'])) {
    return NextResponse.json({ success: false, error: 'Akses ditolak.' }, { status: 403 });
  }
  return NextResponse.json({ success: true, konten: await getKontenAdmin(), peran: user.role });
}

export async function POST(request: Request) {
  const user = await getAdminUserAman();
  if (!user) return NextResponse.json({ success: false, error: 'Harus login.' }, { status: 401 });
  if (!roleAllowed(user.role, ['owner', 'admin', 'manager'])) {
    return NextResponse.json({ success: false, error: 'Akses ditolak.' }, { status: 403 });
  }

  let body: Record<string, unknown>;
  try { body = await request.json(); } catch {
    return NextResponse.json({ success: false, error: 'Body JSON tidak valid.' }, { status: 400 });
  }

  if (body.aksi === 'hapus') {
    const id = String(body.id || '');
    if (!id) return NextResponse.json({ success: false, error: 'Materi tidak disebutkan.' }, { status: 400 });
    const hasil = await hapusKonten(id);
    if (!hasil.ok) return NextResponse.json({ success: false, error: hasil.error }, { status: 400 });
    return NextResponse.json({ success: true, dinonaktifkan: hasil.dinonaktifkan });
  }

  const judul = String(body.judul || '').trim();
  if (judul.length < 3) {
    return NextResponse.json({ success: false, error: 'Judul materi belum diisi.' }, { status: 400 });
  }

  const tanggal = String(body.tanggalTayang || '');
  const hasil = await simpanKonten(String(body.id || '') || null, {
    kategori: KATEGORI.includes(String(body.kategori)) ? String(body.kategori) : 'sosmed',
    jenis: JENIS.includes(String(body.jenis)) ? String(body.jenis) : 'promo',
    format: FORMAT.includes(String(body.format)) ? String(body.format) : 'foto',
    judul: judul.slice(0, 120),
    deskripsi: String(body.deskripsi || '').trim().slice(0, 600),
    caption: String(body.caption || '').trim().slice(0, 3000),
    hashtag: String(body.hashtag || '').trim().slice(0, 600),
    berkasUrl: String(body.berkasUrl || '').trim().slice(0, 1000),
    thumbUrl: String(body.thumbUrl || '').trim().slice(0, 1000),
    tanggalTayang: TANGGAL.test(tanggal) ? tanggal : null,
    urutan: Math.round(Number(body.urutan) || 0),
    aktif: body.aktif !== false,
  });
  if (!hasil.ok) return NextResponse.json({ success: false, error: hasil.error }, { status: 400 });
  return NextResponse.json({ success: true });
}
