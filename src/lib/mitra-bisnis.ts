/**
 * ATURAN BISNIS FASE A — satu sumber kebenaran untuk sisi server dan UI.
 * Nilai di sini harus sama dengan yang dipakai halaman /kemitraan.
 */

/** Minimum pembelian per pesanan untuk mendapat harga mitra. */
export const MIN_BOTOL_PER_PESANAN = 25;

/** Janji verifikasi top-up ke mitra. */
export const JANJI_VERIFIKASI_MENIT = 60;

/** Batas pelaporan barang rusak, dihitung sejak barang diterima. */
export const BATAS_KLAIM_HARI = 3;

export type StatusPesanan =
  | 'menunggu_konfirmasi' | 'diproses' | 'dikirim' | 'selesai' | 'dibatalkan';

export const STATUS_PESANAN: Record<StatusPesanan, { label: string; tahap: number }> = {
  menunggu_konfirmasi: { label: 'Menunggu konfirmasi admin', tahap: 1 },
  diproses:            { label: 'Diproses',                  tahap: 2 },
  dikirim:             { label: 'Dikirim',                   tahap: 3 },
  selesai:             { label: 'Selesai',                   tahap: 4 },
  dibatalkan:          { label: 'Dibatalkan',                tahap: 0 },
};

export const TAHAP_PESANAN = ['Dibayar', 'Diproses', 'Dikirim', 'Selesai'] as const;

export type TipeMutasi =
  | 'aktivasi' | 'topup' | 'pesanan' | 'cashback' | 'klaim' | 'koreksi';

export const LABEL_TIPE_MUTASI: Record<TipeMutasi, string> = {
  aktivasi: 'Aktivasi kemitraan',
  topup:    'Top-up saldo',
  pesanan:  'Pesanan',
  cashback: 'Cashback event',
  klaim:    'Ganti rugi klaim rusak',
  koreksi:  'Penyesuaian',
};

/** Mitra dihitung tidak aktif bila tidak memesan selama ini. */
export const BULAN_NONAKTIF = 3;

export type StatusKlaim = 'menunggu' | 'disetujui' | 'ditolak';

export const LABEL_KLAIM: Record<StatusKlaim, string> = {
  menunggu:  'Menunggu keputusan owner',
  disetujui: 'Disetujui',
  ditolak:   'Ditolak',
};

/**
 * Rupiah dengan tanda minus di depan simbolnya, bukan di antara simbol dan
 * angka. "Rp-5.000" terbaca seperti salah ketik; "−Rp5.000" terbaca sebagai
 * rugi — dan angka rugi justru yang paling perlu langsung terbaca.
 */
export const rp = (n: number) => {
  const bulat = Math.round(n || 0);
  return (bulat < 0 ? '−Rp' : 'Rp') + Math.abs(bulat).toLocaleString('id-ID');
};

/** Tanggal hari ini di WIB dalam format YYYY-MM-DD. */
export function hariIniWIB(): string {
  return new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);
}

/** Label tanggal pendek Indonesia dari 'YYYY-MM-DD'. */
export function tanggalID(iso: string | null | undefined): string {
  if (!iso) return '—';
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  const bulan = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
  if (!y || !m || !d) return '—';
  return `${d} ${bulan[m - 1]} ${y}`;
}

/** Sisa hari pengajuan klaim sejak barang diterima. Negatif berarti lewat. */
export function sisaHariKlaim(tglDiterima: string | null | undefined): number | null {
  if (!tglDiterima) return null;
  const terima = Date.parse(tglDiterima.slice(0, 10) + 'T00:00:00+07:00');
  if (Number.isNaN(terima)) return null;
  const lewatHari = Math.floor((Date.now() - terima) / 86_400_000);
  return BATAS_KLAIM_HARI - lewatHari;
}

/** Benar bila pesanan masih boleh diklaim hari ini. */
export function masihBisaKlaim(tglDiterima: string | null | undefined): boolean {
  const sisa = sisaHariKlaim(tglDiterima);
  return sisa !== null && sisa >= 0;
}
