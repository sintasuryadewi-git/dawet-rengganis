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
import { seninMinggu, persenTingkat } from '../src/lib/payroll';
import { hitungProporsi, jamWIB, laporanTelat } from '../src/lib/hrPayroll';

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

// =====================================================================
console.log('\nT. Pengelompokan minggu');
{
  // Desember 2026: 1 = Selasa, 7 = Senin, 14 = Senin.
  cek('Selasa 1 Des ikut Senin 30 Nov', seninMinggu('2026-12-01'), '2026-11-30');
  cek('Senin 7 Des jadi awal minggunya sendiri', seninMinggu('2026-12-07'), '2026-12-07');
  cek('Sabtu 12 Des ikut Senin 7 Des', seninMinggu('2026-12-12'), '2026-12-07');
  // Hari Minggu harus ikut enam hari kerja SEBELUMNYA, bukan jadi awal
  // minggu sendiri — kalau tidak, karyawan 6 hari kerja punya minggu
  // berisi satu hari di setiap pergantian pekan.
  cek('Minggu 13 Des ikut Senin 7 Des', seninMinggu('2026-12-13'), '2026-12-07');
  cek('tanggal tak terbaca dikembalikan apa adanya', seninMinggu('bukan-tanggal'), 'bukan-tanggal');
}

// =====================================================================
console.log('\nU. Jenjang persen bonus');
{
  const t = [100, 60, 30, 0];
  cek('nol hari buruk = penuh', persenTingkat(t, 0), 100);
  cek('satu hari buruk', persenTingkat(t, 1), 60);
  cek('dua hari buruk', persenTingkat(t, 2), 30);
  cek('tiga hari buruk', persenTingkat(t, 3), 0);
  cek('di atas panjang jenjang memakai nilai terakhir', persenTingkat(t, 9), 0);
  cek('jenjang kosong jatuh ke semua-atau-tidak', persenTingkat(undefined, 1), 0);
  cek('jenjang kosong, nol hari tetap penuh', persenTingkat(undefined, 0), 100);
  cek('hari negatif diperlakukan nol', persenTingkat(t, -3), 100);
}

