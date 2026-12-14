import { NextResponse } from 'next/server';
import { isAdminConfigured } from '@/lib/supabaseAdmin';
import { roleAllowed } from '@/lib/hr-auth';
import { getAdminUserAman } from '@/lib/admin-guard';
import { putuskanIzin } from '@/lib/izin';

/**
 * Keputusan atas pengajuan izin — HANYA OWNER.
 *
 * Mengikuti pola leveling akses yang sudah dipakai di kemitraan: yang
 * menyangkut uang diputus owner sendiri. Izin menyangkut uang — sehari izin
 * memotong upah harian dan menghanguskan bonus disiplin.
 */
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  if (!isAdminConfigured()) {
    return NextResponse.json({ success: false, error: 'Server belum dikonfigurasi.' }, { status: 500 });
  }
  const user = await getAdminUserAman();
  if (!user) return NextResponse.json({ success: false, error: 'Harus login.' }, { status: 401 });
  if (!roleAllowed(user.role, ['owner'])) {
    return NextResponse.json(
      { success: false, error: 'Hanya owner yang boleh memutus pengajuan izin.' },
      { status: 403 }
    );
  }

  let body: { id?: string; setuju?: boolean; catatan?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, error: 'Body JSON tidak valid.' }, { status: 400 });
  }
  if (!body.id || typeof body.setuju !== 'boolean') {
    return NextResponse.json({ success: false, error: 'id dan setuju wajib diisi.' }, { status: 400 });
  }

  const hasil = await putuskanIzin(
    body.id, body.setuju, body.catatan || '', user.email || user.userId
  );
  if (!hasil.ok) {
    return NextResponse.json({ success: false, error: hasil.error }, { status: 400 });
  }
  return NextResponse.json({ success: true, ...hasil });
}
