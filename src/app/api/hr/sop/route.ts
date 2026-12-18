import { NextResponse } from 'next/server';
import { getSupabaseAdmin, isAdminConfigured } from '@/lib/supabaseAdmin';
import { getCurrentHrUser, resolveActingEmployeeId } from '@/lib/hr-auth';

/**
 * SOP harian staff — karyawan diambil dari SESI login.
 *  GET  -> daftar SOP + status hari ini (done, submitted, approved)
 *  POST { doneItemIds[], submit? } -> simpan centang / submit
 *
 * Staff hanya boleh atas dirinya sendiri. Manager/owner boleh menambah
 * ?employeeId / body.employeeId untuk melihat/menyunting SOP karyawan lain.
 * Tulis-data lewat service role (melewati RLS).
 */
export const dynamic = 'force-dynamic';

function todayWIB(): string {
  return new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export async function GET(request: Request) {
  if (!isAdminConfigured()) {
    return NextResponse.json({ success: false, error: 'Server belum dikonfigurasi.' }, { status: 500 });
  }
  const supabaseAdmin = getSupabaseAdmin();
  const user = await getCurrentHrUser();
  if (!user) {
    return NextResponse.json({ success: false, error: 'Harus login.' }, { status: 401 });
  }
  const override = new URL(request.url).searchParams.get('employeeId') || undefined;
  const acting = resolveActingEmployeeId(user, override);
  if (!acting.employeeId) {
    return NextResponse.json({ success: false, error: acting.error }, { status: 403 });
  }
  const employeeId = acting.employeeId;
  const tanggal = todayWIB();
  const [{ data: master }, { data: daily }] = await Promise.all([
    supabaseAdmin.from('sop_master').select('id, urutan, teks').eq('aktif', true).order('urutan'),
    supabaseAdmin.from('sop_daily').select('*').eq('employee_id', employeeId).eq('tanggal', tanggal).single(),
  ]);
  return NextResponse.json({
    success: true,
    tanggal,
    sopMaster: master || [],
    done: (daily?.done_item_ids as string[]) || [],
    submitted: Boolean(daily?.submitted),
    approved: Boolean(daily?.approved),
    hasPhoto: Boolean(daily?.photo_path),
  });
}

export async function POST(request: Request) {
  if (!isAdminConfigured()) {
    return NextResponse.json({ success: false, error: 'Server belum dikonfigurasi.' }, { status: 500 });
  }
  const supabaseAdmin = getSupabaseAdmin();
  const user = await getCurrentHrUser();
  if (!user) {
    return NextResponse.json({ success: false, error: 'Harus login.' }, { status: 401 });
  }
  let body: { employeeId?: string; doneItemIds?: string[]; submit?: boolean };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, error: 'Body JSON tidak valid.' }, { status: 400 });
  }
  const { doneItemIds } = body;
  if (!Array.isArray(doneItemIds)) {
    return NextResponse.json({ success: false, error: 'doneItemIds wajib.' }, { status: 400 });
  }
  const acting = resolveActingEmployeeId(user, body.employeeId);
  if (!acting.employeeId) {
    return NextResponse.json({ success: false, error: acting.error }, { status: 403 });
  }
  const employeeId = acting.employeeId;
  const tanggal = todayWIB();

  // Jumlah SOP aktif untuk validasi "submit hanya bila lengkap"
  const { data: master } = await supabaseAdmin.from('sop_master').select('id').eq('aktif', true);
  const totalSop = (master || []).length;
  const submit = Boolean(body.submit);
  if (submit && doneItemIds.length < totalSop) {
    return NextResponse.json(
      { success: false, error: `Lengkapi semua ${totalSop} SOP sebelum submit.` },
      { status: 400 }
    );
  }

  // Jam submit dicatat sekali, pada submit PERTAMA hari itu. Mengoreksi
  // centang setelah melapor bukan keterlambatan melapor, jadi waktunya tidak
  // ditimpa. Membatalkan submit menghapusnya: laporannya ditarik.
  const { data: lama } = await supabaseAdmin
    .from('sop_daily')
    .select('submitted_at')
    .eq('employee_id', employeeId)
    .eq('tanggal', tanggal)
    .maybeSingle();
  const submittedAt = submit
    ? (lama?.submitted_at ?? new Date().toISOString())
    : null;

  const { error } = await supabaseAdmin.from('sop_daily').upsert(
    {
      employee_id: employeeId,
      tanggal,
      done_item_ids: doneItemIds,
      submitted: submit,
      submitted_at: submittedAt,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'employee_id,tanggal' }
  );
  if (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
  return NextResponse.json({ success: true, submitted: submit });
}
