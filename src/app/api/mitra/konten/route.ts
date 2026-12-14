import { NextResponse } from 'next/server';
import { getCurrentMitra } from '@/lib/mitra-auth';
import { batalTanda, getKonten, tandaiDiposting } from '@/lib/mitra-konten';

/** Materi untuk mitra, dan penandaan sudah diposting. */
export const dynamic = 'force-dynamic';

export async function GET() {
  const mitra = await getCurrentMitra();
  if (!mitra) return NextResponse.json({ success: false, error: 'Harus login sebagai mitra.' }, { status: 401 });
  return NextResponse.json({ success: true, konten: await getKonten(mitra.mitraId) });
}

export async function POST(request: Request) {
  const mitra = await getCurrentMitra();
  if (!mitra) return NextResponse.json({ success: false, error: 'Harus login sebagai mitra.' }, { status: 401 });

  let body: { kontenId?: string; aksi?: string };
  try { body = await request.json(); } catch {
    return NextResponse.json({ success: false, error: 'Body JSON tidak valid.' }, { status: 400 });
  }
  const kontenId = String(body.kontenId || '');
  if (!kontenId) return NextResponse.json({ success: false, error: 'Materi tidak disebutkan.' }, { status: 400 });

  if (body.aksi === 'batal') {
    const hasil = await batalTanda(mitra.mitraId, kontenId);
    if (!hasil.ok) return NextResponse.json({ success: false, error: 'Gagal membatalkan tanda.' }, { status: 400 });
    return NextResponse.json({ success: true });
  }

  const hasil = await tandaiDiposting(mitra.mitraId, kontenId);
  if (!hasil.ok) return NextResponse.json({ success: false, error: hasil.error }, { status: 400 });
  return NextResponse.json({ success: true });
}
