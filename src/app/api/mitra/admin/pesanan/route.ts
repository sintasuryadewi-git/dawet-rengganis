import { NextResponse } from 'next/server';
import { getAdminUserAman, roleAllowed } from '@/lib/admin-guard';
import { batalkanPesanan, getSemuaPesanan, konfirmasiPesanan, tandaiDikirim } from '@/lib/mitra-order';

/**
 * Pengelolaan pesanan mitra oleh admin.
 *  konfirmasi / kirim -> owner, admin, manager (pekerjaan operasional)
 *  batal              -> owner saja (mengembalikan uang ke saldo mitra)
 */
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const user = await getAdminUserAman();
  if (!user) return NextResponse.json({ success: false, error: 'Harus login.' }, { status: 401 });
  if (!roleAllowed(user.role, ['owner', 'admin', 'manager'])) {
    return NextResponse.json({ success: false, error: 'Akses ditolak.' }, { status: 403 });
  }
  const status = new URL(request.url).searchParams.get('status') || 'semua';
  return NextResponse.json({ success: true, pesanan: await getSemuaPesanan(status), peran: user.role });
}

export async function POST(request: Request) {
  const user = await getAdminUserAman();
  if (!user) return NextResponse.json({ success: false, error: 'Harus login.' }, { status: 401 });
  if (!roleAllowed(user.role, ['owner', 'admin', 'manager'])) {
    return NextResponse.json({ success: false, error: 'Akses ditolak.' }, { status: 403 });
  }

  let body: { id?: string; aksi?: string; kurir?: string; tglKirim?: string; alasan?: string };
  try { body = await request.json(); } catch {
    return NextResponse.json({ success: false, error: 'Body JSON tidak valid.' }, { status: 400 });
  }
  const id = String(body.id || '');
  if (!id) return NextResponse.json({ success: false, error: 'Pesanan tidak disebutkan.' }, { status: 400 });

  if (body.aksi === 'konfirmasi') {
    const ok = await konfirmasiPesanan(id);
    if (!ok) return NextResponse.json({ success: false, error: 'Pesanan sudah dikonfirmasi sebelumnya.' }, { status: 400 });
    return NextResponse.json({ success: true });
  }

  if (body.aksi === 'kirim') {
    const kurir = String(body.kurir || '').trim().slice(0, 80);
    if (!kurir) return NextResponse.json({ success: false, error: 'Kurir atau nama pengantar belum diisi.' }, { status: 400 });
    const tgl = /^\d{4}-\d{2}-\d{2}$/.test(String(body.tglKirim || '')) ? String(body.tglKirim) : null;
    const ok = await tandaiDikirim(id, kurir, tgl);
    if (!ok) return NextResponse.json({ success: false, error: 'Pesanan belum berstatus diproses.' }, { status: 400 });
    return NextResponse.json({ success: true });
  }

  if (body.aksi === 'batal') {
    if (!roleAllowed(user.role, ['owner'])) {
      return NextResponse.json(
        { success: false, error: 'Hanya Owner yang boleh membatalkan pesanan, karena saldo mitra harus dikembalikan.' },
        { status: 403 },
      );
    }
    const alasan = String(body.alasan || '').trim().slice(0, 300);
    if (!alasan) return NextResponse.json({ success: false, error: 'Alasan pembatalan belum diisi.' }, { status: 400 });
    const hasil = await batalkanPesanan(id, alasan);
    if (!hasil.ok) return NextResponse.json({ success: false, error: hasil.pesan }, { status: 400 });
    return NextResponse.json({ success: true, ...hasil });
  }

  return NextResponse.json({ success: false, error: 'Aksi tidak dikenal.' }, { status: 400 });
}
