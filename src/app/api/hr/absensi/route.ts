import { NextResponse } from 'next/server';
import { isAdminConfigured } from '@/lib/supabaseAdmin';
import { roleAllowed } from '@/lib/hr-auth';
import { getAdminUserAman } from '@/lib/admin-guard';
import { getAbsensiBulan, koreksiAbsensi, putuskanLembur, STATUS_ABSEN } from '@/lib/absensi';
import type { StatusAbsen } from '@/lib/hr';

/**
 * Absensi satu bulan + koreksinya.
 *
 * GET  — pengelola melihat siapa pun; staff hanya dirinya sendiri.
 * POST — koreksi. Mengubah hari yang dibayar atau tidak berarti mengubah
 *        gaji, jadi hanya owner/admin.
 */
export const dynamic = 'force-dynamic';

function periodeSah(p: string): boolean {
  return /^\d{4}-\d{2}$/.test(p);
}

export async function GET(request: Request) {
  if (!isAdminConfigured()) {
    return NextResponse.json({ success: false, error: 'Server belum dikonfigurasi.' }, { status: 500 });
  }
  const user = await getAdminUserAman();
  if (!user) return NextResponse.json({ success: false, error: 'Harus login.' }, { status: 401 });

  const url = new URL(request.url);
  const pengelola = roleAllowed(user.role, ['owner', 'admin', 'manager']);
  const employeeId = pengelola
    ? (url.searchParams.get('employeeId') || user.employeeId || '')
    : (user.employeeId || '');
  if (!employeeId) {
    return NextResponse.json({ success: false, error: 'Karyawan belum dipilih.' }, { status: 400 });
  }

  const periode = url.searchParams.get('periode') || '';
  if (!periodeSah(periode)) {
    return NextResponse.json({ success: false, error: 'Periode harus YYYY-MM.' }, { status: 400 });
  }

  const baris = await getAbsensiBulan(employeeId, periode);
  return NextResponse.json({ success: true, baris, statusTersedia: STATUS_ABSEN });
}

export async function POST(request: Request) {
  if (!isAdminConfigured()) {
    return NextResponse.json({ success: false, error: 'Server belum dikonfigurasi.' }, { status: 500 });
  }
  const user = await getAdminUserAman();
  if (!user) return NextResponse.json({ success: false, error: 'Harus login.' }, { status: 401 });
  if (!roleAllowed(user.role, ['owner', 'admin'])) {
    return NextResponse.json(
      { success: false, error: 'Hanya owner/admin yang boleh mengoreksi absensi.' },
      { status: 403 }
    );
  }

  let body: {
    aksi?: string; setuju?: boolean;
    employeeId?: string; tanggal?: string; status?: StatusAbsen;
    dibayar?: boolean; jamIn?: string; jamOut?: string;
    menitTelat?: number; jamLembur?: number; catatan?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, error: 'Body JSON tidak valid.' }, { status: 400 });
  }
  // Menyetujui lembur tidak mengubah status harinya, jadi tidak lewat
  // koreksiAbsensi yang mewajibkan alasan.
  if (body.aksi === 'lembur') {
    if (!body.employeeId || !body.tanggal) {
      return NextResponse.json(
        { success: false, error: 'employeeId dan tanggal wajib.' }, { status: 400 }
      );
    }
    const h = await putuskanLembur(
      body.employeeId, body.tanggal, Boolean(body.setuju), user.email || user.userId
    );
    if (!h.ok) return NextResponse.json({ success: false, error: h.error }, { status: 400 });
    return NextResponse.json({ success: true });
  }

  if (!body.employeeId || !body.tanggal || !body.status) {
    return NextResponse.json(
      { success: false, error: 'employeeId, tanggal, dan status wajib.' },
      { status: 400 }
    );
  }

  const hasil = await koreksiAbsensi({
    employeeId: body.employeeId,
    tanggal: body.tanggal,
    status: body.status,
    dibayar: body.dibayar,
    jamIn: body.jamIn,
    jamOut: body.jamOut,
    menitTelat: body.menitTelat,
    jamLembur: body.jamLembur,
    catatan: body.catatan,
    oleh: user.email || user.userId,
  });
  if (!hasil.ok) {
    return NextResponse.json({ success: false, error: hasil.error }, { status: 400 });
  }
  return NextResponse.json({ success: true });
}
