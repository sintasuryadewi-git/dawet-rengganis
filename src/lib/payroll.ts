/**
 * Engine Payroll SIAP — desain AMAN.
 *
 * Prinsip: UPAH DASAR DILINDUNGI. Keterlambatan & SOP yang belum beres
 * hanya mengikis "Tunjangan Kinerja" variabel di ATAS upah dasar, tidak
 * pernah memotong gaji pokok/harian/per-jam. Mendukung 3 basis bayar
 * (Bulanan, Harian, Per Jam) dan shift event.
 *
 * Fungsi ini MURNI (tanpa I/O) agar mudah diuji dan dipakai di server.
 * Data per-hari sudah diambil pemanggil (lihat hrPayroll.ts).
 */
import { toMinutes, type BasisBayar, type KodeShift, type StatusAbsen } from './hr';

export interface PayrollSettings {
  toleransi_telat: number;
  pengurang_kinerja_per_menit: number;
  pengurang_sop_per_item: number;
  tunj_kinerja_maks: number;
  bonus_disiplin: number;
  bonus_disiplin_aktif: boolean;
  tunj_makan_harian: number;
  tunj_transport_harian: number;
  pembagi_upah_harian: number;
  lembur_per_jam: number;        // tarif lembur per jam (flat)
  bpjs_persen_bulanan: number;
  /** Batas jam lembur yang dibayar per hari. 0 = tanpa batas. */
  lembur_maks_jam_harian?: number;
  /**
   * Cara memperlakukan karyawan bulanan yang masuk/berhenti tengah bulan.
   *   'tidak'         — gaji pokok sebulan penuh (perilaku sejak awal)
   *   'hari_kerja'    — sebanding hari kerja terjadwal
   *   'hari_kalender' — sebanding hari kalender sejak tanggal masuk
   */
  proration_mode?: 'tidak' | 'hari_kerja' | 'hari_kalender';   // % porsi karyawan (hanya basis Bulanan)
}

export interface PayrollEmployee {
  id: string;
  nama: string;
  basis_bayar: BasisBayar;
  gaji_pokok: number;
  tunj_jabatan: number;
  /**
   * Bagian bulan yang dibayar, 0..1. Default 1 (sebulan penuh).
   *
   * Dipakai untuk karyawan bulanan yang masuk atau berhenti di tengah bulan.
   * Dihitung oleh pemanggil, bukan di sini, karena perlu tanggal masuk dan
   * panjang bulan — mesin ini sengaja tidak tahu kalender.
   */
  proporsi?: number;
  upah_harian: number;
  upah_per_jam: number;
}

export interface DayInput {
  code: KodeShift;            // 'OFF' dilewati
  shiftIn: string;           // HH:MM (jam masuk shift terjadwal)
  shiftOut: string;          // HH:MM
  status: StatusAbsen | '';  // '' dianggap Alpha
  jamIn: string | null;
  jamOut: string | null;
  menitTelat: number;        // menit telat aktual (belum dikurangi toleransi)
  jamLembur: number;
  sopMiss: number;           // jumlah item SOP belum tercentang hari itu
  approved: boolean;         // tervalidasi manager
  /**
   * Khusus hari yang TIDAK dikerjakan (Izin/Sakit/Cuti). true = hari itu
   * tetap dibayar. Diisi saat owner menyetujui pengajuan:
   *   Cuti disetujui ....... true
   *   Sakit + surat dokter . true
   *   Sakit tanpa surat .... false
   *   Izin ................. false
   * Hari Alpha tidak pernah dibayar, jadi nilainya diabaikan.
   */
  dibayar?: boolean | null;
  /** Tanggal hari ini, untuk rincian di slip. */
  tanggal?: string;
  /**
   * Lembur hanya dibayar bila disetujui. jamLembur tetap angka mentah dari
   * jam pulang; tanpa persetujuan, pulang telat karena mengobrol akan
   * terbayar sama dengan lembur yang memang diminta.
   */
  lemburDisetujui?: boolean;
}

/** Satu baris di rincian slip gaji — menjawab "kenapa gaji saya segini". */
export interface BarisHari {
  tanggal: string;
  kode: string;
  status: string;
  dibayar: boolean;
  menitTelatDihitung: number;
  sopMiss: number;
  jamLembur: number;
  lemburDibayar: boolean;
  catatan: string;
}

export interface PayrollResult {
  employeeId: string;
  nama: string;
  basis: BasisBayar;
  hariJadwal: number; hadir: number; telat: number; alpha: number;
  izin: number; sakit: number; cuti: number; libur: number;
  /** Hari terjadwal yang tidak dikerjakan DAN tidak dibayar (izin, sakit tanpa surat, alpha). */
  hariTidakDibayar: number;
  /** Hari terjadwal yang tidak dikerjakan tapi tetap dibayar (cuti, sakit bersurat, libur). */
  hariDibayarTanpaKerja: number;
  /** Jam lembur yang tercatat tapi belum disetujui, jadi tidak dibayar. */
  lemburBelumDisetujui: number;
  /** Rincian per hari, untuk ditampilkan di slip. */
  rincian: BarisHari[];
  totalTelatMenit: number; totalLembur: number; totalJamKerja: number;
  sopMissTotal: number; sopFullDays: number; approvedDays: number;
  // Upah dasar (dilindungi)
  gajiPokok: number; tunjJabatan: number; tunjMakan: number; tunjTransport: number;
  upahHarianTotal: number; upahJamTotal: number; lembur: number;
  penyesuaianAlpha: number; upahDasar: number;
  // Variabel (kinerja)
  tkMaks: number; erosiTelat: number; erosiSOP: number;
  tunjKinerja: number; bonusDisiplin: number; komponenVariabel: number;
  // Total
  bruto: number; bpjs: number; netto: number;
}

