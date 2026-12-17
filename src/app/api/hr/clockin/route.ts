import { NextResponse } from 'next/server';
import { getSupabaseAdmin, isAdminConfigured } from '@/lib/supabaseAdmin';
import { getCurrentHrUser, resolveActingEmployeeId } from '@/lib/hr-auth';
import {
  geofenceDistanceMeters,
  shiftTime,
  evaluateClockIn,
  type Schedule,
} from '@/lib/hr';

// Jangan prerender saat build; route ini dinamis (butuh request & env server).
export const dynamic = 'force-dynamic';

/**
 * POST /api/hr/clockin
 * Body: { employeeId: string, lat: number, lng: number, jamClockIn?: "HH:MM", type?: "in"|"out" }
 *
 * Verifikasi geofence (server-side) lalu catat absensi. Semua tulis-data lewat
 * service role (melewati RLS); tabel HR tidak bisa diakses anon key dari client.
 */

// WIB (UTC+7)
function todayWIB(): string {
  const now = new Date(Date.now() + 7 * 60 * 60 * 1000);
  return now.toISOString().slice(0, 10);
}
function nowHMWIB(): string {
  const now = new Date(Date.now() + 7 * 60 * 60 * 1000);
  return now.toISOString().slice(11, 16);
}

export async function POST(request: Request) {
  if (!isAdminConfigured()) {
    return NextResponse.json(
      { success: false, error: 'Server belum dikonfigurasi (SUPABASE_SERVICE_ROLE_KEY).' },
      { status: 500 }
    );
  }
  const supabaseAdmin = getSupabaseAdmin();

  let body: {
    employeeId?: string;
    lat?: number;
    lng?: number;
    jamClockIn?: string;
    type?: 'in' | 'out';
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, error: 'Body JSON tidak valid.' }, { status: 400 });
  }

  const { lat, lng } = body;
  const type = body.type ?? 'in';
  if (typeof lat !== 'number' || typeof lng !== 'number') {
    return NextResponse.json({ success: false, error: 'lat, lng wajib diisi.' }, { status: 400 });
  }

  // Karyawan diambil dari SESI (staff hanya boleh mengabsen dirinya sendiri).
  const user = await getCurrentHrUser();
  if (!user) {
    return NextResponse.json({ success: false, error: 'Harus login.' }, { status: 401 });
  }
  const acting = resolveActingEmployeeId(user, body.employeeId);
  if (!acting.employeeId) {
    return NextResponse.json({ success: false, error: acting.error }, { status: 403 });
  }
  const employeeId = acting.employeeId;

  // 1. Karyawan
  const { data: emp, error: empErr } = await supabaseAdmin
    .from('employees')
    .select('id, nama, cabang, branch_id, aktif')
    .eq('id', employeeId)
    .single();
  if (empErr || !emp) {
    return NextResponse.json({ success: false, error: 'Karyawan tidak ditemukan.' }, { status: 404 });
  }
  if (!emp.aktif) {
    return NextResponse.json({ success: false, error: 'Karyawan non-aktif.' }, { status: 403 });
  }

  // 2. Lokasi kedai (geofence)
  //
  // Dulu dicocokkan dengan `eq('nama', emp.cabang)` — persamaan teks PERSIS
  // atas kolom teks bebas. "Gresik" dan "gresik" jadi dua cabang berbeda,
  // dan yang satu tidak punya titik: absensinya gagal tanpa petunjuk
  // sebabnya. Sekarang lewat branch_id.
  const { data: loc } = await supabaseAdmin
    .from('store_locations')
    .select('nama, lat, lng, radius_m, aktif')
    .eq('id', emp.branch_id || '')
    .single();
  if (!loc || !loc.aktif) {
    return NextResponse.json(
      {
        success: false,
        error: emp.branch_id
          ? `Cabang "${loc?.nama || emp.cabang}" sedang nonaktif. Hubungi owner.`
          : 'Kamu belum ditempatkan di cabang mana pun. Minta owner mengaturnya di Data Karyawan.',
      },
      { status: 400 }
    );
  }
  if (loc.lat === null || loc.lng === null) {
    return NextResponse.json(
      {
        success: false,
        error: `Titik lokasi cabang "${loc.nama}" belum diatur, jadi absensi belum bisa diperiksa. ` +
          'Minta owner mengisinya di Pengaturan HR → Cabang & geofence.',
      },
      { status: 400 }
    );
  }

  // 3. Verifikasi geofence
  const distM = Math.round(geofenceDistanceMeters(lat, lng, loc.lat, loc.lng));
  if (distM > loc.radius_m) {
    return NextResponse.json({
      success: false,
      rejected: true,
      distanceM: distM,
      radiusM: loc.radius_m,
      error: `Clock ${type} ditolak — Anda ±${distM} m dari ${loc.nama} (radius ${loc.radius_m} m).`,
    });
  }

  const tanggal = todayWIB();
  const jam = body.jamClockIn || nowHMWIB();

  // 3b. Hari ini sudah tercatat izin/cuti/sakit yang disetujui?
  //
  // Tanpa penjagaan ini, clock-in akan menimpa baris absensi hasil
  // persetujuan owner: pengajuannya tetap tertulis "disetujui" sementara
  // absensinya berubah jadi Hadir, dan dua catatan itu saling membantah.
  const { data: sudahIzin } = await supabaseAdmin
    .from('attendance')
    .select('status, sumber')
    .eq('employee_id', employeeId)
    .eq('tanggal', tanggal)
    .single();
  if (sudahIzin?.sumber === 'izin') {
    return NextResponse.json({
      success: false,
      error: `Hari ini sudah tercatat ${sudahIzin.status} dari pengajuan yang disetujui. ` +
        'Kalau ternyata kamu masuk, minta owner mengoreksinya lewat Koreksi Absensi.',
    }, { status: 409 });
  }

  // 4. Jadwal hari ini (untuk jam shift)
  const { data: sch } = await supabaseAdmin
    .from('schedules')
    .select('kode, jam_in, jam_out, nama_event')
    .eq('employee_id', employeeId)
    .eq('tanggal', tanggal)
    .single();
  const st = shiftTime((sch as Partial<Schedule>) ?? null);

  // 5. Parameter (toleransi telat)
  const { data: setting } = await supabaseAdmin
    .from('payroll_settings')
    .select('toleransi_telat')
    .eq('id', 1)
    .single();
  const toleransi = setting?.toleransi_telat ?? 5;

  if (type === 'out') {
    // Clock out: hitung lembur relatif jam keluar shift
    const outMin = st.jamOut ? Number(st.jamOut.slice(0, 2)) * 60 + Number(st.jamOut.slice(3, 5)) : null;
    const nowMin = Number(jam.slice(0, 2)) * 60 + Number(jam.slice(3, 5));
    const lembur = outMin !== null ? Math.max(nowMin - outMin, 0) / 60 : 0;
    const { error } = await supabaseAdmin
      .from('attendance')
      .upsert(
        { employee_id: employeeId, tanggal, jam_out: jam, jam_lembur: Math.round(lembur * 2) / 2, updated_at: new Date().toISOString() },
        { onConflict: 'employee_id,tanggal' }
      );
    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
    return NextResponse.json({ success: true, type: 'out', jamOut: jam, distanceM: distM });
  }

  // Clock in
  const evalRes = evaluateClockIn(st.jamIn, jam, toleransi);
  const { error } = await supabaseAdmin.from('attendance').upsert(
    {
      employee_id: employeeId,
      tanggal,
      status: evalRes.status,
      // Hadir dan Telat selalu hari yang dibayar — yang dikikis keterlambatan
      // hanyalah tunjangan kinerja di atas upah dasar, bukan upahnya.
      dibayar: true,
      sumber: 'clockin',
      jam_in: evalRes.jamIn,
      menit_telat: evalRes.menitTelat,
      clockin_lat: lat,
      clockin_lng: lng,
      clockin_dist_m: distM,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'employee_id,tanggal' }
  );
  if (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    success: true,
    type: 'in',
    status: evalRes.status,
    menitTelat: evalRes.menitTelat,
    jamIn: evalRes.jamIn,
    distanceM: distM,
    shift: st.nama,
  });
}
