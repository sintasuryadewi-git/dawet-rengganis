import { NextResponse } from 'next/server';
import { isAdminConfigured } from '@/lib/supabaseAdmin';
import { roleAllowed } from '@/lib/hr-auth';
import { getAdminUserAman } from '@/lib/admin-guard';
import {
  ajukanIzin, getPengajuan, getSisaCuti, hitungHariKerja,
  type JenisIzin, type StatusIzin,
} from '@/lib/izin';

/**
 * Pengajuan izin / cuti / sakit.
 *
 * GET  — staff melihat miliknya sendiri; owner/admin/manager melihat semua.
 * POST — mengajukan. employeeId untuk staff SELALU dari sesi, tidak pernah
 *        dari badan permintaan, supaya tidak bisa mengajukan atas nama orang
 *        lain dengan menebak UUID.
 */
export const dynamic = 'force-dynamic';

const PENGELOLA = ['owner', 'admin', 'manager'] as const;

export async function GET(request: Request) {
  if (!isAdminConfigured()) {
    return NextResponse.json({ success: false, error: 'Server belum dikonfigurasi.' }, { status: 500 });
  }
  const user = await getAdminUserAman();
  if (!user) return NextResponse.json({ success: false, error: 'Harus login.' }, { status: 401 });

  const url = new URL(request.url);
  const status = (url.searchParams.get('status') || '') as StatusIzin | '';
  const pengelola = roleAllowed(user.role, [...PENGELOLA]);

  // Staff terkunci pada dirinya sendiri, apa pun isi parameternya.
  const employeeId = pengelola
    ? (url.searchParams.get('employeeId') || undefined)
    : (user.employeeId || undefined);

  if (!pengelola && !user.employeeId) {
    return NextResponse.json(
      { success: false, error: 'Akun ini belum ditautkan ke data karyawan.' },
      { status: 403 }
    );
  }

  try {
    const daftar = await getPengajuan({
      employeeId,
      status: status || undefined,
    });
    const kuota = user.employeeId ? await getSisaCuti(user.employeeId) : null;
    return NextResponse.json({ success: true, daftar, kuota, pengelola });
  } catch (e) {
    return NextResponse.json(
      { success: false, error: (e as Error).message },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  if (!isAdminConfigured()) {
    return NextResponse.json({ success: false, error: 'Server belum dikonfigurasi.' }, { status: 500 });
  }
  const user = await getAdminUserAman();
  if (!user) return NextResponse.json({ success: false, error: 'Harus login.' }, { status: 401 });

  let body: {
    jenis?: JenisIzin; tglMulai?: string; tglSelesai?: string;
    alasan?: string; suratPath?: string; employeeId?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, error: 'Body JSON tidak valid.' }, { status: 400 });
  }

  // Pengelola boleh mengajukan atas nama karyawan lain (mis. mencatatkan
  // sakit yang dilapor lewat WhatsApp). Staff tidak pernah bisa.
  const employeeId = roleAllowed(user.role, [...PENGELOLA]) && body.employeeId
    ? body.employeeId
    : user.employeeId;
  if (!employeeId) {
    return NextResponse.json(
      { success: false, error: 'Akun ini belum ditautkan ke data karyawan.' },
      { status: 403 }
    );
  }

  const hasil = await ajukanIzin({
    employeeId,
    jenis: body.jenis as JenisIzin,
    tglMulai: body.tglMulai || '',
    tglSelesai: body.tglSelesai || body.tglMulai || '',
    alasan: body.alasan,
    suratPath: body.suratPath,
  });
  if (!hasil.ok) {
    return NextResponse.json({ success: false, error: hasil.error }, { status: 400 });
  }
  return NextResponse.json({ success: true, id: hasil.id, hariKerja: hasil.hariKerja });
}

/** Berapa hari kerja yang terkena rentang tanggal — untuk ditampilkan sebelum kirim. */
export async function PUT(request: Request) {
  const user = await getAdminUserAman();
  if (!user) return NextResponse.json({ success: false, error: 'Harus login.' }, { status: 401 });
  let body: { tglMulai?: string; tglSelesai?: string; employeeId?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, error: 'Body JSON tidak valid.' }, { status: 400 });
  }
  const employeeId = roleAllowed(user.role, [...PENGELOLA]) && body.employeeId
    ? body.employeeId
    : user.employeeId;
  if (!employeeId || !body.tglMulai) {
    return NextResponse.json({ success: false, error: 'Data belum lengkap.' }, { status: 400 });
  }
  const hariKerja = await hitungHariKerja(
    employeeId, body.tglMulai, body.tglSelesai || body.tglMulai
  );
  return NextResponse.json({ success: true, hariKerja });
}
