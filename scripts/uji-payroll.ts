/**
 * Uji perhitungan payroll — kasus dengan jawaban yang sudah diketahui.
 *
 *   npm run uji:payroll
 *
 * Perhitungan gaji adalah bagian kode paling berisiko di seluruh sistem dan
 * sampai sekarang satu-satunya yang tidak diuji. Tiap kasus di bawah punya
 * jawaban yang dihitung tangan lebih dulu, jadi kalau angkanya bergeser,
 * yang gagal adalah kodenya — bukan tafsir atas kodenya.
 *
 * Jalankan setiap kali menyentuh payroll.ts atau hrPayroll.ts.
 */
import {
  computePayroll, DEFAULT_PAYROLL_SETTINGS,
  type DayInput, type PayrollEmployee,
} from '../src/lib/payroll';
import { hitungProporsi } from '../src/lib/hrPayroll';

const S = DEFAULT_PAYROLL_SETTINGS;

let lulus = 0, gagal = 0;
function cek(nama: string, dapat: number | boolean | string, harap: number | boolean | string) {
  if (dapat === harap) { lulus++; console.log(`  ok   ${nama} = ${dapat}`); }
  else { gagal++; console.log(`  GAGAL ${nama}: dapat ${dapat}, seharusnya ${harap}`); }
}

const bulanan = (gaji = 3_000_000): PayrollEmployee => ({
  id: 'e1', nama: 'Uji', basis_bayar: 'Bulanan',
  gaji_pokok: gaji, tunj_jabatan: 0, upah_harian: 0, upah_per_jam: 0,
});

type Opsi = Partial<DayInput>;
const hari = (o: Opsi = {}): DayInput => ({
  code: 'P', shiftIn: '08:00', shiftOut: '16:00',
  status: 'Hadir', jamIn: null, jamOut: null,
  menitTelat: 0, jamLembur: 0, sopMiss: 0, approved: true,
  ...o,
});
const banyak = (n: number, o: Opsi = {}) => Array.from({ length: n }, () => hari(o));

// =====================================================================
console.log('\nA. Bulanan, 26 hari hadir penuh, SOP lengkap');
{
  const r = computePayroll(bulanan(), banyak(26), S);
  cek('tunjMakan', r.tunjMakan, 520_000);
  cek('tunjTransport', r.tunjTransport, 390_000);
  cek('upahDasar', r.upahDasar, 3_910_000);
  cek('tunjKinerja', r.tunjKinerja, 300_000);
  cek('bonusDisiplin', r.bonusDisiplin, 150_000);
  cek('bpjs', r.bpjs, 120_000);
  cek('netto', r.netto, 4_240_000);
}

// =====================================================================
console.log('\nB. 1 hari SAKIT + SURAT DOKTER (dibayar) — inti perbaikan Tahap 0');
let nettoSakitBersurat = 0;
{
  const days = [...banyak(25), hari({ status: 'Sakit', dibayar: true, sopMiss: 6, approved: false })];
  const r = computePayroll(bulanan(), days, S);
  cek('hariJadwal', r.hariJadwal, 26);
  cek('hadir', r.hadir, 25);
  cek('sakit', r.sakit, 1);
  cek('hariDibayarTanpaKerja', r.hariDibayarTanpaKerja, 1);
  cek('hariTidakDibayar', r.hariTidakDibayar, 0);
  cek('penyesuaianAlpha (tidak ada potongan)', r.penyesuaianAlpha, 0);
  cek('erosiSOP (hari sakit tidak dinilai SOP)', r.erosiSOP, 0);
  cek('bonusDisiplin (tetap utuh)', r.bonusDisiplin, 150_000);
  cek('netto', r.netto, 4_205_000);
  nettoSakitBersurat = r.netto;
}

