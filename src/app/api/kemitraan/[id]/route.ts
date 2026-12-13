import { NextResponse } from 'next/server';
import { getSupabaseAdmin, isAdminConfigured } from '@/lib/supabaseAdmin';
import { sendTelegramNotification } from '@/lib/telegram';

/**
 * Satu pendaftar mitra (dipakai halaman checkout aktivasi).
 *  GET   -> { nama, no_hp, status } untuk id tsb (id UUID = token akses)
 *  PATCH { withProof?: boolean } -> tandai sudah bayar (status 'diproses')
 *
 * Tidak memakai login: UUID yang hanya diketahui pendaftar berfungsi sebagai
 * token. Data yang dikembalikan sengaja minimal.
 */
export const dynamic = 'force-dynamic';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function toWa(noHp: string): string {
  if (noHp.startsWith('62')) return noHp;
  if (noHp.startsWith('0')) return '62' + noHp.slice(1);
  if (noHp.startsWith('8')) return '62' + noHp;
  return noHp;
}

export async function GET(_request: Request, { params }: { params: { id: string } }) {
  if (!isAdminConfigured()) {
    return NextResponse.json({ success: false, error: 'Server belum siap.' }, { status: 500 });
  }
  if (!UUID_RE.test(params.id)) {
    return NextResponse.json({ success: false, error: 'Data tidak ditemukan.' }, { status: 404 });
  }

  const supabaseAdmin = getSupabaseAdmin();
  const { data, error } = await supabaseAdmin
    .from('mitra_dropship')
    .select('nama, no_hp, status')
    .eq('id', params.id)
    .single();
  if (error || !data) {
    return NextResponse.json({ success: false, error: 'Data tidak ditemukan.' }, { status: 404 });
  }

  return NextResponse.json({ success: true, nama: data.nama, no_hp: data.no_hp, status: data.status });
}

export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  if (!isAdminConfigured()) {
    return NextResponse.json({ success: false, error: 'Server belum siap.' }, { status: 500 });
  }
  if (!UUID_RE.test(params.id)) {
    return NextResponse.json({ success: false, error: 'Data tidak ditemukan.' }, { status: 404 });
  }

  let body: { withProof?: boolean } = {};
  try { body = await request.json(); } catch { /* body opsional */ }

  const supabaseAdmin = getSupabaseAdmin();
  const { data, error } = await supabaseAdmin
    .from('mitra_dropship')
    .update({ status: 'diproses' })
    .eq('id', params.id)
    .select('nama, no_hp, kota')
    .single();
  if (error || !data) {
    return NextResponse.json({ success: false, error: 'Gagal memperbarui status.' }, { status: 500 });
  }

  // Bila pendaftar tidak mengunggah bukti, kirim notifikasi teks agar admin tetap tahu.
  if (!body.withProof) {
    try {
      const wa = toWa(String(data.no_hp));
      const pesan =
        '💳 <b>Mitra menyatakan sudah bayar aktivasi</b>\n\n' +
        `👤 <b>Nama:</b> ${esc(String(data.nama))}\n` +
        `📱 <b>WhatsApp:</b> ${esc(String(data.no_hp))}\n` +
        `📍 <b>Kota:</b> ${data.kota ? esc(String(data.kota)) : '-'}\n` +
        '💰 <b>Nominal:</b> Rp80.000 (aktivasi, jadi saldo belanja)\n' +
        '📎 <b>Bukti:</b> tidak diunggah — mohon cek mutasi manual\n\n' +
        `➡️ <a href="https://wa.me/${wa}">Follow up via WhatsApp</a>`;
      await sendTelegramNotification(pesan);
    } catch { /* abaikan */ }
  }

  return NextResponse.json({ success: true });
}
