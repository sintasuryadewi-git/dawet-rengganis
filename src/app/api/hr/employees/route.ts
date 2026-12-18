import { NextResponse } from 'next/server';
import { getSupabaseAdmin, isAdminConfigured } from '@/lib/supabaseAdmin';
import { getCurrentHrUser, roleAllowed } from '@/lib/hr-auth';

/**
 * Kelola Karyawan (owner/admin).
 *  GET   -> daftar karyawan + status akun (email & role bila sudah tertaut)
 *  POST  -> buat karyawan baru
 *  PATCH -> ubah karyawan (termasuk aktif/nonaktif) by id
 *
 * Semua akses lewat service role + gerbang peran owner/admin.
 */
export const dynamic = 'force-dynamic';

const POLA = ['Shift', 'Non-Shift'];
const BASIS = ['Bulanan', 'Harian', 'Per Jam'];

async function gate() {
  if (!isAdminConfigured()) {
    return { error: NextResponse.json({ success: false, error: 'Server belum dikonfigurasi.' }, { status: 500 }) };
  }
  const user = await getCurrentHrUser();
  if (!user) return { error: NextResponse.json({ success: false, error: 'Harus login.' }, { status: 401 }) };
  if (!roleAllowed(user.role, ['owner', 'admin'])) {
    return { error: NextResponse.json({ success: false, error: 'Hanya owner/admin.' }, { status: 403 }) };
  }
  return { user };
}

function cleanEmployee(b: Record<string, unknown>) {
  const out: Record<string, unknown> = {};
  const str = (k: string) => { if (typeof b[k] === 'string') out[k] = b[k]; };
  const num = (k: string) => { if (b[k] !== undefined && b[k] !== null && b[k] !== '') out[k] = Math.max(0, Math.round(Number(b[k]) || 0)); };
  str('nama'); str('posisi'); str('cabang'); str('status_kontrak');
  // branch_id yang menentukan geofence; kolom teks `cabang` ikut disimpan
  // supaya laporan lama yang masih membacanya tetap jalan.
  if (typeof b.branch_id === 'string' && /^[0-9a-f-]{36}$/i.test(b.branch_id)) {
    out.branch_id = b.branch_id;
  } else if (b.branch_id === null) {
    out.branch_id = null;
  }
  if (typeof b.pola_jadwal === 'string' && POLA.includes(b.pola_jadwal)) out.pola_jadwal = b.pola_jadwal;
  if (typeof b.basis_bayar === 'string' && BASIS.includes(b.basis_bayar)) out.basis_bayar = b.basis_bayar;
  num('gaji_pokok'); num('tunj_jabatan'); num('upah_harian'); num('upah_per_jam');
  // Komponen per karyawan: kosong berarti "ikut pengaturan global", dan itu
  // harus bisa DIKEMBALIKAN ke kosong. `num` di atas melewatkan nilai kosong
  // begitu saja, jadi nilainya akan tersangkut di angka lama selamanya.
  const numKosongJadiNull = (k: string) => {
    if (!(k in b)) return;
    const v = b[k];
    if (v === null || v === '' || v === undefined) { out[k] = null; return; }
    const n = Number(v);
    if (Number.isFinite(n)) out[k] = Math.max(0, Math.round(n));
  };
  numKosongJadiNull('tunj_kinerja_maks');
  numKosongJadiNull('tunj_makan_harian');
  numKosongJadiNull('tunj_transport_harian');
  numKosongJadiNull('bonus_disiplin');
  if (typeof b.tgl_masuk === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(b.tgl_masuk)) out.tgl_masuk = b.tgl_masuk;
  if (typeof b.aktif === 'boolean') out.aktif = b.aktif;
  return out;
}

export async function GET() {
  const g = await gate();
  if (g.error) return g.error;
  const supabaseAdmin = getSupabaseAdmin();

  const { data: employees, error } = await supabaseAdmin
    .from('employees')
    .select('*')
    .order('aktif', { ascending: false })
    .order('nama');
  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });

  const ids = (employees || []).map((e) => e.id);
  const { data: links } = ids.length
    ? await supabaseAdmin.from('app_users').select('auth_user_id, role, employee_id').in('employee_id', ids)
    : { data: [] };

  // Ambil email tiap akun tertaut (admin API)
  const linkByEmp = new Map<string, { role: string; email: string | null; authUserId: string }>();
  await Promise.all(
    (links || []).map(async (l) => {
      let email: string | null = null;
      try {
        const { data } = await supabaseAdmin.auth.admin.getUserById(l.auth_user_id as string);
        email = data?.user?.email ?? null;
      } catch { /* abaikan */ }
      linkByEmp.set(l.employee_id as string, { role: l.role as string, email, authUserId: l.auth_user_id as string });
    })
  );

  const rows = (employees || []).map((e) => ({
    ...e,
    account: linkByEmp.get(e.id) ?? null,
  }));
  return NextResponse.json({ success: true, employees: rows });
}

export async function POST(request: Request) {
  const g = await gate();
  if (g.error) return g.error;
  const supabaseAdmin = getSupabaseAdmin();

  let body: Record<string, unknown>;
  try { body = await request.json(); } catch {
    return NextResponse.json({ success: false, error: 'Body JSON tidak valid.' }, { status: 400 });
  }
  const payload = cleanEmployee(body);
  if (!payload.nama) return NextResponse.json({ success: false, error: 'Nama wajib diisi.' }, { status: 400 });
  if (!payload.branch_id) {
    return NextResponse.json(
      { success: false, error: 'Pilih cabang dulu — tanpa itu karyawan tidak bisa absen.' },
      { status: 400 }
    );
  }
  if (!payload.cabang) payload.cabang = '';

  const { data, error } = await supabaseAdmin.from('employees').insert(payload).select('id').single();
  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  return NextResponse.json({ success: true, id: data.id });
}

export async function PATCH(request: Request) {
  const g = await gate();
  if (g.error) return g.error;
  const supabaseAdmin = getSupabaseAdmin();

  let body: Record<string, unknown>;
  try { body = await request.json(); } catch {
    return NextResponse.json({ success: false, error: 'Body JSON tidak valid.' }, { status: 400 });
  }
  const id = body.id;
  if (typeof id !== 'string') return NextResponse.json({ success: false, error: 'id wajib.' }, { status: 400 });
  const payload = cleanEmployee(body);
  if (Object.keys(payload).length === 0) {
    return NextResponse.json({ success: false, error: 'Tidak ada perubahan.' }, { status: 400 });
  }
  const { error } = await supabaseAdmin.from('employees').update(payload).eq('id', id);
  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