// =====================================================================
console.log('\nV. Bonus mingguan — pembagian & penilaian');
{
  const SM = {
    ...S, bonus_mode: 'mingguan' as const, bonus_tingkat: [100, 60, 30, 0],
    bonus_disiplin: 200_000, tunj_kinerja_maks: 110_000,
    tunj_makan_harian: 10_000, tunj_transport_harian: 5_000,
    bpjs_persen_bulanan: 0,
  };
  // Dua minggu penuh, 6 hari kerja tiap minggu (Senin 7 – Sabtu 12,
  // Senin 14 – Sabtu 19 Desember 2026).
  const duaMinggu = (ubah: (d: DayInput[]) => void = () => {}): DayInput[] => {
    const out: DayInput[] = [];
    for (const d of [7, 8, 9, 10, 11, 12, 14, 15, 16, 17, 18, 19]) {
      out.push(hari({ tanggal: `2026-12-${String(d).padStart(2, '0')}` }));
    }
    ubah(out);
    return out;
  };

  const bersih = computePayroll(bulanan(1_000_000), duaMinggu(), SM);
  cek('dua minggu terdeteksi', bersih.bonusRincian.length, 2);
  cek('bonus penuh terbagi habis', bersih.bonusDisiplin, 200_000);
  cek('tiap minggu 100%', bersih.bonusRincian[0].persen, 100);
  cek('bonusMaks dilaporkan', bersih.bonusMaks, 200_000);
  cek('tidak ada hari tidak tertib', bersih.rincian.filter((h) => h.tidakTertib).length, 0);

  // Satu hari telat di minggu pertama.
  const telat1 = computePayroll(bulanan(1_000_000), duaMinggu((d) => {
    d[2].status = 'Telat'; d[2].menitTelat = 20;
  }), SM);
  cek('minggu kena jadi 60%', telat1.bonusRincian[0].persen, 60);
  cek('minggu lain tetap 100%', telat1.bonusRincian[1].persen, 100);
  cek('bonus = 60.000 + 100.000', telat1.bonusDisiplin, 160_000);
  cek('hari telat ditandai tidak tertib', telat1.rincian[2].tidakTertib, true);
  cek('sebabnya tercatat', telat1.rincian[2].sebabTidakTertib.join(','), 'telat');

  // Telat DAN SOP bolong di HARI YANG SAMA = satu hari tidak tertib,
  // bukan dua. Derajatnya sudah dihukum erosi tunjangan kinerja.
  const ganda = computePayroll(bulanan(1_000_000), duaMinggu((d) => {
    d[2].status = 'Telat'; d[2].menitTelat = 20; d[2].sopMiss = 3;
  }), SM);
  cek('satu hari buruk tetap satu hari', ganda.bonusRincian[0].hariTidakTertib, 1);
  cek('dua sebab tercatat di hari itu', ganda.rincian[2].sebabTidakTertib.length, 2);

  // Tiga hari buruk di minggu yang sama menghabiskan minggu itu saja.
  const tiga = computePayroll(bulanan(1_000_000), duaMinggu((d) => {
    d[0].status = 'Telat'; d[0].menitTelat = 10;
    d[1].status = 'Telat'; d[1].menitTelat = 10;
    d[2].status = 'Telat'; d[2].menitTelat = 10;
  }), SM);
  cek('minggu habis', tiga.bonusRincian[0].bonus, 0);
  cek('minggu berikutnya utuh', tiga.bonusRincian[1].bonus, 100_000);

  // Cuti adalah hak: tidak pernah menghitung tidak tertib, dan bobot
  // bonusnya pindah ke hari lain, bukan hangus.
  const cuti = computePayroll(bulanan(1_000_000), duaMinggu((d) => {
    d[3].status = 'Cuti'; d[3].dibayar = true; d[3].jamIn = null; d[3].jamOut = null;
  }), SM);
  cek('cuti tidak dihitung tidak tertib', cuti.rincian[3].tidakTertib, false);
  cek('cuti tidak mengurangi bonus', cuti.bonusDisiplin, 200_000);
  cek('hari cuti keluar dari penyebut', cuti.bonusRincian[0].hariKerja, 5);

  // Izin tidak dibayar: ikut menghitung tidak tertib.
  const izin = computePayroll(bulanan(1_000_000), duaMinggu((d) => {
    d[3].status = 'Izin'; d[3].dibayar = false; d[3].jamIn = null; d[3].jamOut = null;
  }), SM);
  cek('izin dihitung tidak tertib', izin.rincian[3].tidakTertib, true);
  cek('izin menurunkan minggunya', izin.bonusRincian[0].persen, 60);

  // Laporan telat submit.
  const lap = computePayroll(bulanan(1_000_000), duaMinggu((d) => {
    d[4].laporanTelat = true;
  }), SM);
  cek('laporan telat dihitung tidak tertib', lap.rincian[4].tidakTertib, true);
  cek('sebab laporan telat', lap.rincian[4].sebabTidakTertib[0], 'laporan telat submit');

  // Mode bulanan tidak berubah perilakunya.
  const bulananMode = computePayroll(bulanan(1_000_000), duaMinggu((d) => {
    d[2].status = 'Telat'; d[2].menitTelat = 20;
  }), { ...SM, bonus_mode: 'bulanan' });
  cek('mode bulanan: satu telat menghanguskan semua', bulananMode.bonusDisiplin, 0);
  cek('mode bulanan tidak mengisi rincian minggu', bulananMode.bonusRincian.length, 0);

  // Bonus dimatikan.
  const mati = computePayroll(bulanan(1_000_000), duaMinggu(), { ...SM, bonus_disiplin_aktif: false });
  cek('bonus nonaktif = 0', mati.bonusDisiplin, 0);
  cek('bonusMaks ikut 0 saat nonaktif', mati.bonusMaks, 0);
}