// =====================================================================
console.log('\nB2. Hari kosong tanpa kabar — tetap Alpha, dan memang harus');
{
  // Hari terjadwal tanpa baris absensi apa pun. Dulu SEMUA ketidakhadiran
  // jatuh ke sini, sakit bersurat sekalian. Sekarang hanya yang benar-benar
  // tanpa kabar.
  const days = [...banyak(25), hari({ status: '', sopMiss: 6, approved: false })];
  const r = computePayroll(bulanan(), days, S);
  cek('alpha', r.alpha, 1);
  cek('potongan upah sehari', r.penyesuaianAlpha, 115_385);
  cek('erosi SOP semu sudah hilang', r.erosiSOP, 0);
  cek('bonus hangus', r.bonusDisiplin, 0);
  cek('netto', r.netto, 3_939_615);

  // Biaya satu hari sakit bersurat, sebelum dan sesudah perbaikan.
  const selisihSekarang = nettoSakitBersurat - r.netto;
  cek('yang dipulihkan perbaikan ini', selisihSekarang, 265_385);
  // Mesin LAMA menambah erosi SOP semu 6 item x Rp2.000 di hari sakit,
  // karena SOP dinilai di hari orangnya tidak masuk. Jadi total yang hilang
  // dari satu hari sakit bersurat dulu adalah:
  const ERosiSopSemuLama = 6 * S.pengurang_sop_per_item;
  cek('total kerugian satu hari sakit di mesin lama',
      selisihSekarang + ERosiSopSemuLama, 277_385);
}

// =====================================================================
console.log('\nC. 1 hari SAKIT TANPA surat — tidak dibayar, bonus hangus');
let nettoSakitTanpaSurat = 0;
{
  const days = [...banyak(25), hari({ status: 'Sakit', dibayar: false, sopMiss: 6, approved: false })];
  const r = computePayroll(bulanan(), days, S);
  cek('hariTidakDibayar', r.hariTidakDibayar, 1);
  cek('penyesuaianAlpha', r.penyesuaianAlpha, 115_385);
  cek('erosiSOP (tetap tidak dinilai)', r.erosiSOP, 0);
  cek('bonusDisiplin', r.bonusDisiplin, 0);
  cek('netto', r.netto, 3_939_615);
  nettoSakitTanpaSurat = r.netto;
}

// =====================================================================
console.log('\nD. 1 hari IZIN — harus sama persis dengan sakit tanpa surat');
{
  const days = [...banyak(25), hari({ status: 'Izin', dibayar: false, sopMiss: 6, approved: false })];
  const r = computePayroll(bulanan(), days, S);
  cek('izin', r.izin, 1);
  cek('netto sama dengan sakit tanpa surat', r.netto, nettoSakitTanpaSurat);
  cek('bonusDisiplin', r.bonusDisiplin, 0);
}

// =====================================================================
console.log('\nE. 2 hari CUTI disetujui — dibayar penuh, bonus aman');
{
  const days = [...banyak(24), ...banyak(2, { status: 'Cuti', dibayar: true, sopMiss: 6, approved: false })];
  const r = computePayroll(bulanan(), days, S);
  cek('cuti', r.cuti, 2);
  cek('penyesuaianAlpha', r.penyesuaianAlpha, 0);
  cek('tunjMakan (hanya hari masuk)', r.tunjMakan, 480_000);
  cek('bonusDisiplin', r.bonusDisiplin, 150_000);
  cek('netto', r.netto, 4_170_000);
}

// =====================================================================
console.log('\nF. Telat 20 menit sekali (toleransi 5 menit)');
{
  const days = [...banyak(25), hari({ status: 'Telat', menitTelat: 20 })];
  const r = computePayroll(bulanan(), days, S);
  cek('telat', r.telat, 1);
  cek('hadir (telat tetap masuk)', r.hadir, 26);
  cek('totalTelatMenit setelah toleransi', r.totalTelatMenit, 15);
  cek('erosiTelat', r.erosiTelat, 15_000);
  cek('tunjKinerja', r.tunjKinerja, 285_000);
  cek('bonusDisiplin', r.bonusDisiplin, 0);
  cek('netto', r.netto, 4_075_000);
}

