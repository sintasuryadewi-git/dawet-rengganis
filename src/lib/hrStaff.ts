/**
 * Data dashboard karyawan (SERVER-ONLY) — "gaji berjalan" bulan ini.
 *
 * Memakai engine computePayroll yang sama dengan payroll owner, TAPI hanya
 * menghitung hari sampai HARI INI (bukan satu bulan penuh), supaya angka
 * "gaji berjalan" tidak menganggap hari yang belum tiba sebagai Alpha.
 * Dipakai oleh halaman /portal yang sudah ber-gerbang sesi login.
 */
import { getSupabaseAdmin } from './supabaseAdmin';
import { shiftTime, type KodeShift, type StatusAbsen } from './hr';
import {
  computePayroll, DEFAULT_PAYROLL_SETTINGS,
  type DayInput, type PayrollResult, type PayrollSettings, type PayrollEmployee,
} from './payroll';

export function periodWIB(): string {
  return new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 7);
}
export function todayWIB(): string {
  return new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export interface TodaySnapshot {
  tanggal: string;
  scheduled: boolean;
  kode: KodeShift | 'OFF';
  namaShift: string | null;
  shiftIn: string | null;
  shiftOut: string | null;
  status: StatusAbsen | '';
  jamIn: string | null;
  jamOut: string | null;
  menitTelat: number;
  sopDone: number;
  sopTotal: number;
  sopSubmitted: boolean;
  sopApproved: boolean;
}

export interface BonusStatus {
  aktif: boolean;
  amount: number;
  onTrack: boolean;
  reasons: string[]; // alasan bonus BELUM aman (kosong = masih on-track)
}

export interface StaffDashboard {
  employee: { id: string; nama: string; basis: string; cabang: string };
  period: string;
  today: TodaySnapshot;
  payroll: PayrollResult;
  bonus: BonusStatus;
  settings: PayrollSettings;
}

function datesUpToToday(period: string, today: string): string[] {
  const [y, m] = period.split('-').map(Number);
  const n = new Date(y, m, 0).getDate();
  const out: string[] = [];
  for (let d = 1; d <= n; d++) {
    const tgl = `${period}-${String(d).padStart(2, '0')}`;
    if (tgl > today) break;
    out.push(tgl);
  }
  return out;
}

export async function getStaffDashboard(
  employeeId: string,
  period = periodWIB()
): Promise<StaffDashboard | null> {
  const supabaseAdmin = getSupabaseAdmin();
  const today = todayWIB();

  const { data: emp } = await supabaseAdmin
    .from('employees')
    .select('id, nama, basis_bayar, cabang, gaji_pokok, tunj_jabatan, upah_harian, upah_per_jam, aktif')
    .eq('id', employeeId)
    .single();
  if (!emp) return null;

  const start = `${period}-01`;
  const end = `${period}-31`;
  const [{ data: schedules }, { data: attendance }, { data: sopDaily }, { data: sopMaster }, { data: setting }] =
    await Promise.all([
      supabaseAdmin.from('schedules').select('*').eq('employee_id', employeeId).gte('tanggal', start).lte('tanggal', end),
      supabaseAdmin.from('attendance').select('*').eq('employee_id', employeeId).gte('tanggal', start).lte('tanggal', end),
      supabaseAdmin.from('sop_daily').select('*').eq('employee_id', employeeId).gte('tanggal', start).lte('tanggal', end),
      supabaseAdmin.from('sop_master').select('id').eq('aktif', true),
      supabaseAdmin.from('payroll_settings').select('*').eq('id', 1).single(),
    ]);

  const sopCount = (sopMaster || []).length || 6;
  const s: PayrollSettings = {
    ...DEFAULT_PAYROLL_SETTINGS,
    ...(setting || {}),
    lembur_per_jam: DEFAULT_PAYROLL_SETTINGS.lembur_per_jam,
    bpjs_persen_bulanan: DEFAULT_PAYROLL_SETTINGS.bpjs_persen_bulanan,
  };

  const key = (tgl: string) => tgl;
  const schMap = new Map((schedules || []).map((r) => [key(r.tanggal), r]));
  const attMap = new Map((attendance || []).map((r) => [key(r.tanggal), r]));
  const sopMap = new Map((sopDaily || []).map((r) => [key(r.tanggal), r]));

  const days: DayInput[] = [];
  for (const tgl of datesUpToToday(period, today)) {
    const sch = schMap.get(tgl);
    const code = (sch?.kode ?? 'OFF') as KodeShift;
    if (code === 'OFF') continue;
    const st = shiftTime(sch ?? null);
    const att = attMap.get(tgl);
    const sop = sopMap.get(tgl);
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
    });
  }

  const pe: PayrollEmployee = {
    id: emp.id, nama: emp.nama, basis_bayar: emp.basis_bayar,
    gaji_pokok: emp.gaji_pokok, tunj_jabatan: emp.tunj_jabatan,
    upah_harian: emp.upah_harian, upah_per_jam: emp.upah_per_jam,
  };
  const payroll = computePayroll(pe, days, s);

  // Snapshot hari ini
  const schT = schMap.get(today);
  const codeT = (schT?.kode ?? 'OFF') as KodeShift | 'OFF';
  const stT = shiftTime(schT ?? null);
  const attT = attMap.get(today);
  const sopT = sopMap.get(today);
  const sopDoneT = Array.isArray(sopT?.done_item_ids) ? sopT!.done_item_ids.length : 0;
  const todaySnap: TodaySnapshot = {
    tanggal: today,
    scheduled: codeT !== 'OFF',
    kode: codeT,
    namaShift: stT.nama ?? null,
    shiftIn: stT.jamIn,
    shiftOut: stT.jamOut,
    status: (attT?.status ?? '') as StatusAbsen | '',
    jamIn: attT?.jam_in ?? null,
    jamOut: attT?.jam_out ?? null,
    menitTelat: attT?.menit_telat ?? 0,
    sopDone: sopDoneT,
    sopTotal: sopCount,
    sopSubmitted: Boolean(sopT?.submitted),
    sopApproved: Boolean(sopT?.approved),
  };

  // Status bonus disiplin bulan berjalan
  // Alasannya harus persis sama dengan syarat di computePayroll, supaya
  // yang tertulis di layar karyawan tidak pernah berbeda dari yang terjadi
  // di slip. Validasi manager sengaja TIDAK lagi jadi alasan: bonus tidak
  // boleh hangus karena orang lain lupa menekan tombol.
  const reasons: string[] = [];
  if (payroll.telat > 0) reasons.push(`${payroll.telat} hari telat`);
  if (payroll.alpha > 0) reasons.push(`${payroll.alpha} hari alpha`);
  if (payroll.izin > 0) reasons.push(`${payroll.izin} hari izin (tidak dibayar)`);
  const sakitTanpaSurat = Math.max(
    payroll.hariTidakDibayar - payroll.alpha - payroll.izin,
    0
  );
  if (sakitTanpaSurat > 0) reasons.push(`${sakitTanpaSurat} hari sakit tanpa surat dokter`);
  const sopMissDays = payroll.hadir - payroll.sopFullDays;
  if (sopMissDays > 0) reasons.push(`${sopMissDays} hari SOP belum lengkap`);
  const onTrack = s.bonus_disiplin_aktif && reasons.length === 0 && payroll.hadir > 0;
  const bonus: BonusStatus = {
    aktif: s.bonus_disiplin_aktif,
    amount: s.bonus_disiplin,
    onTrack,
    reasons,
  };

  return {
    employee: { id: emp.id, nama: emp.nama, basis: emp.basis_bayar, cabang: emp.cabang },
    period,
    today: todaySnap,
    payroll,
    bonus,
    settings: s,
  };
}
