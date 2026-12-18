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
   * Cara bonus disiplin dinilai.
   *   'bulanan'  — satu syarat untuk sebulan penuh; satu pelanggaran
   *                menghanguskan seluruh bonus (perilaku sejak awal)
   *   'mingguan' — bonus dipecah per minggu kerja dan dinilai per minggu,
   *                sehingga papan kembali bersih setiap Senin
   */
  bonus_mode?: 'bulanan' | 'mingguan' | 'pilar';
  /**
   * Mode pilar: berapa KALI telat yang masih dimaafkan dalam satu MINGGU.
   * Jatahnya mingguan, bukan bulanan: tiga kali telat dalam sebulan yang
   * tersebar di tiga minggu berbeda adalah pola yang berbeda dari tiga
   * kali telat di minggu yang sama, dan jatah bulanan tidak bisa
   * membedakan keduanya.
   *
   * Hari dengan telat di bawah toleransi harian tidak berstatus Telat
   * sama sekali, jadi tidak memakan jatah ini.
   */
  telat_jatah_mingguan?: number;
  /**
   * Mode pilar: telat yang melewati jatah mingguan atau batas menit
   * menghanguskan SELURUH bonus, bukan hanya bagian absensi.
   *
   * Keduanya masuk akal dan ini keputusan bisnis, bukan keputusan kode:
   * true berarti bonus penuh hanya untuk yang benar-benar tertib
   * datangnya; false berarti bagian laporan tetap bisa dikejar sampai
   * akhir bulan meski absensinya sudah lewat.
   */
  telat_hanguskan_semua?: boolean;
  /**
   * Mode pilar: menit telat yang masih dimaafkan dalam satu hari. Sekali
   * lewat angka ini, pilar absensi hangus walau jatah bulanannya belum
   * habis — datang satu jam terlambat bukan hal yang sama dengan telat
   * tujuh menit, meski dua-duanya "satu kali telat".
   */
  telat_maks_menit?: number;
  /**
   * Mode pilar: berapa HARI laporan yang masih dimaafkan sebulan — SOP
   * tidak lengkap atau telat submit. Bawaan 0 (tanpa toleransi).
   *
   * Dipisahkan dari jatah telat supaya dua sisi disiplin bisa dibuat
   * sama ketatnya, atau sengaja berbeda. Tanpa parameter ini, absensi
   * punya jatah sementara satu item SOP terlewat langsung menghanguskan
   * separuh bonus — asimetri yang sulit dijelaskan ke orangnya.
   */
  sop_jatah_bulanan?: number;
  /**
   * Hanya untuk mode mingguan: persen bonus minggu itu menurut JUMLAH HARI
   * tidak tertib di minggu tersebut. Indeks 0 = nol hari, indeks 1 = satu
   * hari, dan seterusnya; jumlah hari di atas panjang array memakai nilai
   * terakhir. [100, 60, 30, 0] berarti satu hari buruk menyisakan 60%.
   *
   * Tanpa jenjang di tengah, bonus berubah jadi tebing: telat enam menit
   * dan telat sejam sama-sama menghanguskan semuanya, lalu sisa minggu itu
   * tidak lagi punya alasan untuk tepat waktu.
   */
  bonus_tingkat?: number[];
  /** Batas jam submit laporan SOP, 'HH:MM'. Kosong = tidak dinilai. */
  sop_batas_jam?: string | null;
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
  /**
   * Komponen tunjangan & bonus per karyawan. `null`/`undefined` berarti
   * "ikut pengaturan global" — sampai sekarang nilainya hanya ada di
   * payroll_settings, jadi satu angka berlaku untuk semua orang sekaligus:
   * tunjangan kinerja yang pas untuk staf kedai juga menempel ke orang
   * dengan gaji pokok tiga kali lipat.
   */
  tunj_kinerja_maks?: number | null;
  tunj_makan_harian?: number | null;
  tunj_transport_harian?: number | null;
  bonus_disiplin?: number | null;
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
  /** Laporan SOP hari itu disubmit melewati batas jam. */
  laporanTelat?: boolean;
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
  /** Hari ini dihitung tidak tertib untuk penilaian bonus. */
  tidakTertib: boolean;
  /** Sebabnya, untuk ditampilkan apa adanya ke karyawan. */
  sebabTidakTertib: string[];
}

