import { NextResponse } from 'next/server';
import { isAdminConfigured } from '@/lib/supabaseAdmin';
import { roleAllowed } from '@/lib/hr-auth';
import { getAdminUserAman } from '@/lib/admin-guard';
import { getSatuPengajuan, tautanSurat, unggahSurat } from '@/lib/izin';

/**
 * Surat dokter.
 *
 * POST — unggah. Berkasnya dikirim sebagai FormData, bukan base64: base64
 *        membengkakkan berkas sepertiga dan harus muat seluruhnya di memori.
 *        Unggahan terjadi di SERVER memakai service role, karena buckets
 *        'berkas-izin' privat — surat dokter adalah data kesehatan karyawan
 *        dan tidak boleh berada di bucket publik seperti berkas mitra.
 * GET  — tautan bertanda tangan, berlaku lima menit. Hanya pemiliknya
 *        sendiri atau owner/admin yang boleh meminta.
 */
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  if (!isAdminConfigured()) {
    return NextResponse.json({ success: false, error: 'Server belum dikonfigurasi.' }, { status: 500 });
  }
  const user = await getAdminUserAman();
  if (!user) return NextResponse.json({ success: false, error: 'Harus login.' }, { status: 401 });
  if (!user.employeeId && !roleAllowed(user.role, ['owner', 'admin'])) {
    return NextResponse.json(
      { success: false, error: 'Akun ini belum ditautkan ke data karyawan.' },
      { status: 403 }
    );
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ success: false, error: 'Berkas tidak terbaca.' }, { status: 400 });
  }
  const berkas = form.get('surat');
  if (!(berkas instanceof File)) {
    return NextResponse.json({ success: false, error: 'Berkas surat belum dipilih.' }, { status: 400 });
  }

  const hasil = await unggahSurat(user.employeeId || user.userId, berkas);
  if (!hasil.ok) {
    return NextResponse.json({ success: false, error: hasil.error }, { status: 400 });
  }
  return NextResponse.json({ success: true, path: hasil.path });
}

export async function GET(request: Request) {
  if (!isAdminConfigured()) {
    return NextResponse.json({ success: false, error: 'Server belum dikonfigurasi.' }, { status: 500 });
  }
  const user = await getAdminUserAman();
  if (!user) return NextResponse.json({ success: false, error: 'Harus login.' }, { status: 401 });

  const id = new URL(request.url).searchParams.get('id') || '';
  if (!id) return NextResponse.json({ success: false, error: 'id wajib.' }, { status: 400 });

  const p = await getSatuPengajuan(id);
  if (!p || !p.suratPath) {
    return NextResponse.json({ success: false, error: 'Surat tidak ada.' }, { status: 404 });
  }

  // Surat orang lain hanya boleh dibuka owner/admin. Manager sengaja tidak:
  // dia tidak memutus izin, jadi tidak perlu melihat surat dokternya.
  const miliknya = Boolean(user.employeeId && user.employeeId === p.employeeId);
  if (!miliknya && !roleAllowed(user.role, ['owner', 'admin'])) {
    return NextResponse.json({ success: false, error: 'Tidak berhak membuka surat ini.' }, { status: 403 });
  }

  const url = await tautanSurat(p.suratPath);
  if (!url) return NextResponse.json({ success: false, error: 'Gagal membuat tautan.' }, { status: 500 });
  return NextResponse.json({ success: true, url });
}
