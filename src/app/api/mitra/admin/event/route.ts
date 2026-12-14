import { NextResponse } from 'next/server';
import { getAdminUserAman, roleAllowed } from '@/lib/admin-guard';
import { bayarCashbackEvent, getSemuaEvent, ubahEvent } from '@/lib/mitra-event';

/**
 * Pengajuan acara untuk sisi admin.
 * Mengubah status dan melampirkan proposal boleh owner/admin/manager.
 * MEMBAYAR CASHBACK hanya owner — itu menambah saldo mitra.
 */
export const dynamic = 'force-dynamic';

const STATUS = ['baru', 'diproses', 'proposal_terkirim', 'deal', 'batal'];

export async function GET(request: Request) {
  const user = await getAdminUserAman();
  if (!user) return NextResponse.json({ success: false, error: 'Harus login.' }, { status: 401 });
  if (!roleAllowed(user.role, ['owner', 'admin', 'manager'])) {
    return NextResponse.json({ success: false, error: 'Akses ditolak.' }, { status: 403 });
  }
  const status = new URL(request.url).searchParams.get('status') || 'semua';
  return NextResponse.json({ success: true, event: await getSemuaEvent(status), peran: user.role });
}

export async function POST(request: Request) {
  const user = await getAdminUserAman();
  if (!user) return NextResponse.json({ success: false, error: 'Harus login.' }, { status: 401 });
  if (!roleAllowed(user.role, ['owner', 'admin', 'manager'])) {
    return NextResponse.json({ success: false, error: 'Akses ditolak.' }, { status: 403 });
  }

  let body: {
    aksi?: string; id?: string; status?: string;
    proposalUrl?: string; catatanAdmin?: string; nominal?: number;
  };
  try { body = await request.json(); } catch {
    return NextResponse.json({ success: false, error: 'Body JSON tidak valid.' }, { status: 400 });
  }
  const id = String(body.id || '');
  if (!id) return NextResponse.json({ success: false, error: 'Pengajuan tidak disebutkan.' }, { status: 400 });

  if (body.aksi === 'cashback') {
    if (!roleAllowed(user.role, ['owner'])) {
      return NextResponse.json(
        { success: false, error: 'Hanya Owner yang boleh membayar cashback — itu menambah saldo mitra.' },
        { status: 403 },
      );
    }
    const nominal = Math.round(Number(body.nominal) || 0);
    if (nominal <= 0) {
      return NextResponse.json({ success: false, error: 'Nominal cashback harus lebih dari nol.' }, { status: 400 });
    }
    if (nominal > 50_000_000) {
      return NextResponse.json({ success: false, error: 'Nominal terlalu besar untuk diinput di sini.' }, { status: 400 });
    }
    const hasil = await bayarCashbackEvent({ id, nominal, oleh: user.userId });
    if (!hasil.ok) return NextResponse.json({ success: false, error: hasil.error }, { status: 400 });
    return NextResponse.json({ success: true });
  }

  if (body.aksi === 'ubah') {
    const status = String(body.status || '');
    if (status && !STATUS.includes(status)) {
      return NextResponse.json({ success: false, error: 'Status tidak dikenal.' }, { status: 400 });
    }
    const hasil = await ubahEvent({
      id,
      status: status || undefined,
      proposalUrl: typeof body.proposalUrl === 'string' ? body.proposalUrl.trim().slice(0, 1000) : undefined,
      catatanAdmin: typeof body.catatanAdmin === 'string' ? body.catatanAdmin.trim().slice(0, 600) : undefined,
    });
    if (!hasil.ok) return NextResponse.json({ success: false, error: hasil.error }, { status: 400 });
    return NextResponse.json({ success: true });
  }

  return NextResponse.json({ success: false, error: 'Aksi tidak dikenal.' }, { status: 400 });
}