// =====================================================================
console.log('\nW. Komponen tunjangan per karyawan');
{
  const SK = { ...S, tunj_kinerja_maks: 300_000, tunj_makan_harian: 20_000,
    tunj_transport_harian: 15_000, bonus_disiplin: 150_000, bpjs_persen_bulanan: 0 };
  const hari26 = banyak(26);

  const ikutGlobal = computePayroll(bulanan(1_000_000), hari26, SK);
  cek('tanpa isian, ikut global', ikutGlobal.tkMaks, 300_000);
  cek('uang makan global', ikutGlobal.tunjMakan, 520_000);

  const sendiri = computePayroll(
    { ...bulanan(1_000_000), tunj_kinerja_maks: 110_000, tunj_makan_harian: 10_000,
      tunj_transport_harian: 5_000, bonus_disiplin: 200_000 },
    hari26, SK
  );
  cek('tunj kinerja per karyawan dipakai', sendiri.tkMaks, 110_000);
  cek('uang makan per karyawan dipakai', sendiri.tunjMakan, 260_000);
  cek('uang transport per karyawan dipakai', sendiri.tunjTransport, 130_000);
  cek('bonus per karyawan dipakai', sendiri.bonusDisiplin, 200_000);

  // Nol harus berbeda artinya dari kosong — `|| global` akan menelan nol
  // dan diam-diam membayar angka global.
  const nol = computePayroll(
    { ...bulanan(1_000_000), tunj_transport_harian: 0 }, hari26, SK
  );
  cek('nol berarti nol, bukan ikut global', nol.tunjTransport, 0);
  cek('yang lain tetap ikut global', nol.tunjMakan, 520_000);
}

// =====================================================================
console.log('\nX. Jam WIB & laporan telat');
{
  cek('UTC 09:00 jadi 16:00 WIB', jamWIB('2026-12-18T09:00:00Z') ?? '-', '16:00');
  cek('lewat tengah malam UTC', jamWIB('2026-12-18T18:30:00Z') ?? '-', '01:30');
  cek('null aman', jamWIB(null) === null, true);
  cek('teks sampah aman', jamWIB('bukan waktu') === null, true);
  cek('tanpa batas jam, tidak pernah telat', laporanTelat('2026-12-18T15:00:00Z', null), false);
  cek('baris lama tanpa jam submit dianggap tepat waktu', laporanTelat(null, '16:00'), false);
  cek('submit 16:30 WIB lewat batas 16:00', laporanTelat('2026-12-18T09:30:00Z', '16:00'), true);
  cek('submit 15:00 WIB masih aman', laporanTelat('2026-12-18T08:00:00Z', '16:00'), false);
}

