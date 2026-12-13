import { NextResponse } from 'next/server';
import { randomBytes } from 'crypto';
import { getSupabaseAdmin, isAdminConfigured } from '@/lib/supabaseAdmin';
import { getCurrentHrUser, roleAllowed } from '@/lib/hr-auth';

/**
 * Akun login mitra (owner/admin).
 *  POST  { mitraId, email, password? } -> buat akun Supabase Auth (auto-confirm)
 *        atau tautkan akun yang sudah ada, lalu simpan auth_user_id + email.
 *  PATCH { mitraId, password? } -> reset password akun mitra.
 * Password dikembalikan sekali agar bisa diberikan ke mitra.
 */
export const dynamic = 'force-dynamic';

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

  let body: { mitraId?: string; email?: string; password?: string };
  try { body = await request.json(); } catch {
    return NextResponse.json({ success: false, error: 'Body JSON tidak valid.' }, { status: 400 });
  }
  const email = (body.email || '').trim();
  if (!body.mitraId) return NextResponse.json({ success: false, error: 'mitraId wajib.' }, { status: 400 });
  if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
    return NextResponse.json({ success: false, error: 'Email tidak valid.' }, { status: 400 });
  }

  const password = (body.password || '').trim() || genPassword();
  if (password.length < 6) {
    return NextResponse.json({ success: false, error: 'Password minimal 6 karakter.' }, { status: 400 });
  }

  let authUserId: string;
  let passwordOut: string | null = password;

  const { data: created, error: createErr } = await supabaseAdmin.auth.admin.createUser({
    email, password, email_confirm: true,
  });

  if (createErr || !created?.user) {
    // Email sudah terdaftar -> tautkan akun yang ada (tanpa mengubah passwordnya)
    const existing = await findUserByEmail(supabaseAdmin, email);
    if (!existing) {
      return NextResponse.json(
        { success: false, error: createErr?.message || 'Gagal membuat akun.' },
        { status: 500 }
      );
    }
    authUserId = existing;
    passwordOut = null;
  } else {
    authUserId = created.user.id;
  }

  const { error: upErr } = await supabaseAdmin
    .from('mitra_dropship')
    .update({ auth_user_id: authUserId, email })
    .eq('id', body.mitraId);
  if (upErr) return NextResponse.json({ success: false, error: upErr.message }, { status: 500 });

  return NextResponse.json({ success: true, email, password: passwordOut, linkedExisting: passwordOut === null });
}

export async function PATCH(request: Request) {
  const g = await gate();
  if (g.error) return g.error;
  const supabaseAdmin = getSupabaseAdmin();

  let body: { mitraId?: string; password?: string };
  try { body = await request.json(); } catch {
    return NextResponse.json({ success: false, error: 'Body JSON tidak valid.' }, { status: 400 });
  }
  if (!body.mitraId) return NextResponse.json({ success: false, error: 'mitraId wajib.' }, { status: 400 });

  const { data: mitra } = await supabaseAdmin
    .from('mitra_dropship')
    .select('auth_user_id')
    .eq('id', body.mitraId)
    .single();
  if (!mitra?.auth_user_id) {
    return NextResponse.json({ success: false, error: 'Mitra ini belum punya akun login.' }, { status: 404 });
  }

  const password = (body.password || '').trim() || genPassword();
  if (password.length < 6) {
    return NextResponse.json({ success: false, error: 'Password minimal 6 karakter.' }, { status: 400 });
  }

  const { data, error } = await supabaseAdmin.auth.admin.updateUserById(
    mitra.auth_user_id as string, { password }
  );
  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });

  return NextResponse.json({ success: true, email: data?.user?.email ?? null, password });
}
