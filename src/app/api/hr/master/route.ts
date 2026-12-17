import { NextResponse } from 'next/server';
import { isAdminConfigured } from '@/lib/supabaseAdmin';
import { roleAllowed } from '@/lib/hr-auth';
import { getAdminUserAman } from '@/lib/admin-guard';
import {
  getCabang, getParameter, getSop, nonaktifkanSop,
  simpanCabang, simpanParameter, simpanSop,
} from '@/lib/hr-master';

/**
 * Master data HR: parameter payroll, item SOP, cabang.
 *
 * Semuanya mengubah cara gaji dihitung atau di mana orang boleh absen, jadi
 * hanya owner/admin. GET pun dibatasi: angka-angka ini bukan untuk dilihat
 * seluruh karyawan.
 */
export const dynamic = 'force-dynamic';

const IZIN = ['owner', 'admin'] as const;

async function gerbang() {
  if (!isAdminConfigured()) {
    return NextResponse.json({ success: false, error: 'Server belum dikonfigurasi.' }, { status: 500 });
  }
  const user = await getAdminUserAman();
  if (!user) return NextResponse.json({ success: false, error: 'Harus login.' }, { status: 401 });
  if (!roleAllowed(user.role, [...IZIN])) {
    return NextResponse.json(
      { success: false, error: 'Hanya owner/admin yang boleh mengubah pengaturan HR.' },
      { status: 403 }
    );
  }
  return null;
}

export async function GET() {
  const tolak = await gerbang();
  if (tolak) return tolak;
  const [parameter, sop, cabang] = await Promise.all([getParameter(), getSop(), getCabang()]);
  return NextResponse.json({ success: true, parameter, sop, cabang });
}

export async function POST(request: Request) {
  const tolak = await gerbang();
  if (tolak) return tolak;

  let body: { bagian?: string; data?: Record<string, unknown> };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, error: 'Body JSON tidak valid.' }, { status: 400 });
  }
  const data = body.data || {};

  let hasil: { ok: boolean; error?: string };
  switch (body.bagian) {
    case 'parameter':
      hasil = await simpanParameter(data);
      break;
    case 'sop':
      hasil = await simpanSop(data as unknown as { id?: string; teks: string; urutan?: number; aktif?: boolean });
      break;
    case 'sop-nonaktif':
      hasil = await nonaktifkanSop(String(data.id || ''));
      break;
    case 'cabang':
      hasil = await simpanCabang(data as unknown as { id?: string; nama: string });
      break;
    default:
      return NextResponse.json({ success: false, error: 'Bagian tidak dikenal.' }, { status: 400 });
  }
  if (!hasil.ok) return NextResponse.json({ success: false, error: hasil.error }, { status: 400 });
  return NextResponse.json({ success: true });
}
