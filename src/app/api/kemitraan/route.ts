import { NextResponse } from 'next/server';
import { getSupabaseAdmin, isAdminConfigured } from '@/lib/supabaseAdmin';
import { sendTelegramNotification } from '@/lib/telegram';

/**
 * Pendaftaran mitra dropshipper (publik).
 *  POST { nama, no_hp, kota?, pengalaman?, website? (honeypot) }
 * Menyimpan lead ke mitra_dropship via service role, lalu kirim notifikasi
 * ke Telegram admin untuk follow-up. Form publik: ada honeypot + validasi
 * ringan untuk menahan spam bot.
 */
export const dynamic = 'force-dynamic';

const onlyDigits = (s: string) => s.replace(/[^\d]/g, '');

/** Escape untuk Telegram parse_mode HTML. */
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Normalkan nomor ke format wa.me (62...). */
function toWa(noHp: string): string {
  if (noHp.startsWith('62')) return noHp;
  if (noHp.startsWith('0')) return '62' + noHp.slice(1);
  if (noHp.startsWith('8')) return '62' + noHp;
  return noHp;
}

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
  const model = body.model === 'stockist' ? 'stockist' : body.model === 'dropshipper' ? 'dropshipper' : null;
  const noHp = onlyDigits(noHpRaw);

  if (nama.length < 2) {
    return NextResponse.json({ success: false, error: 'Nama wajib diisi.' }, { status: 400 });
  }
  if (noHp.length < 9 || noHp.length > 15) {
    return NextResponse.json({ success: false, error: 'Nomor WhatsApp tidak valid.' }, { status: 400 });
  }

  const supabaseAdmin = getSupabaseAdmin();
  const { data: inserted, error } = await supabaseAdmin
    .from('mitra_dropship')
    .insert({
      nama,
      no_hp: noHp,
      kota: kota || null,
      pengalaman: pengalaman || null,
      model,
      sumber: 'landing-kemitraan',
    })
    .select('id')
    .single();
  if (error || !inserted) {
    return NextResponse.json({ success: false, error: 'Gagal menyimpan pendaftaran.' }, { status: 500 });
  }

  // Notifikasi ke Telegram admin untuk follow-up (tidak menggagalkan pendaftaran bila gagal).
  try {
    const wa = toWa(noHp);
    const waktu = new Date(Date.now() + 7 * 3600 * 1000).toISOString().replace('T', ' ').slice(0, 16) + ' WIB';
    const pesan =
      '🤝 <b>Pendaftar Mitra Dropshipper Baru</b>\n\n' +
      `👤 <b>Nama:</b> ${esc(nama)}\n` +
      `📱 <b>WhatsApp:</b> ${esc(noHp)}\n` +
      `📍 <b>Kota:</b> ${kota ? esc(kota) : '-'}\n` +
      `🤝 <b>Model:</b> ${model ? esc(model) : '-'}\n` +
      `📝 <b>Pengalaman:</b> ${pengalaman ? esc(pengalaman) : '-'}\n` +
      `🕒 ${waktu}\n\n` +
      `Status: <b>baru mendaftar</b> — menunggu aktivasi (Rp80.000).\n\n` +
      `➡️ <a href="https://wa.me/${wa}">Follow up via WhatsApp</a>`;
    await sendTelegramNotification(pesan);
  } catch {
    // abaikan: lead sudah tersimpan
  }

  return NextResponse.json({ success: true, id: inserted.id });
}
