import { NextResponse } from 'next/server';
import { isAdminConfigured } from '@/lib/supabaseAdmin';
import { roleAllowed } from '@/lib/hr-auth';
import { getAdminUserAman } from '@/lib/admin-guard';
import { bukaPeriode, getStatusPeriode, kunciPeriode } from '@/lib/payroll-kunci';

/**
 * Kunci / buka periode payroll — HANYA OWNER.
 *
 * Mengunci periode berarti menetapkan angka yang akan dibayarkan.
 * Membukanya kembali berarti mengizinkan angka itu berubah setelah dibayar.
 * Keduanya keputusan uang, jadi mengikuti leveling akses yang sama dengan
 * konfirmasi top-up dan keputusan izin.
 */
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  if (!isAdminConfigured()) {
    return NextResponse.json({ success: false, error: 'Server belum dikonfigurasi.' }, { status: 500 });
  }
  const user = await getAdminUserAman();
  if (!user) return NextResponse.json({ success: false, error: 'Harus login.' }, { status: 401 });
  if (!roleAllowed(user.role, ['owner', 'admin', 'manager'])) {
    return NextResponse.json({ success: false, error: 'Tidak berhak.' }, { status: 403 });
  }
  const periode = new URL(request.url).searchParams.get('periode') || '';
  if (!/^\d{4}-\d{2}$/.test(periode)) {
    return NextResponse.json({ success: false, error: 'Periode harus YYYY-MM.' }, { status: 400 });
  }
  return NextResponse.json({ success: true, status: await getStatusPeriode(periode) });
}

export async function POST(request: Request) {
  if (!isAdminConfigured()) {
    return NextResponse.json({ success: false, error: 'Server belum dikonfigurasi.' }, { status: 500 });
  }
  const user = await getAdminUserAman();
  if (!user) return NextResponse.json({ success: false, error: 'Harus login.' }, { status: 401 });
  if (!roleAllowed(user.role, ['owner'])) {
    return NextResponse.json(
      { success: false, error: 'Hanya owner yang boleh mengunci atau membuka periode payroll.' },
      { status: 403 }
    );
  }

  let body: { periode?: string; aksi?: string; alasan?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, error: 'Body JSON tidak valid.' }, { status: 400 });
  }
  const periode = body.periode || '';
  if (!/^\d{4}-\d{2}$/.test(periode)) {
    return NextResponse.json({ success: false, error: 'Periode harus YYYY-MM.' }, { status: 400 });
  }
  const oleh = user.email || user.userId;

  const hasil = body.aksi === 'buka'
    ? await bukaPeriode(periode, oleh, body.alasan || '')
    : await kunciPeriode(periode, oleh);

  if (!hasil.ok) return NextResponse.json({ success: false, error: hasil.error }, { status: 400 });
  return NextResponse.json({ success: true, ...hasil });
}
