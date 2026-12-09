import { NextResponse } from 'next/server';
import { getSupabaseAdmin, isAdminConfigured } from '@/lib/supabaseAdmin';

/**
 * Pendaftaran mitra dropshipper (publik).
 *  POST { nama, no_hp, kota?, pengalaman?, website? (honeypot) }
 * Menyimpan lead ke mitra_dropship via service role. Form publik: ada
 * honeypot + validasi ringan untuk menahan spam bot.
 */
export const dynamic = 'force-dynamic';

const onlyDigits = (s: string) => s.replace(/[^\d]/g, '');

export async function POST(request: Request) {
  if (!isAdminConfigured()) {
    return NextResponse.json({ success: false, error: 'Server belum siap. Coba lagi nanti.' }, { status: 500 });
  }

  let body: Record<string, unknown>;
  try { body = await request.json(); } catch {
    return NextResponse.json({ success: false, error: 'Data tidak valid.' }, { status: 400 });
  }

  // Honeypot: field tersembunyi yang hanya diisi bot.
  if (typeof body.website === 'string' && body.website.trim() !== '') {
    return NextResponse.json({ success: true }); // diam-diam diabaikan
  }

  const nama = typeof body.nama === 'string' ? body.nama.trim() : '';
  const noHpRaw = typeof body.no_hp === 'string' ? body.no_hp.trim() : '';
  const kota = typeof body.kota === 'string' ? body.kota.trim() : null;
  const pengalaman = typeof body.pengalaman === 'string' ? body.pengalaman.trim() : null;
  const noHp = onlyDigits(noHpRaw);

  if (nama.length < 2) {
    return NextResponse.json({ success: false, error: 'Nama wajib diisi.' }, { status: 400 });
  }
  if (noHp.length < 9 || noHp.length > 15) {
    return NextResponse.json({ success: false, error: 'Nomor WhatsApp tidak valid.' }, { status: 400 });
  }

  const supabaseAdmin = getSupabaseAdmin();
  const { error } = await supabaseAdmin.from('mitra_dropship').insert({
    nama,
    no_hp: noHp,
    kota: kota || null,
    pengalaman: pengalaman || null,
    sumber: 'landing-kemitraan',
  });
  if (error) {
    return NextResponse.json({ success: false, error: 'Gagal menyimpan pendaftaran.' }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