// =====================================================================
console.log('\nG. Lembur 3 jam');
{
  const days = [...banyak(25), hari({ jamLembur: 3 })];
  const r = computePayroll(bulanan(), days, S);
  cek('lembur', r.lembur, 45_000);
  cek('netto', r.netto, 4_285_000);
}

// =====================================================================
console.log('\nH. 2 item SOP terlewat di satu hari KERJA — tetap dihukum');
{
  const days = [...banyak(25), hari({ sopMiss: 2 })];
  const r = computePayroll(bulanan(), days, S);
  cek('sopMissTotal', r.sopMissTotal, 2);
  cek('erosiSOP', r.erosiSOP, 4_000);
  cek('sopFullDays', r.sopFullDays, 25);
  cek('bonusDisiplin', r.bonusDisiplin, 0);
  cek('netto', r.netto, 4_086_000);
}

// =====================================================================
console.log('\nI. Bonus TIDAK lagi bergantung validasi manager');
{
  const days = banyak(26, { approved: false });
  const r = computePayroll(bulanan(), days, S);
  cek('approvedDays', r.approvedDays, 0);
  cek('bonusDisiplin tetap cair', r.bonusDisiplin, 150_000);
  cek('netto sama dengan kasus A', r.netto, 4_240_000);
}

// =====================================================================
console.log('\nJ. Basis HARIAN — cuti dibayar, izin tidak');
{
  const emp: PayrollEmployee = {
    id: 'e2', nama: 'Harian', basis_bayar: 'Harian',
    gaji_pokok: 0, tunj_jabatan: 0, upah_harian: 100_000, upah_per_jam: 0,
  };
  const days = [
    ...banyak(18),
    hari({ status: 'Cuti', dibayar: true, sopMiss: 6, approved: false }),
    hari({ status: 'Izin', dibayar: false, sopMiss: 6, approved: false }),
  ];
  const r = computePayroll(emp, days, S);
  cek('upahHarianTotal (18 kerja + 1 cuti)', r.upahHarianTotal, 1_900_000);
  cek('tunjMakan (hanya hari kerja)', r.tunjMakan, 360_000);
  cek('bpjs (bukan bulanan)', r.bpjs, 0);
  cek('bonusDisiplin (ada izin)', r.bonusDisiplin, 0);
  cek('netto', r.netto, 2_830_000);
}

// =====================================================================
console.log('\nK. Basis PER JAM — sakit bersurat dibayar sepanjang jam shift');
{
  const emp: PayrollEmployee = {
    id: 'e3', nama: 'Per Jam', basis_bayar: 'Per Jam',
    gaji_pokok: 0, tunj_jabatan: 0, upah_harian: 0, upah_per_jam: 20_000,
  };
  const days = [...banyak(9), hari({ status: 'Sakit', dibayar: true, sopMiss: 6, approved: false })];
  const r = computePayroll(emp, days, S);
  cek('totalJamKerja', r.totalJamKerja, 72);
  cek('upahJamTotal (72 + 8 jam)', r.upahJamTotal, 1_600_000);
  cek('bonusDisiplin', r.bonusDisiplin, 150_000);
  cek('netto', r.netto, 2_365_000);
}

// =====================================================================
console.log('\nL. Hari OFF dilewati sepenuhnya');
{
  const days = [...banyak(26), ...banyak(4, { code: 'OFF', status: '' })];
  const r = computePayroll(bulanan(), days, S);
  cek('hariJadwal', r.hariJadwal, 26);
  cek('alpha', r.alpha, 0);
  cek('netto sama dengan kasus A', r.netto, 4_240_000);
}

// =====================================================================
console.log('\nM. Status LIBUR di hari terjadwal — dibayar, bonus aman');
{
  const days = [...banyak(25), hari({ status: 'Libur', sopMiss: 6, approved: false })];
  const r = computePayroll(bulanan(), days, S);
  cek('libur', r.libur, 1);
  cek('alpha (dulu salah dihitung alpha)', r.alpha, 0);
  cek('penyesuaianAlpha', r.penyesuaianAlpha, 0);
  cek('bonusDisiplin', r.bonusDisiplin, 150_000);
}