/**
 * Satu pilar bonus — dipakai mode pilar. Bonus dibagi ke dua sisi disiplin
 * yang dinilai TERPISAH, jadi gagal di satu sisi tidak menghapus yang lain.
 */
export interface BarisPilar {
  nama: 'Absensi' | 'Laporan SOP';
  aman: boolean;
  jatah: number;
  bonus: number;
  /** Kenapa pilar ini tidak aman; kosong berarti aman. */
  sebab: string[];
}

/** Satu minggu kerja dalam penilaian bonus — dipakai mode mingguan. */
export interface BarisMinggu {
  /** Tanggal Senin minggu itu, 'YYYY-MM-DD'. */
  mulai: string;
  hariKerja: number;
  hariTidakTertib: number;
  /** Hari berstatus telat di minggu ini — dipakai jatah telat mingguan. */
  telat: number;
  persen: number;
  bonus: number;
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
  /** Bonus penuh sebelum penilaian — untuk menampilkan "dari sekian". */
  bonusMaks: number;
  /** Rincian per minggu (kosong di luar mode mingguan). */
  bonusRincian: BarisMinggu[];
  /** Rincian per pilar (kosong di luar mode pilar). */
  bonusPilar: BarisPilar[];
  /** Hari yang berstatus telat melewati batas menit — mode pilar. */
  telatLewatBatas: number;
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

/**
 * Tanggal Senin dari minggu yang memuat `tanggal` ('YYYY-MM-DD').
 * Dipakai untuk mengelompokkan hari kerja ke dalam minggu penilaian bonus.
 */
export function seninMinggu(tanggal: string): string {
  const [y, m, d] = tanggal.split('-').map(Number);
  if (!y || !m || !d) return tanggal;
  const t = new Date(Date.UTC(y, m - 1, d));
  // getUTCDay(): 0 Minggu .. 6 Sabtu. Minggu dianggap akhir pekan, jadi
  // mundur 6 hari, bukan 0 — kalau tidak, hari Minggu jadi awal minggunya
  // sendiri dan terpisah dari enam hari kerja sebelumnya.
  const geser = (t.getUTCDay() + 6) % 7;
  t.setUTCDate(t.getUTCDate() - geser);
  return t.toISOString().slice(0, 10);
}

/** Persen bonus untuk sejumlah hari tidak tertib, menurut jenjang. */
export function persenTingkat(tingkat: number[] | undefined, hariBuruk: number): number {
  const t = (tingkat && tingkat.length > 0) ? tingkat : [100, 0];
  const i = Math.min(Math.max(hariBuruk, 0), t.length - 1);
  const v = t[i];
  return Number.isFinite(v) ? Math.min(Math.max(v, 0), 100) : 0;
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
  let hariDinilai = 0;
  let telatLewatBatas = 0;
  let laporanTelatTotal = 0;
  const minggu = new Map<string, BarisMinggu>();
  const batasLembur = s.lembur_maks_jam_harian ?? 0;
  const rincian: BarisHari[] = [];
  // Nilai efektif: angka karyawan bila diisi, kalau tidak ikut global.
  // 0 adalah nilai yang sah (mis. tanpa uang transport), jadi yang diuji
  // null/undefined, bukan falsy — `|| s.x` akan menelan nol.
  const pilih = (a: number | null | undefined, b: number): number =>
    (a === null || a === undefined) ? b : a;
  const tkMaksEff       = pilih(emp.tunj_kinerja_maks, s.tunj_kinerja_maks || 0);
  const makanHarianEff  = pilih(emp.tunj_makan_harian, s.tunj_makan_harian || 0);
  const transHarianEff  = pilih(emp.tunj_transport_harian, s.tunj_transport_harian || 0);
  const bonusPenuhEff   = pilih(emp.bonus_disiplin, s.bonus_disiplin || 0);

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
    // Hari "tidak tertib" — dasar penilaian bonus. Dihitung PER HARI, bukan
    // per jenis pelanggaran: derajat keburukan sudah ditangani erosi
    // tunjangan kinerja yang berjalan per menit dan per item, jadi menghitung
    // telat dan SOP di hari yang sama sebagai dua pelanggaran akan menghukum
    // satu hari buruk dua kali.
    const sebab: string[] = [];
    if (bekerja) {
      if (st === 'Telat') {
        sebab.push('telat');
        const batas = s.telat_maks_menit ?? 0;
        if (batas > 0 && (d.menitTelat || 0) > batas) telatLewatBatas++;
      }
      if ((d.sopMiss || 0) > 0) sebab.push('SOP belum lengkap');
      if (d.laporanTelat) { sebab.push('laporan telat submit'); laporanTelatTotal++; }
    } else if (!dibayarHariIni) {
      sebab.push(`${st.toLowerCase()} tidak dibayar`);
    }
    // Cuti, sakit bersurat, dan libur tidak pernah menghitung tidak tertib:
    // cuti adalah hak, bukan pelanggaran.
    const tidakTertib = sebab.length > 0;
    if (bekerja || !dibayarHariIni) {
      hariDinilai++;
      const mg = seninMinggu(d.tanggal || '');
      const w = minggu.get(mg)
        || { mulai: mg, hariKerja: 0, hariTidakTertib: 0, telat: 0, persen: 0, bonus: 0 };
      w.hariKerja++;
      if (tidakTertib) w.hariTidakTertib++;
      if (st === 'Telat') w.telat++;
      minggu.set(mg, w);
    }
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
      tidakTertib,
      sebabTidakTertib: sebab,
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
  const tunjMakan = hariMasuk * makanHarianEff;
  const tunjTransport = hariMasuk * transHarianEff;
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
  const tkMaks = tkMaksEff;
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

  // Mode mingguan: bonus penuh dibagi ke tiap minggu sebanding hari yang
  // dinilai di minggu itu, lalu tiap minggu dinilai sendiri. Akibatnya satu
  // hari buruk di minggu pertama tidak lagi mematikan insentif untuk sisa
  // bulan — papan kembali bersih tiap Senin.
  //
  // Hari cuti, sakit bersurat, dan libur tidak masuk penyebut, jadi
  // mengambil cuti memindahkan bobot bonus ke minggu lain, bukan
  // menghanguskannya.
  const bonusRincian: BarisMinggu[] = [];
  const bonusPilar: BarisPilar[] = [];
  let bonusDisiplin = 0;
  if (!s.bonus_disiplin_aktif || hariMasuk === 0) {
    bonusDisiplin = 0;
  } else if (s.bonus_mode === 'mingguan') {
    const urut = Array.from(minggu.values()).sort((a, b) => a.mulai.localeCompare(b.mulai));
    let sisa = bonusPenuhEff;
    urut.forEach((w, i) => {
      const porsi = hariDinilai > 0 ? w.hariKerja / hariDinilai : 0;
      // Minggu terakhir mengambil sisa supaya penjumlahan selalu persis
      // sama dengan bonus penuh, tanpa rupiah hilang karena pembulatan.
      const jatah = i === urut.length - 1 ? sisa : Math.round(bonusPenuhEff * porsi);
      sisa -= jatah;
      w.persen = persenTingkat(s.bonus_tingkat, w.hariTidakTertib);
      w.bonus = Math.round(jatah * w.persen / 100);
      bonusDisiplin += w.bonus;
      bonusRincian.push(w);
    });
  } else if (s.bonus_mode === 'pilar') {
    // Bonus dibagi dua sisi disiplin yang dinilai TERPISAH. Gagal di
    // absensi tidak menghapus bagian laporan, jadi selalu ada separuh
    // yang masih bisa dikejar sampai akhir bulan.
    //
    // Pembagian dibuat lewat sisa supaya dua bagian selalu berjumlah
    // persis bonus penuh, juga ketika angkanya ganjil.
    const bagianAbsensi = Math.round(bonusPenuhEff / 2);
    const bagianSop = bonusPenuhEff - bagianAbsensi;

    const jatahTelat = s.telat_jatah_mingguan ?? 0;
    const batasMenit = s.telat_maks_menit ?? 0;
    const sebabAbsensi: string[] = [];

    // Jatah telat dinilai PER MINGGU. Tiga telat yang tersebar di tiga
    // minggu adalah pola yang berbeda dari tiga telat di minggu yang
    // sama, dan jatah bulanan tidak bisa membedakan keduanya.
    const mingguLewat = Array.from(minggu.values())
      .filter((w) => w.telat > jatahTelat)
      .sort((a, b) => a.mulai.localeCompare(b.mulai));
    if (mingguLewat.length > 0) {
      const d = mingguLewat
        .map((w) => `minggu ${w.mulai.slice(5)} ${w.telat}x`)
        .join(', ');
      sebabAbsensi.push(`telat melewati jatah ${jatahTelat}x/minggu — ${d}`);
    }
    if (telatLewatBatas > 0) {
      sebabAbsensi.push(`${telatLewatBatas} hari telat lebih dari ${batasMenit} menit`);
    }
    // Pelanggaran yang menyangkut cara datang — bukan hari yang tidak
    // dikerjakan. Dipisah karena efeknya bisa berbeda: lihat
    // telat_hanguskan_semua di bawah.
    const telatMelanggar = sebabAbsensi.length > 0;

    // Keputusan lama yang tidak berubah: izin, alpha, dan sakit tanpa
    // surat menghapus bonus. Cuti dan sakit bersurat tidak.
    if (hariTidakDibayar > 0) {
      sebabAbsensi.push(`${hariTidakDibayar} hari tidak dibayar`);
    }

    // Izin TIDAK menyentuh pilar laporan: tidak masuk kerja bukan
    // kelalaian mengisi SOP, dan sudah dihitung di pilar absensi.
    const jatahSop = s.sop_jatah_bulanan ?? 0;
    const sebabSop: string[] = [];
    const sopMissDays = hariMasuk - sopFullDays;
    const pelanggaranLaporan = sopMissDays + laporanTelatTotal;
    if (pelanggaranLaporan > jatahSop) {
      if (sopMissDays > 0) sebabSop.push(`${sopMissDays} hari SOP belum lengkap`);
      if (laporanTelatTotal > 0) sebabSop.push(`${laporanTelatTotal}x laporan telat submit`);
      if (jatahSop > 0) sebabSop.push(`jatah ${jatahSop} hari terlampaui`);
    }

    // Telat yang melewati jatah mingguan atau batas menit bisa
    // menghanguskan seluruh bonus, bukan hanya bagian absensi — bonus
    // penuh hanya untuk yang benar-benar tertib datangnya.
    const hangusSemua = telatMelanggar && (s.telat_hanguskan_semua ?? false);
    if (hangusSemua) {
      sebabSop.push('ikut hangus karena telat melewati jatah');
    }

    const absensiAman = sebabAbsensi.length === 0;
    const sopAman = sebabSop.length === 0;
    const pilar: BarisPilar[] = [
      { nama: 'Absensi', aman: absensiAman, jatah: bagianAbsensi,
        bonus: absensiAman ? bagianAbsensi : 0, sebab: sebabAbsensi },
      { nama: 'Laporan SOP', aman: sopAman, jatah: bagianSop,
        bonus: sopAman ? bagianSop : 0, sebab: sebabSop },
    ];
    bonusPilar.push(...pilar);
    bonusDisiplin = pilar.reduce((a, p) => a + p.bonus, 0);
  } else {
    bonusDisiplin = onTrack ? bonusPenuhEff : 0;
  }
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
    bonusMaks: s.bonus_disiplin_aktif ? bonusPenuhEff : 0,
    bonusRincian, bonusPilar, telatLewatBatas,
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
  // Bawaan sengaja mode lama: menyalakan mode mingguan adalah keputusan
  // bisnis, dan gaji periode yang sudah dihitung tidak boleh berubah
  // angkanya hanya karena fiturnya ada.
  bonus_mode: 'bulanan',
  bonus_tingkat: [100, 60, 30, 0],
  sop_batas_jam: null,
  telat_jatah_mingguan: 1,
  telat_maks_menit: 15,
  telat_hanguskan_semua: true,
  sop_jatah_bulanan: 0,
};