// =====================================================================
console.log('\nY. Mode dua pilar — jatah telat MINGGUAN');
{
  const SP = {
    ...S, bonus_mode: 'pilar' as const, bonus_disiplin: 200_000,
    bonus_disiplin_aktif: true, telat_jatah_mingguan: 1, telat_maks_menit: 15,
    telat_hanguskan_semua: true, sop_jatah_bulanan: 0,
    tunj_kinerja_maks: 110_000, tunj_makan_harian: 10_000,
    tunj_transport_harian: 5_000, bpjs_persen_bulanan: 0, toleransi_telat: 5,
  };
  const b = () => bulanan(1_000_000);
  // Senin–Sabtu, empat minggu penuh Desember 2026:
  //   M1 7–12, M2 14–19, M3 21–26, M4 28–31
  const HARI = [7,8,9,10,11,12, 14,15,16,17,18,19, 21,22,23,24,25,26, 28,29,30,31];
  const bulan = (ubah: (d: DayInput[]) => void = () => {}): DayInput[] => {
    const out = HARI.map((n) => hari({ tanggal: `2026-12-${String(n).padStart(2, '0')}` }));
    ubah(out);
    return out;
  };
  const idx = (n: number) => HARI.indexOf(n);
  const telatkan = (d: DayInput[], n: number, menit: number) => {
    const i = idx(n); d[i].status = 'Telat'; d[i].menitTelat = menit;
  };

  const bersih = computePayroll(b(), bulan(), SP);
  cek('22 hari kerja terjadwal', bersih.hariJadwal, 22);
  cek('bulan bersih = bonus penuh', bersih.bonusDisiplin, 200_000);
  cek('dua pilar terbentuk', bersih.bonusPilar.length, 2);

  // --- Jatah mingguan: 1x per minggu ---
  const satuPerMinggu = computePayroll(b(), bulan((d) => {
    telatkan(d, 8, 10); telatkan(d, 15, 12); telatkan(d, 22, 9); telatkan(d, 29, 11);
  }), SP);
  cek('1x telat tiap minggu masih aman', satuPerMinggu.bonusPilar[0].aman, true);
  cek('empat telat sebulan tetap bonus penuh', satuPerMinggu.bonusDisiplin, 200_000);

  const duaSeminggu = computePayroll(b(), bulan((d) => {
    telatkan(d, 8, 10); telatkan(d, 10, 12);
  }), SP);
  cek('2x telat dalam satu minggu melewati jatah', duaSeminggu.bonusPilar[0].aman, false);
  cek('sebab menyebut minggunya',
    duaSeminggu.bonusPilar[0].sebab[0], 'telat melewati jatah 1x/minggu — minggu 12-07 2x');

  // --- Efek: seluruh bonus hangus ---
  cek('telat lewat jatah menghanguskan SELURUH bonus', duaSeminggu.bonusDisiplin, 0);
  cek('pilar laporan ikut hangus', duaSeminggu.bonusPilar[1].aman, false);
  cek('alasan pilar laporan jelas',
    duaSeminggu.bonusPilar[1].sebab[0], 'ikut hangus karena telat melewati jatah');

  // Dengan efek dimatikan, bagian laporan tetap hidup.
  const separuh = computePayroll(b(), bulan((d) => {
    telatkan(d, 8, 10); telatkan(d, 10, 12);
  }), { ...SP, telat_hanguskan_semua: false });
  cek('tanpa hangus-semua, laporan selamat', separuh.bonusDisiplin, 100_000);
  cek('absensi tetap gugur', separuh.bonusPilar[0].aman, false);

  // --- Batas menit berlaku walau jatah mingguan belum habis ---
  const lewat16 = computePayroll(b(), bulan((d) => telatkan(d, 8, 16)), SP);
  cek('telat 16 menit melewati batas', lewat16.bonusPilar[0].aman, false);
  cek('sekali saja sudah menghanguskan semua', lewat16.bonusDisiplin, 0);
  const tepat15 = computePayroll(b(), bulan((d) => telatkan(d, 8, 15)), SP);
  cek('telat tepat 15 menit masih dimaafkan', tepat15.bonusDisiplin, 200_000);

  // Telat di bawah toleransi harian tidak berstatus Telat.
  const kecil = computePayroll(b(), bulan((d) => {
    for (const n of [8, 9, 10]) d[idx(n)].menitTelat = 4;
  }), SP);
  cek('telat di bawah toleransi tidak memakan jatah', kecil.bonusDisiplin, 200_000);

  // --- Hari tidak dibayar: absensi saja, tidak menghanguskan laporan ---
  const izin = computePayroll(b(), bulan((d) => {
    const i = idx(9); d[i].status = 'Izin'; d[i].dibayar = false; d[i].jamIn = null; d[i].jamOut = null;
  }), SP);
  cek('izin menggugurkan pilar absensi', izin.bonusPilar[0].aman, false);
  cek('izin TIDAK menghanguskan pilar laporan', izin.bonusPilar[1].aman, true);
  cek('izin menyisakan separuh bonus', izin.bonusDisiplin, 100_000);

  const cuti = computePayroll(b(), bulan((d) => {
    const i = idx(9); d[i].status = 'Cuti'; d[i].dibayar = true; d[i].jamIn = null; d[i].jamOut = null;
  }), SP);
  cek('cuti tidak menggugurkan apa pun', cuti.bonusDisiplin, 200_000);

  // --- Pilar laporan ---
  const sop = computePayroll(b(), bulan((d) => { d[idx(10)].sopMiss = 2; }), SP);
  cek('SOP bolong menggugurkan pilar laporan', sop.bonusPilar[1].aman, false);
  cek('absensi tidak ikut gugur', sop.bonusPilar[0].aman, true);
  cek('menyisakan separuh bonus', sop.bonusDisiplin, 100_000);

  const lapor = computePayroll(b(), bulan((d) => { d[idx(10)].laporanTelat = true; }), SP);
  cek('laporan telat menggugurkan pilar laporan', lapor.bonusPilar[1].aman, false);
  cek('absensi tetap utuh', lapor.bonusPilar[0].bonus, 100_000);

  const sopJatah = computePayroll(b(), bulan((d) => { d[idx(10)].sopMiss = 2; }),
    { ...SP, sop_jatah_bulanan: 1 });
  cek('1 hari SOP meleset dalam jatah 1', sopJatah.bonusPilar[1].aman, true);
  const sopLewat = computePayroll(b(), bulan((d) => { d[idx(10)].sopMiss = 2; d[idx(17)].sopMiss = 1; }),
    { ...SP, sop_jatah_bulanan: 1 });
  cek('2 hari SOP meleset melewati jatah 1', sopLewat.bonusPilar[1].aman, false);
  const campur = computePayroll(b(), bulan((d) => { d[idx(10)].sopMiss = 1; d[idx(17)].laporanTelat = true; }),
    { ...SP, sop_jatah_bulanan: 2 });
  cek('SOP + laporan telat dijumlahkan ke jatah yang sama', campur.bonusPilar[1].aman, true);

  // --- Pembagian ganjil ---
  const ganjil = computePayroll({ ...b(), bonus_disiplin: 200_001 }, bulan(), SP);
  cek('bonus ganjil terbagi habis', ganjil.bonusDisiplin, 200_001);
  cek('jumlah jatah = bonus penuh',
    ganjil.bonusPilar[0].jatah + ganjil.bonusPilar[1].jatah, 200_001);

  // --- Mode lain tidak mengisi pilar ---
  cek('mode mingguan tidak mengisi pilar',
    computePayroll(b(), bulan(), { ...SP, bonus_mode: 'mingguan' }).bonusPilar.length, 0);
  cek('mode bulanan tidak mengisi pilar',
    computePayroll(b(), bulan(), { ...SP, bonus_mode: 'bulanan' }).bonusPilar.length, 0);
  cek('bonus nonaktif = 0',
    computePayroll(b(), bulan(), { ...SP, bonus_disiplin_aktif: false }).bonusDisiplin, 0);

  // --- Jatah 2x/minggu (tafsir lebih longgar) ---
  const jatah2 = computePayroll(b(), bulan((d) => {
    telatkan(d, 8, 10); telatkan(d, 10, 12);
  }), { ...SP, telat_jatah_mingguan: 2 });
  cek('jatah 2x/minggu: dua telat seminggu masih aman', jatah2.bonusDisiplin, 200_000);
  const jatah2Lewat = computePayroll(b(), bulan((d) => {
    telatkan(d, 8, 10); telatkan(d, 10, 12); telatkan(d, 11, 9);
  }), { ...SP, telat_jatah_mingguan: 2 });
  cek('jatah 2x/minggu: tiga telat seminggu gugur', jatah2Lewat.bonusDisiplin, 0);
}

console.log(`\n================  ${lulus} lulus, ${gagal} gagal  ================\n`);
process.exit(gagal === 0 ? 0 : 1);