// =====================================================================
console.log('\nN. Baris absensi LAMA (dibayar null) tetap aman dibaca');
{
  const days = [...banyak(25), hari({ status: 'Sakit', dibayar: null, sopMiss: 6, approved: false })];
  const r = computePayroll(bulanan(), days, S);
  cek('diperlakukan tidak dibayar', r.hariTidakDibayar, 1);
  cek('netto sama dengan sakit tanpa surat', r.netto, nettoSakitTanpaSurat);
}

// =====================================================================
console.log('\nO. Sebulan penuh tanpa masuk sama sekali');
{
  const days = banyak(26, { status: '', sopMiss: 6, approved: false });
  const r = computePayroll(bulanan(), days, S);
  cek('alpha', r.alpha, 26);
  cek('potongan = gaji pokok x 26/26', r.penyesuaianAlpha, 3_000_000);
  cek('upahDasar', r.upahDasar, 0);
  cek('bonusDisiplin', r.bonusDisiplin, 0);
  cek('tunjKinerja (tidak ada hari kerja untuk dinilai)', r.tunjKinerja, 300_000);
}

// =====================================================================
console.log('\nP. Proporsi karyawan bulanan yang masuk tengah bulan');
{
  // Bawaan: tidak diprorata — gaji pokok sebulan penuh walau baru masuk.
  const penuh = computePayroll(bulanan(), banyak(13), S);
  cek('tanpa proporsi: gaji pokok utuh', penuh.gajiPokok, 3_000_000);

  // Sebanding hari kerja: 13 dari pembagi 26.
  const separuh = computePayroll({ ...bulanan(), proporsi: 13 / 26 }, banyak(13), S);
  cek('proporsi 0,5: gaji pokok separuh', separuh.gajiPokok, 1_500_000);
  cek('BPJS ikut mengecil', separuh.bpjs, 60_000);
  cek('uang makan tetap per hari masuk', separuh.tunjMakan, 260_000);
  cek('tunjangan kinerja tidak ikut diprorata', separuh.tunjKinerja, 300_000);

  // Potongan hari tidak dibayar memakai nilai sehari PENUH, bukan yang
  // sudah diprorata: itu nilai sehari menurut kontraknya.
  const adaAlpha = computePayroll(
    { ...bulanan(), proporsi: 13 / 26 },
    [...banyak(12), hari({ status: '', sopMiss: 6, approved: false })],
    S
  );
  cek('potongan sehari tetap penuh', adaAlpha.penyesuaianAlpha, 115_385);

  cek('proporsi 0 membayar nol', computePayroll({ ...bulanan(), proporsi: 0 }, banyak(5), S).gajiPokok, 0);
  cek('proporsi di atas 1 dibatasi', computePayroll({ ...bulanan(), proporsi: 9 }, banyak(26), S).gajiPokok, 3_000_000);
  cek('proporsi negatif dibatasi', computePayroll({ ...bulanan(), proporsi: -5 }, banyak(26), S).gajiPokok, 0);
}

// =====================================================================
console.log('\nQ. hitungProporsi — kalendernya sendiri');
{
  cek("mode 'tidak' selalu 1", hitungProporsi('tidak', '2026-12-20', '2026-12', 8, 26), 1);
  cek('tanpa tgl_masuk selalu 1', hitungProporsi('hari_kerja', null, '2026-12', 8, 26), 1);
  cek('masuk sebelum bulan ini', hitungProporsi('hari_kerja', '2026-01-05', '2026-12', 26, 26), 1);
  cek('belum masuk di bulan ini', hitungProporsi('hari_kerja', '2027-02-01', '2026-12', 0, 26), 0);
  cek('hari kerja: 13 dari 26', hitungProporsi('hari_kerja', '2026-12-15', '2026-12', 13, 26), 0.5);
  cek('hari kerja dibatasi 1', hitungProporsi('hari_kerja', '2026-12-02', '2026-12', 30, 26), 1);
  // Desember 31 hari; masuk tanggal 17 berarti 15 hari tersisa (17..31).
  cek('hari kalender: 15 dari 31', hitungProporsi('hari_kalender', '2026-12-17', '2026-12', 13, 26), 15 / 31);
}

