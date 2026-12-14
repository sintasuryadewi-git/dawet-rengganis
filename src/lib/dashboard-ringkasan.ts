import { getSemuaTopup } from './mitra-topup';
import { getSemuaKlaim } from './mitra-klaim';
import { getSemuaPesanan } from './mitra-order';
import { getSemuaEvent } from './mitra-event';
import { getRosterMitra } from './mitra-roster';
import { getRingkasan, type Ringkasan } from './mitra-ringkasan';
import { rentang } from './periode';
import { JANJI_VERIFIKASI_MENIT } from './mitra-bisnis';

/**
 * Isi beranda owner (SERVER-ONLY).
 *
 * Beranda ini menjawab satu pertanyaan: apa yang perlu disentuh hari ini.
 * Angka bulanan datang setelahnya, bukan sebelumnya — omset bulan ini
 * tidak berubah kalau dilihat satu jam lagi, sedangkan antrean top-up
 * yang sudah lewat janji 60 menit berubah justru karena didiamkan.
 */

export interface Perhatian {
  /** Label singkat, jumlahnya, ke mana harus pergi, dan mendesak atau tidak. */
  label: string;
  jumlah: number;
  tautan: string;
  mendesak: boolean;
  keterangan: string;
}

export interface BerandaOwner {
  perhatian: Perhatian[];
  kemitraan: Ringkasan;
  labelPeriode: string;
}

export async function getBerandaOwner(): Promise<BerandaOwner> {
  const { dari, sampai } = rentang('bulan-ini');

  const [topup, klaim, pesanan, event, roster, kemitraan] = await Promise.all([
    getSemuaTopup('menunggu'),
    getSemuaKlaim('menunggu'),
    getSemuaPesanan('semua'),
    getSemuaEvent('semua'),
    getRosterMitra(),
    getRingkasan(dari, sampai, 'Bulan ini'),
  ]);

  const batasJanji = Date.now() - JANJI_VERIFIKASI_MENIT * 60_000;
  const topupLewat = topup.filter((t) => Date.parse(t.dibuatPada) < batasJanji).length;

  const perluKonfirmasi = pesanan.filter((p) => p.status === 'menunggu_konfirmasi').length;
  const siapDikirim = pesanan.filter((p) => p.status === 'diproses').length;
  const eventBaru = event.filter((e) => e.status === 'baru').length;
  const nonaktifBelumFollowUp = roster.filter((m) => !m.aktif && !m.followUp).length;

  const semua: Perhatian[] = [
    {
      label: 'Top-up menunggu verifikasi',
      jumlah: topup.length,
      tautan: '/dashboard/mitra-pesanan',
      mendesak: topupLewat > 0,
      keterangan: topupLewat > 0
        ? `${topupLewat} sudah lewat janji ${JANJI_VERIFIKASI_MENIT} menit`
        : `Janji ${JANJI_VERIFIKASI_MENIT} menit masih aman`,
    },
    {
      label: 'Klaim rusak menunggu keputusan',
      jumlah: klaim.length,
      tautan: '/dashboard/mitra-pesanan',
      mendesak: klaim.length > 0,
      keterangan: 'Hanya kamu yang bisa memutuskan',
    },
    {
      label: 'Pesanan mitra belum dikonfirmasi',
      jumlah: perluKonfirmasi,
      tautan: '/dashboard/mitra-pesanan',
      mendesak: false,
      keterangan: 'Saldonya sudah terpotong, menunggu kamu',
    },
    {
      label: 'Sudah dikonfirmasi, belum dikirim',
      jumlah: siapDikirim,
      tautan: '/dashboard/mitra-pesanan',
      mendesak: false,
      keterangan: 'Tinggal tandai kurir dan tanggalnya',
    },
    {
      label: 'Pengajuan acara baru',
      jumlah: eventBaru,
      tautan: '/dashboard/mitra-materi',
      mendesak: false,
      keterangan: 'Mitra menunggu proposal dari pusat',
    },
    {
      label: 'Mitra berhenti memesan',
      jumlah: nonaktifBelumFollowUp,
      tautan: '/dashboard/mitra-wilayah',
      mendesak: false,
      keterangan: 'Belum masuk daftar follow-up',
    },
  ];

  // Yang nol tidak ditampilkan. Daftar penuh angka nol membuat yang
  // benar-benar perlu disentuh jadi tenggelam di antaranya.
  return {
    perhatian: semua
      .filter((p) => p.jumlah > 0)
      .sort((a, b) => Number(b.mendesak) - Number(a.mendesak) || b.jumlah - a.jumlah),
    kemitraan,
    labelPeriode: 'Bulan ini',
  };
}
