/**
 * Komposisi payroll SERVER-ONLY: ambil data satu periode dari Supabase
 * (service role) lalu jalankan engine computePayroll untuk tiap karyawan.
 *
 * Tidak diekspos sebagai endpoint publik di Fase 2 — pemanggilnya harus
 * halaman/route yang sudah ber-gerbang peran (owner/admin). Lihat blueprint.
 */
import { getSupabaseAdmin } from './supabaseAdmin';
import { shiftTime, type KodeShift, type StatusAbsen } from './hr';
import {
  computePayroll, DEFAULT_PAYROLL_SETTINGS,
  type DayInput, type PayrollResult, type PayrollSettings, type PayrollEmployee,
} from './payroll';

/**
 * Jam lokal WIB dari sebuah timestamp, 'HH:MM'. Mengikuti konvensi yang
 * sudah dipakai di repo ini (izin.ts, hrStaff.ts): geser +7 jam lalu baca
 * bagian jamnya, bukan toLocaleTimeString yang bergantung data ICU server.
 */
export function jamWIB(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return null;
  return new Date(t + 7 * 60 * 60 * 1000).toISOString().slice(11, 16);
}

/** Apakah laporan SOP disubmit melewati batas jam. */
export function laporanTelat(
  submittedAt: string | null | undefined,
  batasJam: string | null | undefined
): boolean {
  if (!batasJam || !submittedAt) return false;   // baris lama & tanpa batas: tepat waktu
  const jam = jamWIB(submittedAt);
  return jam !== null && jam > batasJam;
}

function periodDates(period: string): string[] {
  const [y, m] = period.split('-').map(Number);
  const n = new Date(y, m, 0).getDate();
  const out: string[] = [];
  for (let d = 1; d <= n; d++) out.push(`${period}-${String(d).padStart(2, '0')}`);
  return out;
}

/**
 * Bagian bulan yang dibayar untuk karyawan bulanan yang masuk tengah bulan.
 *
 * Sampai sekarang sistem tidak memprorata sama sekali: orang yang masuk
 * tanggal 20 tetap menerima gaji pokok sebulan penuh. Itu merugikan usaha,
 * bukan karyawan — dan cara memproratanya keputusan bisnis, jadi disimpan
 * sebagai pengaturan dengan bawaan 'tidak' (persis perilaku lama).
 */
export function hitungProporsi(
  mode: string | undefined,
  tglMasuk: string | null | undefined,
  period: string,
  hariJadwal: number,
  pembagi: number
): number {
  if (!mode || mode === 'tidak' || !tglMasuk) return 1;
  const [y, m] = period.split('-').map(Number);
  if (!y || !m) return 1;
  const hariBulan = new Date(y, m, 0).getDate();
  const awal = `${period}-01`;
  const akhir = `${period}-${String(hariBulan).padStart(2, '0')}`;
  if (tglMasuk <= awal) return 1;      // sudah bekerja sebelum bulan ini
  if (tglMasuk > akhir) return 0;      // belum masuk sama sekali di bulan ini
  if (mode === 'hari_kalender') {
    const mulai = Number(tglMasuk.slice(8, 10));
    return (hariBulan - mulai + 1) / hariBulan;
  }
  // 'hari_kerja' — dibatasi 1 supaya bulan berjadwal padat tidak membayar
  // lebih dari sebulan penuh.
  return pembagi > 0 ? Math.min(hariJadwal / pembagi, 1) : 1;
}