function hoursBetween(a: string, b: string): number {
  const x = toMinutes(a), y0 = toMinutes(b);
  if (x === null || y0 === null) return 0;
  let y = y0;
  if (y < x) y += 1440; // lewat tengah malam
  return (y - x) / 60;
}

export function computePayroll(
  emp: PayrollEmployee,
  days: DayInput[],
  s: PayrollSettings
): PayrollResult {
  const basis = emp.basis_bayar || 'Bulanan';
  let hariJadwal = 0, hadir = 0, telat = 0, alpha = 0, izin = 0, sakit = 0, cuti = 0, libur = 0;
  let totalTelatMenit = 0, totalLembur = 0, totalJamKerja = 0;
  let sopMissTotal = 0, sopFullDays = 0, approvedDays = 0;
  let hariTidakDibayar = 0, hariDibayarTanpaKerja = 0, jamDibayarTanpaKerja = 0;
  let lemburBelumDisetujui = 0;
  const batasLembur = s.lembur_maks_jam_harian ?? 0;
  const rincian: BarisHari[] = [];

  for (const d of days) {
    if (d.code === 'OFF') continue;
    hariJadwal++;
    const st = d.status || 'Alpha';
    const bekerja = st === 'Hadir' || st === 'Telat';

    if (st === 'Hadir') hadir++;
    else if (st === 'Telat') { hadir++; telat++; totalTelatMenit += Math.max((d.menitTelat || 0) - s.toleransi_telat, 0); }
    else if (st === 'Izin') izin++;
    else if (st === 'Sakit') sakit++;
    else if (st === 'Cuti') cuti++;
    else if (st === 'Libur') libur++;
    else alpha++;

    let menitTelatDihitung = 0;
    let lemburDibayarHariIni = 0;

    if (bekerja) {
      const jk = (d.jamIn && d.jamOut) ? hoursBetween(d.jamIn, d.jamOut) : hoursBetween(d.shiftIn, d.shiftOut);
      totalJamKerja += jk;
      menitTelatDihitung = st === 'Telat'
        ? Math.max((d.menitTelat || 0) - s.toleransi_telat, 0)
        : 0;

      // Lembur dibayar hanya bila disetujui, dan tidak melebihi batas harian.
      // Baris absensi lama tidak punya penanda ini; supaya gaji yang sudah
      // dibayar tidak berubah, `undefined` diperlakukan sebagai disetujui.
      const mentah = d.jamLembur || 0;
      const disetujui = d.lemburDisetujui === undefined ? true : d.lemburDisetujui;
      if (disetujui) {
        lemburDibayarHariIni = batasLembur > 0 ? Math.min(mentah, batasLembur) : mentah;
        totalLembur += lemburDibayarHariIni;
        lemburBelumDisetujui += Math.max(mentah - lemburDibayarHariIni, 0);
      } else {
        lemburBelumDisetujui += mentah;
      }
      // SOP hanya dinilai pada hari yang BENAR-BENAR dikerjakan. Sebelumnya
      // erosi SOP berjalan di semua hari terjadwal, jadi satu hari sakit
      // dihitung melewatkan seluruh item SOP — dihukum karena tidak
      // mengerjakan SOP di hari dia tidak masuk.
      sopMissTotal += d.sopMiss || 0;
      if ((d.sopMiss || 0) === 0) sopFullDays++;
      if (d.approved) approvedDays++;
    } else if (st === 'Libur' || d.dibayar === true) {
      // Cuti, sakit bersurat, dan hari yang dinyatakan libur: tetap dibayar.
      hariDibayarTanpaKerja++;
      jamDibayarTanpaKerja += hoursBetween(d.shiftIn, d.shiftOut);
    } else {
      // Izin, sakit tanpa surat, dan alpha: tidak dibayar.
      hariTidakDibayar++;
    }

    const dibayarHariIni = bekerja || st === 'Libur' || d.dibayar === true;
    rincian.push({
      tanggal: d.tanggal || '',
      kode: d.code,
      status: st,
      dibayar: dibayarHariIni,
      menitTelatDihitung,
      sopMiss: bekerja ? (d.sopMiss || 0) : 0,
      jamLembur: lemburDibayarHariIni,
      lemburDibayar: lemburDibayarHariIni > 0,
      catatan: bekerja
        ? ''
        : dibayarHariIni
          ? `${st} — dibayar`
          : `${st} — tidak dibayar`,
    });
  }

  const hariMasuk = hadir; // termasuk telat
  // Upah harian tetap dihitung dari gaji pokok PENUH, bukan yang sudah
  // diprorata: itu nilai sehari menurut kontraknya. Proporsi mengecilkan
  // basisnya, bukan harga satu harinya.
  const upahHarianUnit = (emp.gaji_pokok || 0) / s.pembagi_upah_harian;
  const proporsi = emp.proporsi === undefined
    ? 1
    : Math.min(Math.max(emp.proporsi, 0), 1);
  const lembur = Math.round(totalLembur * s.lembur_per_jam);

  // ===== Upah Dasar (dilindungi) =====
  let gajiPokok = 0, tunjJabatan = 0, upahHarianTotal = 0, upahJamTotal = 0, penyesuaianAlpha = 0;
  const tunjMakan = hariMasuk * s.tunj_makan_harian;
  const tunjTransport = hariMasuk * s.tunj_transport_harian;
  if (basis === 'Bulanan') {
    gajiPokok = Math.round((emp.gaji_pokok || 0) * proporsi);
    tunjJabatan = Math.round((emp.tunj_jabatan || 0) * proporsi);
    // no-work-no-pay (bukan denda) — HANYA untuk hari yang tidak dibayar.
    // Cuti dan sakit bersurat tidak dipotong di sini.
    penyesuaianAlpha = Math.round(hariTidakDibayar * upahHarianUnit);
  } else if (basis === 'Harian') {
    upahHarianTotal = (hariMasuk + hariDibayarTanpaKerja) * (emp.upah_harian || 0);
  } else { // Per Jam
    upahJamTotal = Math.round((totalJamKerja + jamDibayarTanpaKerja) * (emp.upah_per_jam || 0));
  }
  const upahDasar = gajiPokok + tunjJabatan + upahHarianTotal + upahJamTotal + tunjMakan + tunjTransport + lembur - penyesuaianAlpha;

  // ===== Komponen Variabel (Tunjangan Kinerja) =====
  const tkMaks = s.tunj_kinerja_maks || 0;
  const erosiTelat = totalTelatMenit * s.pengurang_kinerja_per_menit;
  const erosiSOP = sopMissTotal * s.pengurang_sop_per_item;
  const tunjKinerja = Math.max(0, tkMaks - erosiTelat - erosiSOP);
  // Bonus disiplin. Dua perubahan dari versi sebelumnya:
  //
  // 1. approvedDays KELUAR dari syarat. Sebelumnya bonus menuntut manager
  //    memvalidasi SOP di setiap hari terjadwal — satu hari terlewat
  //    divalidasi dan bonus karyawan hangus, karena kelalaian orang lain.
  // 2. Yang menghanguskan bonus adalah hari TIDAK DIBAYAR, bukan alpha saja:
  //    izin dan sakit tanpa surat ikut, cuti dan sakit bersurat tidak.
  //
  // sopFullDays kini dibandingkan dengan hari yang dikerjakan, bukan hari
  // terjadwal — hari cuti tidak punya SOP untuk dinilai.
  const onTrack = telat === 0 && hariTidakDibayar === 0 && hariMasuk > 0
    && sopFullDays === hariMasuk;
  const bonusDisiplin = (s.bonus_disiplin_aktif && onTrack) ? s.bonus_disiplin : 0;
  const komponenVariabel = tunjKinerja + bonusDisiplin;

  const bruto = upahDasar + komponenVariabel;
  const bpjs = basis === 'Bulanan' ? Math.round((gajiPokok + tunjJabatan) * (s.bpjs_persen_bulanan || 0) / 100) : 0;
  const netto = bruto - bpjs;

  return {
    employeeId: emp.id, nama: emp.nama, basis,
    hariJadwal, hadir, telat, alpha, izin, sakit, cuti, libur,
    hariTidakDibayar, hariDibayarTanpaKerja,
    lemburBelumDisetujui, rincian,
    totalTelatMenit, totalLembur, totalJamKerja,
    sopMissTotal, sopFullDays, approvedDays,
    gajiPokok, tunjJabatan, tunjMakan, tunjTransport, upahHarianTotal, upahJamTotal, lembur,
    penyesuaianAlpha, upahDasar,
    tkMaks, erosiTelat, erosiSOP, tunjKinerja, bonusDisiplin, komponenVariabel,
    bruto, bpjs, netto,
  };
}

/** Pengaturan default (dipakai bila baris payroll_settings belum ada). */
export const DEFAULT_PAYROLL_SETTINGS: PayrollSettings = {
  toleransi_telat: 5,
  pengurang_kinerja_per_menit: 1000,
  pengurang_sop_per_item: 2000,
  tunj_kinerja_maks: 300000,
  bonus_disiplin: 150000,
  bonus_disiplin_aktif: true,
  tunj_makan_harian: 20000,
  tunj_transport_harian: 15000,
  pembagi_upah_harian: 26,
  lembur_per_jam: 15000,
  bpjs_persen_bulanan: 4,
  proration_mode: 'tidak',
  lembur_maks_jam_harian: 4,
};
