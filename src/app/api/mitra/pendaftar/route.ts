import { NextResponse } from 'next/server';
import { getSupabaseAdmin, isAdminConfigured } from '@/lib/supabaseAdmin';
import { getCurrentHrUser, roleAllowed } from '@/lib/hr-auth';

/**
 * Pendaftar mitra (owner/admin).
 *  GET   ?status=... -> daftar pendaftar (terbaru dulu)
 *  PATCH { id, status?, catatan? } -> ubah status / catatan
 */
export const dynamic = 'force-dynamic';

const STATUS = ['baru', 'diproses', 'aktif', 'ditolak'];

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

export async function GET(request: Request) {
  const g = await gate();
  if (g.error) return g.error;
  const supabaseAdmin = getSupabaseAdmin();

  const status = new URL(request.url).searchParams.get('status');
  let q = supabaseAdmin
    .from('mitra_dropship')
    .select('id, nama, no_hp, email, kota, pengalaman, status, catatan, auth_user_id, created_at')
    .order('created_at', { ascending: false })
    .limit(300);
  if (status && STATUS.includes(status)) q = q.eq('status', status);

  const { data, error } = await q;
  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });

  const rows = (data || []).map((r) => ({ ...r, hasAccount: Boolean(r.auth_user_id) }));
  return NextResponse.json({ success: true, pendaftar: rows });
}

export async function PATCH(request: Request) {
  const g = await gate();
  if (g.error) return g.error;
  const supabaseAdmin = getSupabaseAdmin();

  let body: { id?: string; status?: string; catatan?: string };
  try { body = await request.json(); } catch {
    return NextResponse.json({ success: false, error: 'Body JSON tidak valid.' }, { status: 400 });
  }
  if (!body.id) return NextResponse.json({ success: false, error: 'id wajib.' }, { status: 400 });

  const patch: Record<string, unknown> = {};
  if (typeof body.status === 'string') {
    if (!STATUS.includes(body.status)) {
      return NextResponse.json({ success: false, error: 'Status tidak valid.' }, { status: 400 });
    }
    patch.status = body.status;
  }
  if (typeof body.catatan === 'string') patch.catatan = body.catatan;
  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ success: false, error: 'Tidak ada perubahan.' }, { status: 400 });
  }

  const { error } = await supabaseAdmin.from('mitra_dropship').update(patch).eq('id', body.id);
  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
