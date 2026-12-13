import { NextResponse } from 'next/server';
import { getSupabaseAdmin, isAdminConfigured } from '@/lib/supabaseAdmin';
import { getCurrentMitra, periodeWIB } from '@/lib/mitra-auth';

/**
 * Target & progres bulanan mitra yang sedang login.
 *  POST { target_omset, harga_per_botol, botol_terjual } -> upsert periode berjalan
 * Mitra hanya bisa menulis datanya sendiri (mitra_id dari sesi, bukan dari body).
 */
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  if (!isAdminConfigured()) {
    return NextResponse.json({ success: false, error: 'Server belum siap.' }, { status: 500 });
  }
  const mitra = await getCurrentMitra();
  if (!mitra) return NextResponse.json({ success: false, error: 'Harus login sebagai mitra.' }, { status: 401 });

  let body: { target_omset?: number; harga_per_botol?: number; botol_terjual?: number };
  try { body = await request.json(); } catch {
    return NextResponse.json({ success: false, error: 'Body JSON tidak valid.' }, { status: 400 });
  }

  const clamp = (v: unknown, max: number) => Math.min(Math.max(Math.round(Number(v) || 0), 0), max);
  const row = {
    mitra_id: mitra.mitraId,
    periode: periodeWIB(),
    target_omset: clamp(body.target_omset, 1_000_000_000),
    harga_per_botol: clamp(body.harga_per_botol, 10_000_000),
    botol_terjual: clamp(body.botol_terjual, 1_000_000),
    updated_at: new Date().toISOString(),
  };

  const supabaseAdmin = getSupabaseAdmin();
  const { error } = await supabaseAdmin
    .from('mitra_target')
    .upsert(row, { onConflict: 'mitra_id,periode' });
  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });

  return NextResponse.json({ success: true });
}
