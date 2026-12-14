import { NextResponse } from 'next/server';
import { getAdminUserAman, roleAllowed } from '@/lib/admin-guard';
import { getSemuaTopup, tolakTopup, verifikasiTopup } from '@/lib/mitra-topup';

/**
 * Antrean top-up untuk sisi admin.
 *
 * Membaca antrean boleh owner/admin/manager, tetapi MENAMBAH SALDO hanya
 * boleh owner — itu keputusan uang masuk, bukan pekerjaan operasional.
 */
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const user = await getAdminUserAman();
  if (!user) return NextResponse.json({ success: false, error: 'Harus login.' }, { status: 401 });
  if (!roleAllowed(user.role, ['owner', 'admin', 'manager'])) {
    return NextResponse.json({ success: false, error: 'Akses ditolak.' }, { status: 403 });
  }
  const status = new URL(request.url).searchParams.get('status') || 'menunggu';
  return NextResponse.json({ success: true, topup: await getSemuaTopup(status), peran: user.role });
}

export async function POST(request: Request) {
  const user = await getAdminUserAman();
  if (!user) return NextResponse.json({ success: false, error: 'Harus login.' }, { status: 401 });

  let body: { id?: string; aksi?: string; alasan?: string };
  try { body = await request.json(); } catch {
    return NextResponse.json({ success: false, error: 'Body JSON tidak valid.' }, { status: 400 });
  }
  const id = String(body.id || '');
  if (!id) return NextResponse.json({ success: false, error: 'Pengajuan tidak disebutkan.' }, { status: 400 });

  // Menambah dan menolak saldo sama-sama keputusan uang: owner saja.
  if (!roleAllowed(user.role, ['owner'])) {
    return NextResponse.json(
      { success: false, error: 'Hanya Owner yang boleh memutuskan top-up. Ajukan ke Owner lebih dulu.' },
      { status: 403 },
    );
  }

  if (body.aksi === 'verifikasi') {
    const hasil = await verifikasiTopup(id, user.userId);
    if (!hasil.ok) return NextResponse.json({ success: false, error: hasil.pesan }, { status: 400 });
    return NextResponse.json({ success: true, ...hasil });
  }

  if (body.aksi === 'tolak') {
    const alasan = String(body.alasan || '').trim().slice(0, 300);
    if (!alasan) return NextResponse.json({ success: false, error: 'Alasan penolakan belum diisi.' }, { status: 400 });
    const ok = await tolakTopup(id, user.userId, alasan);
    if (!ok) return NextResponse.json({ success: false, error: 'Pengajuan sudah diproses sebelumnya.' }, { status: 400 });
    return NextResponse.json({ success: true });
  }

  return NextResponse.json({ success: false, error: 'Aksi tidak dikenal.' }, { status: 400 });
}