// =====================================================================
console.log('\nR. Lembur hanya dibayar bila disetujui');
{
  const tigaJam = { jamLembur: 3 };

  const belum = computePayroll(bulanan(), [...banyak(25), hari({ ...tigaJam, lemburDisetujui: false })], S);
  cek('belum disetujui: tidak dibayar', belum.lembur, 0);
  cek('tercatat sebagai menunggu', belum.lemburBelumDisetujui, 3);

  const sudah = computePayroll(bulanan(), [...banyak(25), hari({ ...tigaJam, lemburDisetujui: true })], S);
  cek('disetujui: dibayar', sudah.lembur, 45_000);
  cek('tidak ada sisa menunggu', sudah.lemburBelumDisetujui, 0);

  // Baris absensi lama tidak punya penanda ini. Supaya gaji yang sudah
  // dibayar tidak berubah angkanya, undefined dianggap disetujui.
  const lama = computePayroll(bulanan(), [...banyak(25), hari(tigaJam)], S);
  cek('baris lama tetap dibayar', lama.lembur, 45_000);

  const lewatBatas = computePayroll(
    bulanan(),
    [...banyak(25), hari({ jamLembur: 9, lemburDisetujui: true })],
    S
  );
  cek('dibatasi 4 jam sehari', lewatBatas.lembur, 60_000);
  cek('sisanya tercatat tidak dibayar', lewatBatas.lemburBelumDisetujui, 5);

  const tanpaBatas = computePayroll(
    bulanan(),
    [...banyak(25), hari({ jamLembur: 9, lemburDisetujui: true })],
    { ...S, lembur_maks_jam_harian: 0 }
  );
  cek('batas 0 berarti tanpa batas', tanpaBatas.lembur, 135_000);

  const hariLibur = computePayroll(
    bulanan(),
    [...banyak(25), hari({ status: 'Cuti', dibayar: true, jamLembur: 5, lemburDisetujui: true })],
    S
  );
  cek('lembur di hari tidak kerja tidak dibayar', hariLibur.lembur, 0);
}

// =====================================================================
console.log('\nS. Rincian per hari');
{
  const days = [
    hari({ tanggal: '2026-12-01' }),
    hari({ tanggal: '2026-12-02', status: 'Telat', menitTelat: 20 }),
    hari({ tanggal: '2026-12-03', status: 'Sakit', dibayar: true, sopMiss: 6, approved: false }),
    hari({ tanggal: '2026-12-04', status: 'Izin', dibayar: false, sopMiss: 6, approved: false }),
    hari({ tanggal: '2026-12-05', code: 'OFF', status: '' }),
    hari({ tanggal: '2026-12-06', sopMiss: 2 }),
  ];
  const r = computePayroll(bulanan(), days, S);
  cek('hari OFF tidak masuk rincian', r.rincian.length, 5);
  cek('tanggal terbawa', r.rincian[0].tanggal, '2026-12-01');
  cek('telat setelah toleransi', r.rincian[1].menitTelatDihitung, 15);
  cek('sakit bersurat ditandai dibayar', r.rincian[2].dibayar, true);
  cek('sakit tidak dinilai SOP', r.rincian[2].sopMiss, 0);
  cek('izin ditandai tidak dibayar', r.rincian[3].dibayar, false);
  cek('catatan izin jelas', r.rincian[3].catatan, 'Izin — tidak dibayar');
  cek('SOP terlewat di hari kerja tercatat', r.rincian[4].sopMiss, 2);
}

console.log(`\n================  ${lulus} lulus, ${gagal} gagal  ================\n`);
process.exit(gagal === 0 ? 0 : 1);