export async function computePayrollForPeriod(
  period: string,
  cabang?: string
): Promise<PayrollResult[]> {
  const supabaseAdmin = getSupabaseAdmin();
  // 1. Karyawan aktif
  let empQ = supabaseAdmin.from('employees').select('*').eq('aktif', true);
  if (cabang) empQ = empQ.eq('cabang', cabang);
  const { data: employees } = await empQ;
  if (!employees || employees.length === 0) return [];
  const empIds = employees.map((e) => e.id);

  const start = `${period}-01`;
  const end = `${period}-31`;

  // 2. Jadwal, absensi, SOP harian untuk periode
  const [{ data: schedules }, { data: attendance }, { data: sopDaily }, { data: sopMaster }, { data: setting }] =
    await Promise.all([
      supabaseAdmin.from('schedules').select('*').in('employee_id', empIds).gte('tanggal', start).lte('tanggal', end),
      supabaseAdmin.from('attendance').select('*').in('employee_id', empIds).gte('tanggal', start).lte('tanggal', end),
      supabaseAdmin.from('sop_daily').select('*').in('employee_id', empIds).gte('tanggal', start).lte('tanggal', end),
      supabaseAdmin.from('sop_master').select('id').eq('aktif', true),
      supabaseAdmin.from('payroll_settings').select('*').eq('id', 1).single(),
    ]);

  const sopCount = (sopMaster || []).length || 6;
  // Sebelumnya lembur_per_jam dan bpjs_persen_bulanan ditimpa balik ke nilai
  // bawaan di sini, karena kolomnya memang belum ada di payroll_settings —
  // dua dari sebelas parameter uang jadi tidak bisa diubah sama sekali.
  // Kolomnya ditambahkan di hr_izin_cuti_schema.sql, jadi penimpaan itu
  // tidak diperlukan lagi. Nilai bawaan tetap dipakai bila barisnya kosong.
  const s: PayrollSettings = {
    ...DEFAULT_PAYROLL_SETTINGS,
    ...Object.fromEntries(
      Object.entries(setting || {}).filter(([, v]) => v !== null && v !== undefined)
    ),
  };

  const key = (emp: string, tgl: string) => `${emp}|${tgl}`;
  const schMap = new Map((schedules || []).map((r) => [key(r.employee_id, r.tanggal), r]));
  const attMap = new Map((attendance || []).map((r) => [key(r.employee_id, r.tanggal), r]));
  const sopMap = new Map((sopDaily || []).map((r) => [key(r.employee_id, r.tanggal), r]));
  const dates = periodDates(period);

  return employees.map((emp) => {
    const days: DayInput[] = [];
    for (const tgl of dates) {
      const sch = schMap.get(key(emp.id, tgl));
      const code = (sch?.kode ?? 'OFF') as KodeShift;
      if (code === 'OFF') continue;
      const st = shiftTime(sch ?? null);
      const att = attMap.get(key(emp.id, tgl));
      const sop = sopMap.get(key(emp.id, tgl));
      const doneCount = Array.isArray(sop?.done_item_ids) ? sop!.done_item_ids.length : 0;
      days.push({
        code,
        shiftIn: st.jamIn || '08:00',
        shiftOut: st.jamOut || '16:00',
        status: (att?.status ?? '') as StatusAbsen | '',
        jamIn: att?.jam_in ?? null,
        jamOut: att?.jam_out ?? null,
        menitTelat: att?.menit_telat ?? 0,
        jamLembur: Number(att?.jam_lembur ?? 0),
        sopMiss: Math.max(sopCount - doneCount, 0),
        approved: Boolean(sop?.approved),
        laporanTelat: laporanTelat(sop?.submitted_at, s.sop_batas_jam),
        // Hanya bermakna untuk hari yang tidak dikerjakan. Baris absensi
        // lama (sebelum kolom ini ada) bernilai null; mesin payroll
        // memperlakukannya sebagai tidak dibayar, sama seperti sebelumnya.
        dibayar: (att?.dibayar ?? null) as boolean | null,
        tanggal: tgl,
        // Baris lama tidak punya penanda ini. Dibaca sebagai `undefined`,
        // yang di mesin payroll berarti "dianggap disetujui" — supaya gaji
        // yang sudah dibayar tidak berubah angkanya setelah fitur ini ada.
        lemburDisetujui: att?.lembur_disetujui === undefined
          ? undefined
          : Boolean(att.lembur_disetujui),
      });
    }
    const hariJadwal = days.filter((d) => d.code !== 'OFF').length;
    const pe: PayrollEmployee = {
      id: emp.id, nama: emp.nama, basis_bayar: emp.basis_bayar,
      gaji_pokok: emp.gaji_pokok, tunj_jabatan: emp.tunj_jabatan,
      upah_harian: emp.upah_harian, upah_per_jam: emp.upah_per_jam,
      // Kolom baru; pada baris lama bernilai undefined, yang di mesin
      // payroll berarti "ikut pengaturan global" — persis perilaku lama.
      tunj_kinerja_maks: emp.tunj_kinerja_maks ?? null,
      tunj_makan_harian: emp.tunj_makan_harian ?? null,
      tunj_transport_harian: emp.tunj_transport_harian ?? null,
      bonus_disiplin: emp.bonus_disiplin ?? null,
      proporsi: hitungProporsi(
        s.proration_mode, emp.tgl_masuk, period, hariJadwal, s.pembagi_upah_harian
      ),
    };
    return computePayroll(pe, days, s);
  });
}
