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

function periodDates(period: string): string[] {
  const [y, m] = period.split('-').map(Number);
  const n = new Date(y, m, 0).getDate();
  const out: string[] = [];
  for (let d = 1; d <= n; d++) out.push(`${period}-${String(d).padStart(2, '0')}`);
  return out;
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
        // Hanya bermakna untuk hari yang tidak dikerjakan. Baris absensi
        // lama (sebelum kolom ini ada) bernilai null; mesin payroll
        // memperlakukannya sebagai tidak dibayar, sama seperti sebelumnya.
        dibayar: (att?.dibayar ?? null) as boolean | null,
      });
    }
    const pe: PayrollEmployee = {
      id: emp.id, nama: emp.nama, basis_bayar: emp.basis_bayar,
      gaji_pokok: emp.gaji_pokok, tunj_jabatan: emp.tunj_jabatan,
      upah_harian: emp.upah_harian, upah_per_jam: emp.upah_per_jam,
    };
    return computePayroll(pe, days, s);
  });
}
