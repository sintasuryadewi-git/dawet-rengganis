/**
 * Kunci periode payroll — lapisan data SERVER-ONLY.
 *
 * Tabel `payslips` ada sejak awal dan tidak pernah ditulis satu baris pun.
 * Artinya tiap kali halaman payroll dibuka, angkanya dihitung ULANG dari
 * data mentah saat itu juga: SOP yang divalidasi terlambat atau absensi
 * yang dikoreksi mengubah gaji bulan lalu, setelah dibayar.
 *
 * Setelah dikunci, slip jadi potret yang tersimpan. Perubahan data
 * sesudahnya tidak mengubah apa yang sudah dibayar.
 */
import { getSupabaseAdmin } from './supabaseAdmin';
import { computePayrollForPeriod } from './hrPayroll';
import type { PayrollResult } from './payroll';

export interface StatusPeriode {
  periode: string;
  status: 'terbuka' | 'terkunci';
  jumlahKaryawan: number | null;
  totalNetto: number | null;
  dikunciOleh: string | null;
  dikunciAt: string | null;
  dibukaOleh: string | null;
  dibukaAt: string | null;
  alasanBuka: string | null;
}

const KOSONG = (periode: string): StatusPeriode => ({
  periode, status: 'terbuka', jumlahKaryawan: null, totalNetto: null,
  dikunciOleh: null, dikunciAt: null, dibukaOleh: null, dibukaAt: null, alasanBuka: null,
});

export async function getStatusPeriode(periode: string): Promise<StatusPeriode> {
  const { data } = await getSupabaseAdmin()
    .from('payroll_periods').select('*').eq('periode', periode).single();
  if (!data) return KOSONG(periode);
  const d = data as Record<string, unknown>;
  return {
    periode,
    status: (d.status as 'terbuka' | 'terkunci') || 'terbuka',
    jumlahKaryawan: (d.jumlah_karyawan as number) ?? null,
    totalNetto: (d.total_netto as number) ?? null,
    dikunciOleh: (d.dikunci_oleh as string) ?? null,
    dikunciAt: (d.dikunci_at as string) ?? null,
    dibukaOleh: (d.dibuka_oleh as string) ?? null,
    dibukaAt: (d.dibuka_at as string) ?? null,
    alasanBuka: (d.alasan_buka as string) ?? null,
  };
}

/**
 * Slip terkunci untuk satu periode. Dipakai halaman payroll DAN portal
 * karyawan, supaya keduanya membaca potret yang sama — bukan dua hasil
 * hitungan yang bisa berbeda.
 */
export async function getSlipTerkunci(
  periode: string, employeeId?: string
): Promise<Record<string, PayrollResult>> {
  let q = getSupabaseAdmin()
    .from('payslips').select('employee_id, rincian').eq('periode', periode);
  if (employeeId) q = q.eq('employee_id', employeeId);
  const { data } = await q;
  const peta: Record<string, PayrollResult> = {};
  for (const r of (data || []) as { employee_id: string; rincian: PayrollResult }[]) {
    peta[r.employee_id] = r.rincian;
  }
  return peta;
}

const PESAN: Record<string, string> = {
  PERIODE_TIDAK_SAH: 'Periode harus berbentuk YYYY-MM.',
  PERIODE_SUDAH_TERKUNCI: 'Periode ini sudah dikunci. Muat ulang halaman.',
  PERIODE_TIDAK_TERKUNCI: 'Periode ini memang belum terkunci.',
  TIDAK_ADA_SLIP: 'Tidak ada karyawan aktif untuk dihitung di periode ini.',
  ALASAN_WAJIB: 'Tulis alasan membuka kembali periode yang sudah dikunci.',
};

function pesanDari(error: { message?: string }): string {
  const kode = (error.message || '').split(':')[0].trim();
  return PESAN[kode] || error.message || 'Gagal memproses.';
}

export interface HasilKunci {
  ok: boolean;
  error?: string;
  jumlahKaryawan?: number;
  totalNetto?: number;
}

export async function kunciPeriode(periode: string, oleh: string): Promise<HasilKunci> {
  // Dihitung SEKARANG, lalu dibekukan. Inilah satu-satunya saat perhitungan
  // itu menentukan uang yang benar-benar dibayarkan.
  const hasil = await computePayrollForPeriod(periode);
  if (!hasil || hasil.length === 0) {
    return { ok: false, error: PESAN.TIDAK_ADA_SLIP };
  }

  const slip = hasil.map((r) => ({
    employee_id: r.employeeId,
    netto: Math.round(r.netto),
    rincian: r,
  }));

  const { data, error } = await getSupabaseAdmin().rpc('hr_kunci_periode', {
    p_periode: periode, p_oleh: oleh, p_slip: slip,
  });
  if (error) return { ok: false, error: pesanDari(error) };
  const d = (data || {}) as Record<string, number>;
  return { ok: true, jumlahKaryawan: d.jumlah_karyawan, totalNetto: d.total_netto };
}

export async function bukaPeriode(
  periode: string, oleh: string, alasan: string
): Promise<{ ok: boolean; error?: string }> {
  const { error } = await getSupabaseAdmin().rpc('hr_buka_periode', {
    p_periode: periode, p_oleh: oleh, p_alasan: alasan,
  });
  if (error) return { ok: false, error: pesanDari(error) };
  return { ok: true };
}
