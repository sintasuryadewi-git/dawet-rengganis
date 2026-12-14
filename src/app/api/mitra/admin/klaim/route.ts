import { NextResponse } from 'next/server';
import { getAdminUserAman, roleAllowed } from '@/lib/admin-guard';
import { beriCashback, getSemuaKlaim, putuskanKlaim } from '@/lib/mitra-klaim';

/**
 * Klaim rusak dan cashback untuk sisi admin.
 *
 * Melihat antrean boleh owner/admin/manager. Memutuskan klaim dan memberi
 * cashback hanya owner: keduanya mengubah saldo mitra, jadi keduanya
 * keputusan uang, bukan pekerjaan operasional.
 */
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const user = await getAdminUserAman();
  if (!user) return NextResponse.json({ success: false, error: 'Harus login.' }, { status: 401 });
  if (!roleAllowed(user.role, ['owner', 'admin', 'manager'])) {
    return NextResponse.json({ success: false, error: 'Akses ditolak.' }, { status: 403 });
  }
  const status = new URL(request.url).searchParams.get('status') || 'semua';
  return NextResponse.json({ success: true, klaim: await getSemuaKlaim(status), peran: user.role });
}

export async function POST(request: Request) {
  const user = await getAdminUserAman();
  if (!user) return NextResponse.json({ success: false, error: 'Harus login.' }, { status: 401 });

  let body: {
    aksi?: string; id?: string; setuju?: boolean; nominal?: number; alasan?: string;
    mitraId?: string; keterangan?: string;
  };
  try { body = await request.json(); } catch {
    return NextResponse.json({ success: false, error: 'Body JSON tidak valid.' }, { status: 400 });
  }

  if (!roleAllowed(user.role, ['owner'])) {
    return NextResponse.json(
      { success: false, error: 'Hanya Owner yang boleh memutuskan klaim dan memberi cashback.' },
      { status: 403 },
    );
  }

  if (body.aksi === 'putuskan') {
    const id = String(body.id || '');
    if (!id) return NextResponse.json({ success: false, error: 'Klaim tidak disebutkan.' }, { status: 400 });
    const setuju = body.setuju === true;
    const alasan = String(body.alasan || '').trim().slice(0, 400);
    if (!setuju && !alasan) {
      return NextResponse.json({ success: false, error: 'Alasan penolakan belum diisi.' }, { status: 400 });
    }
    const hasil = await putuskanKlaim({
      klaimId: id, setuju, nominal: Number(body.nominal) || 0, alasan, oleh: user.userId,
    });
    if (!hasil.ok) return NextResponse.json({ success: false, error: hasil.error }, { status: 400 });
    return NextResponse.json({ success: true, stokDisesuaikan: hasil.stokDisesuaikan });
  }

  if (body.aksi === 'cashback') {
    const mitraId = String(body.mitraId || '');
    if (!mitraId) return NextResponse.json({ success: false, error: 'Mitra belum dipilih.' }, { status: 400 });
    const nominal = Math.round(Number(body.nominal) || 0);
    if (nominal <= 0) {
      return NextResponse.json({ success: false, error: 'Nominal cashback harus lebih dari nol.' }, { status: 400 });
    }
    if (nominal > 50_000_000) {
      return NextResponse.json({ success: false, error: 'Nominal terlalu besar untuk diinput di sini.' }, { status: 400 });
    }
    const hasil = await beriCashback({
      mitraId, nominal,
      keterangan: String(body.keterangan || 'Cashback pesanan event').trim().slice(0, 200),
      oleh: user.userId,
    });
    if (!hasil.ok) return NextResponse.json({ success: false, error: hasil.error }, { status: 400 });
    return NextResponse.json({ success: true });
  }

  return NextResponse.json({ success: false, error: 'Aksi tidak dikenal.' }, { status: 400 });
}
