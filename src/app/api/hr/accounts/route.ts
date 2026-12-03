import { NextResponse } from 'next/server';
import { randomBytes } from 'crypto';
import { getSupabaseAdmin, isAdminConfigured } from '@/lib/supabaseAdmin';
import { getCurrentHrUser, roleAllowed, type HrRole } from '@/lib/hr-auth';

/**
 * Akun login karyawan (owner/admin).
 *  POST   { employeeId, mode:'create'|'link', email, password?, role? }
 *         create -> buat user Supabase Auth (auto-confirm), lalu tautkan app_users
 *         link   -> cari user existing by email, lalu tautkan app_users
 *  DELETE { employeeId } -> lepas tautan akun (hapus baris app_users)
 *
 * Saat create, password dikembalikan sekali agar bisa diberikan ke staff.
 */
export const dynamic = 'force-dynamic';

const ROLES: HrRole[] = ['staff', 'manager', 'owner', 'admin'];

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

function genPassword(): string {
  // 12 karakter acak, mudah dikirim
  return randomBytes(9).toString('base64').replace(/[^a-zA-Z0-9]/g, '').slice(0, 10) + 'A1';
}

type AdminClient = ReturnType<typeof getSupabaseAdmin>;

async function findUserByEmail(admin: AdminClient, email: string): Promise<string | null> {
  const target = email.toLowerCase();
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) return null;
    const users = data?.users ?? [];
    const hit = users.find((u) => (u.email ?? '').toLowerCase() === target);
    if (hit) return hit.id;
    if (users.length < 200) break;
  }
  return null;
}

export async function POST(request: Request) {
  const g = await gate();
  if (g.error) return g.error;
  const supabaseAdmin = getSupabaseAdmin();

  let body: { employeeId?: string; mode?: string; email?: string; password?: string; role?: string };
  try { body = await request.json(); } catch {
    return NextResponse.json({ success: false, error: 'Body JSON tidak valid.' }, { status: 400 });
  }
  const { employeeId } = body;
  const mode = body.mode === 'link' ? 'link' : 'create';
  const email = (body.email || '').trim();
  const role = (ROLES.includes(body.role as HrRole) ? body.role : 'staff') as HrRole;

  if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
    return NextResponse.json({ success: false, error: 'Email tidak valid.' }, { status: 400 });
  }
  if (!employeeId && (role === 'staff' || role === 'manager')) {
    return NextResponse.json({ success: false, error: 'employeeId wajib untuk staff/manager.' }, { status: 400 });
  }

  // Cabang dari karyawan (untuk geofence & tampilan)
  let cabang: string | null = null;
  if (employeeId) {
    const { data: emp } = await supabaseAdmin.from('employees').select('cabang').eq('id', employeeId).single();
    cabang = emp?.cabang ?? null;
  }

  let authUserId: string;
  let passwordOut: string | null = null;

  if (mode === 'create') {
    const password = (body.password || '').trim() || genPassword();
    if (password.length < 6) {
      return NextResponse.json({ success: false, error: 'Password minimal 6 karakter.' }, { status: 400 });
    }
    const { data, error } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    if (error || !data?.user) {
      const already = /registered|already|exists/i.test(error?.message || '');
      return NextResponse.json(
        {
          success: false,
          error: already
            ? 'Email ini sudah punya akun. Pakai mode "Tautkan akun yang sudah ada".'
            : (error?.message || 'Gagal membuat akun.'),
        },
        { status: already ? 409 : 500 }
      );
    }
    authUserId = data.user.id;
    passwordOut = password;
  } else {
    const found = await findUserByEmail(supabaseAdmin, email);
    if (!found) {
      return NextResponse.json(
        { success: false, error: 'Email tidak ditemukan di daftar akun. Pakai mode "Buat akun baru".' },
        { status: 404 }
      );
    }
    authUserId = found;
  }

  // Tautkan ke app_users
  const { error: upErr } = await supabaseAdmin.from('app_users').upsert(
    { auth_user_id: authUserId, role, employee_id: employeeId ?? null, cabang },
    { onConflict: 'auth_user_id' }
  );
  if (upErr) return NextResponse.json({ success: false, error: upErr.message }, { status: 500 });

  // Catat juga di employees.auth_user_id (konsistensi, opsional)
  if (employeeId) {
    await supabaseAdmin.from('employees').update({ auth_user_id: authUserId }).eq('id', employeeId);
  }

  return NextResponse.json({ success: true, email, role, password: passwordOut });
}

/**
 * PATCH { employeeId, password? } -> reset password akun staff yang tertaut.
 * Kosongkan password -> dibuat otomatis. Dikembalikan sekali untuk disalin.
 */
export async function PATCH(request: Request) {
  const g = await gate();
  if (g.error) return g.error;
  const supabaseAdmin = getSupabaseAdmin();

  let body: { employeeId?: string; password?: string };
  try { body = await request.json(); } catch {
    return NextResponse.json({ success: false, error: 'Body JSON tidak valid.' }, { status: 400 });
  }
  if (!body.employeeId) return NextResponse.json({ success: false, error: 'employeeId wajib.' }, { status: 400 });

  const { data: link } = await supabaseAdmin
    .from('app_users')
    .select('auth_user_id')
    .eq('employee_id', body.employeeId)
    .single();
  if (!link?.auth_user_id) {
    return NextResponse.json({ success: false, error: 'Karyawan ini belum punya akun login.' }, { status: 404 });
  }

  const password = (body.password || '').trim() || genPassword();
  if (password.length < 6) {
    return NextResponse.json({ success: false, error: 'Password minimal 6 karakter.' }, { status: 400 });
  }

  const { data, error } = await supabaseAdmin.auth.admin.updateUserById(link.auth_user_id as string, { password });
  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });

  return NextResponse.json({ success: true, email: data?.user?.email ?? null, password });
}

export async function DELETE(request: Request) {
  const g = await gate();
  if (g.error) return g.error;
  const supabaseAdmin = getSupabaseAdmin();

  let body: { employeeId?: string };
  try { body = await request.json(); } catch {
    return NextResponse.json({ success: false, error: 'Body JSON tidak valid.' }, { status: 400 });
  }
  if (!body.employeeId) return NextResponse.json({ success: false, error: 'employeeId wajib.' }, { status: 400 });

  const { error } = await supabaseAdmin.from('app_users').delete().eq('employee_id', body.employeeId);
  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  await supabaseAdmin.from('employees').update({ auth_user_id: null }).eq('id', body.employeeId);
  return NextResponse.json({ success: true });
}
