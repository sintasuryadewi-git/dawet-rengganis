/**
 * Koreksi absensi — lapisan data SERVER-ONLY.
 *
 * Sampai sekarang baris absensi HANYA bisa lahir dari tombol clock-in. Kalau
 * seseorang lupa menekannya, atau ponselnya mati, atau geofence meleset,
 * tidak ada satu pun cara memperbaikinya selain membuka database — dan
 * harinya terbaca Alpha oleh payroll. Berkas ini yang menutup lubang itu.
 */
import { getSupabaseAdmin } from './supabaseAdmin';
import type { StatusAbsen } from './hr';

export const STATUS_ABSEN: StatusAbsen[] = [
  'Hadir', 'Telat', 'Izin', 'Sakit', 'Cuti', 'Alpha', 'Libur',
];

/**
 * Hari yang dibayar atau tidak tidak boleh ditebak-tebak per layar: satu
 * tabel di satu tempat, dipakai koreksi maupun persetujuan izin.
 *
 * Sakit sengaja null — bergantung ada tidaknya surat dokter, jadi yang
 * mengoreksi harus menyatakannya sendiri.
 */
export const DIBAYAR_BAWAAN: Record<StatusAbsen, boolean | null> = {
  Hadir: true,
  Telat: true,
  Libur: true,
  Cuti: true,
  Sakit: null,
  Izin: false,
  Alpha: false,
};

export interface BarisAbsensi {
  tanggal: string;
  kode: string;            // kode shift; 'OFF' = tidak dijadwalkan
  namaEvent: string;
  status: StatusAbsen | '';
  dibayar: boolean | null;
  sumber: string;
  jamIn: string | null;
  jamOut: string | null;
  menitTelat: number;
  jamLembur: number;
  lemburDisetujui: boolean;
  catatan: string;
  dikoreksiOleh: string;
}

function hariDalamBulan(period: string): string[] {
  const [y, m] = period.split('-').map(Number);
  const n = new Date(y, m, 0).getDate();
  return Array.from({ length: n }, (_, i) => `${period}-${String(i + 1).padStart(2, '0')}`);
}

/**
 * Satu bulan absensi seorang karyawan, jadwal dan realisasinya berdampingan.
 * Hari tanpa baris absensi tetap ditampilkan — justru itu yang perlu dilihat,
 * karena hari seperti itulah yang dihitung Alpha oleh payroll.
 */
export async function getAbsensiBulan(
  employeeId: string, period: string
): Promise<BarisAbsensi[]> {
  const dari = `${period}-01`;
  const sampai = `${period}-31`;
  const supabaseAdmin = getSupabaseAdmin();
  const [{ data: jadwal }, { data: absen }] = await Promise.all([
    supabaseAdmin.from('schedules').select('*')
      .eq('employee_id', employeeId).gte('tanggal', dari).lte('tanggal', sampai),
    supabaseAdmin.from('attendance').select('*')
      .eq('employee_id', employeeId).gte('tanggal', dari).lte('tanggal', sampai),
  ]);

  const peta = new Map((jadwal || []).map((r) => [r.tanggal as string, r]));
  const petaAbsen = new Map((absen || []).map((r) => [r.tanggal as string, r]));

  return hariDalamBulan(period).map((tanggal) => {
    const j = peta.get(tanggal);
    const a = petaAbsen.get(tanggal);
    return {
      tanggal,
      kode: (j?.kode as string) || 'OFF',
      namaEvent: (j?.nama_event as string) || '',
      status: ((a?.status as StatusAbsen) ?? '') as StatusAbsen | '',
      dibayar: (a?.dibayar ?? null) as boolean | null,
      sumber: (a?.sumber as string) || '',
      jamIn: (a?.jam_in as string) ?? null,
      jamOut: (a?.jam_out as string) ?? null,
      menitTelat: Number(a?.menit_telat ?? 0),
      jamLembur: Number(a?.jam_lembur ?? 0),
      lemburDisetujui: Boolean(a?.lembur_disetujui),
      catatan: (a?.catatan as string) || '',
      dikoreksiOleh: (a?.dikoreksi_oleh as string) || '',
    };
  });
}

export interface InputKoreksi {
  employeeId: string;
  tanggal: string;
  status: StatusAbsen;
  dibayar?: boolean | null;
  jamIn?: string | null;
  jamOut?: string | null;
  menitTelat?: number;
  jamLembur?: number;
  catatan?: string;
  oleh: string;
}

/**
 * Menyetujui (atau mencabut) lembur satu hari.
 *
 * Jam lemburnya sendiri tetap angka mentah hasil hitungan jam pulang —
 * yang berubah hanya apakah jam itu dibayar. Pulang telat karena mengobrol
 * tidak lagi otomatis terbayar sama dengan lembur yang memang diminta.
 */
export async function putuskanLembur(
  employeeId: string, tanggal: string, setuju: boolean, oleh: string
): Promise<{ ok: boolean; error?: string }> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) {
    return { ok: false, error: 'Tanggal tidak sah.' };
  }
  const { error } = await getSupabaseAdmin()
    .from('attendance')
    .update({
      lembur_disetujui: setuju,
      lembur_disetujui_oleh: setuju ? oleh : null,
      updated_at: new Date().toISOString(),
    })
    .eq('employee_id', employeeId)
    .eq('tanggal', tanggal);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function koreksiAbsensi(
  p: InputKoreksi
): Promise<{ ok: boolean; error?: string }> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(p.tanggal)) {
    return { ok: false, error: 'Tanggal tidak sah.' };
  }
  if (!STATUS_ABSEN.includes(p.status)) {
    return { ok: false, error: 'Status tidak dikenal.' };
  }
  if (!p.catatan || p.catatan.trim().length < 3) {
    // Koreksi tanpa alasan adalah koreksi yang tidak bisa dijelaskan nanti
    // saat karyawan bertanya kenapa gajinya begitu.
    return { ok: false, error: 'Tulis alasan koreksinya — minimal beberapa kata.' };
  }

  const bawaan = DIBAYAR_BAWAAN[p.status];
  const dibayar = bawaan === null ? Boolean(p.dibayar) : bawaan;

  const { error } = await getSupabaseAdmin().from('attendance').upsert(
    {
      employee_id: p.employeeId,
      tanggal: p.tanggal,
      status: p.status,
      dibayar,
      sumber: 'koreksi',
      jam_in: p.jamIn || null,
      jam_out: p.jamOut || null,
      menit_telat: Math.max(Number(p.menitTelat) || 0, 0),
      jam_lembur: Math.max(Number(p.jamLembur) || 0, 0),
      catatan: p.catatan.trim().slice(0, 300),
      dikoreksi_oleh: p.oleh,
      dikoreksi_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'employee_id,tanggal' }
  );
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}
