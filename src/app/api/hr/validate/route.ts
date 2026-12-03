import { NextResponse } from 'next/server';
import { getSupabaseAdmin, isAdminConfigured } from '@/lib/supabaseAdmin';
import { getCurrentHrUser, roleAllowed } from '@/lib/hr-auth';

/**
 * Validasi manager atas SOP staff — WAJIB foto bukti.
 * POST { employeeId, tanggal, photoBase64 }  (hanya peran manager/owner)
 *
 * Foto diunggah ke Supabase Storage bucket "bukti-validasi"; path disimpan di
 * sop_daily.photo_path. approved=true + validated_by + validated_at.
 */
export const dynamic = 'force-dynamic';

function todayWIB(): string {
  return new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/**
 * Antrean validasi: SOP yang sudah di-submit staff tapi belum di-approve.
 * GET ?tanggal=YYYY-MM-DD (default hari ini). Hanya peran manager/owner/admin.
 */
export async function GET(request: Request) {
  if (!isAdminConfigured()) {
    return NextResponse.json({ success: false, error: 'Server belum dikonfigurasi.' }, { status: 500 });
  }
  const user = await getCurrentHrUser();
  if (!user) {
    return NextResponse.json({ success: false, error: 'Harus login.' }, { status: 401 });
  }
  if (!roleAllowed(user.role, ['manager', 'owner', 'admin'])) {
    return NextResponse.json({ success: false, error: 'Hanya manager/owner yang boleh validasi.' }, { status: 403 });
  }

  const supabaseAdmin = getSupabaseAdmin();
  const tanggal = new URL(request.url).searchParams.get('tanggal') || todayWIB();

  const { data: rows, error } = await supabaseAdmin
    .from('sop_daily')
    .select('employee_id, tanggal, done_item_ids, submitted, approved, photo_path, employees(nama)')
    .eq('tanggal', tanggal)
    .eq('submitted', true)
    .order('updated_at', { ascending: true });
  if (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }

  const { count: totalSop } = await supabaseAdmin
    .from('sop_master')
    .select('id', { count: 'exact', head: true })
    .eq('aktif', true);

  const queue = (rows || []).map((r) => {
    const emp = r.employees as unknown as { nama?: string } | { nama?: string }[] | null;
    const nama = Array.isArray(emp) ? emp[0]?.nama : emp?.nama;
    return {
      employeeId: r.employee_id as string,
      nama: nama || '(tanpa nama)',
      tanggal: r.tanggal as string,
      doneCount: ((r.done_item_ids as string[]) || []).length,
      totalSop: totalSop || 0,
      approved: Boolean(r.approved),
      hasPhoto: Boolean(r.photo_path),
    };
  });

  return NextResponse.json({ success: true, tanggal, queue });
}

export async function POST(request: Request) {
  if (!isAdminConfigured()) {
    return NextResponse.json({ success: false, error: 'Server belum dikonfigurasi.' }, { status: 500 });
  }

  // Gerbang peran
  const user = await getCurrentHrUser();
  if (!user) {
    return NextResponse.json({ success: false, error: 'Harus login.' }, { status: 401 });
  }
  if (!roleAllowed(user.role, ['manager', 'owner', 'admin'])) {
    return NextResponse.json({ success: false, error: 'Hanya manager/owner yang boleh validasi.' }, { status: 403 });
  }

  let body: { employeeId?: string; tanggal?: string; photoBase64?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, error: 'Body JSON tidak valid.' }, { status: 400 });
  }
  const { employeeId, tanggal, photoBase64 } = body;
  if (!employeeId || !tanggal || !photoBase64) {
    return NextResponse.json(
      { success: false, error: 'employeeId, tanggal, dan foto bukti wajib.' },
      { status: 400 }
    );
  }

  const supabaseAdmin = getSupabaseAdmin();

  // Decode data URL -> Buffer
  const match = /^data:(image\/\w+);base64,(.+)$/.exec(photoBase64);
  if (!match) {
    return NextResponse.json({ success: false, error: 'Format foto tidak valid.' }, { status: 400 });
  }
  const contentType = match[1];
  const ext = contentType.split('/')[1] || 'jpg';
  const buffer = Buffer.from(match[2], 'base64');
  const path = `${employeeId}/${tanggal}-${Date.now()}.${ext}`;

  const { error: upErr } = await supabaseAdmin.storage
    .from('bukti-validasi')
    .upload(path, buffer, { contentType, upsert: true });
  if (upErr) {
    return NextResponse.json(
      { success: false, error: 'Gagal unggah foto: ' + upErr.message + ' (pastikan bucket "bukti-validasi" ada).' },
      { status: 500 }
    );
  }

  const { error: dbErr } = await supabaseAdmin.from('sop_daily').upsert(
    {
      employee_id: employeeId,
      tanggal,
      submitted: true,
      approved: true,
      photo_path: path,
      validated_by: user.employeeId,
      validated_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'employee_id,tanggal' }
  );
  if (dbErr) {
    return NextResponse.json({ success: false, error: dbErr.message }, { status: 500 });
  }

  return NextResponse.json({ success: true, photoPath: path });
}
