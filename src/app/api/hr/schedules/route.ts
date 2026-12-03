import { NextResponse } from 'next/server';
import { getSupabaseAdmin, isAdminConfigured } from '@/lib/supabaseAdmin';
import { getCurrentHrUser, roleAllowed } from '@/lib/hr-auth';

/**
 * Jadwal shift & event (owner/admin).
 *  GET  ?start=YYYY-MM-DD&end=YYYY-MM-DD -> karyawan aktif + jadwal pada rentang
 *  POST { items: [{ employee_id, tanggal, kode|null, jam_in?, jam_out?, nama_event? }] }
 *        kode null/'' -> hapus baris jadwal (kembali ke "belum diatur")
 *        kode 'EVT'   -> wajib jam_in & jam_out
 *
 * Kode: P (Pagi 08-16) | S (Siang 13-21) | M (Malam 14-22) | REG (08-17) | EVT | OFF
 */
export const dynamic = 'force-dynamic';

const KODE = ['P', 'S', 'M', 'REG', 'EVT', 'OFF'];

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

const isDate = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
const isHM = (s: unknown): s is string => typeof s === 'string' && /^\d{2}:\d{2}$/.test(s);

export async function GET(request: Request) {
  const g = await gate();
  if (g.error) return g.error;
  const supabaseAdmin = getSupabaseAdmin();

  const url = new URL(request.url);
  const start = url.searchParams.get('start');
  const end = url.searchParams.get('end');
  if (!isDate(start) || !isDate(end)) {
    return NextResponse.json({ success: false, error: 'start & end (YYYY-MM-DD) wajib.' }, { status: 400 });
  }

  const [{ data: employees }, { data: schedules }] = await Promise.all([
    supabaseAdmin.from('employees').select('id, nama, posisi, pola_jadwal').eq('aktif', true).order('nama'),
    supabaseAdmin.from('schedules').select('employee_id, tanggal, kode, jam_in, jam_out, nama_event').gte('tanggal', start).lte('tanggal', end),
  ]);

  return NextResponse.json({ success: true, employees: employees || [], schedules: schedules || [] });
}

export async function POST(request: Request) {
  const g = await gate();
  if (g.error) return g.error;
  const supabaseAdmin = getSupabaseAdmin();

  let body: { items?: Array<Record<string, unknown>> };
  try { body = await request.json(); } catch {
    return NextResponse.json({ success: false, error: 'Body JSON tidak valid.' }, { status: 400 });
  }
  const items = Array.isArray(body.items) ? body.items : [];
  if (items.length === 0) return NextResponse.json({ success: false, error: 'Tidak ada item.' }, { status: 400 });
  if (items.length > 400) return NextResponse.json({ success: false, error: 'Terlalu banyak item sekaligus.' }, { status: 400 });

  const toUpsert: Array<Record<string, unknown>> = [];
  const toDelete: Array<{ employee_id: string; tanggal: string }> = [];

  for (const it of items) {
    const employee_id = it.employee_id;
    const tanggal = it.tanggal;
    if (typeof employee_id !== 'string' || !isDate(tanggal)) {
      return NextResponse.json({ success: false, error: 'employee_id & tanggal wajib valid.' }, { status: 400 });
    }
    const kode = it.kode;
    if (kode === null || kode === '' || kode === undefined) {
      toDelete.push({ employee_id, tanggal });
      continue;
    }
    if (typeof kode !== 'string' || !KODE.includes(kode)) {
      return NextResponse.json({ success: false, error: `Kode tidak valid: ${String(kode)}` }, { status: 400 });
    }
    const row: Record<string, unknown> = { employee_id, tanggal, kode, jam_in: null, jam_out: null, nama_event: null };
    if (kode === 'EVT') {
      if (!isHM(it.jam_in) || !isHM(it.jam_out)) {
        return NextResponse.json({ success: false, error: 'Jadwal event wajib jam mulai & selesai (HH:MM).' }, { status: 400 });
      }
      row.jam_in = it.jam_in;
      row.jam_out = it.jam_out;
      row.nama_event = typeof it.nama_event === 'string' ? it.nama_event : null;
    }
    toUpsert.push(row);
  }

  if (toUpsert.length) {
    const { error } = await supabaseAdmin.from('schedules').upsert(toUpsert, { onConflict: 'employee_id,tanggal' });
    if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
  if (toDelete.length) {
    const results = await Promise.all(
      toDelete.map((d) => supabaseAdmin.from('schedules').delete().eq('employee_id', d.employee_id).eq('tanggal', d.tanggal))
    );
    const err = results.find((r) => r.error);
    if (err?.error) return NextResponse.json({ success: false, error: err.error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true, upserted: toUpsert.length, deleted: toDelete.length });
}
