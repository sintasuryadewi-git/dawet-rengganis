/**
 * ATURAN BISNIS KEMITRAAN — SATU SUMBER KEBENARAN.
 * Nilai yang belum dikonfirmasi pemilik usaha ditandai needsConfirmation
 * sehingga UI bisa menampilkannya secara jujur dan mudah diperbarui
 * tanpa menyentuh komponen.
 */
export type ModelId = 'dropshipper' | 'stockist';

export const MODELS: Record<ModelId, {
  id: ModelId; label: string; judul: string; ringkas: string;
  komisiDasar: number; komisiTinggi: number; ambang: number;
  dasarPerluKonfirmasi: boolean;
  tanggungJawab: string[]; keunggulan: string[];
}> = {
  dropshipper: {
    id: 'dropshipper',
    label: 'Dropshipper',
    judul: 'Mulai Jualan Tanpa Harus Punya Stok.',
    ringkas: 'Fokus memasarkan dan mengumpulkan pesanan. Stok dan pengiriman diurus Rengganis.',
    komisiDasar: 1500,
    komisiTinggi: 2000,
    ambang: 100,
    dasarPerluKonfirmasi: false,
    tanggungJawab: [
      'Memasarkan produk dan mengumpulkan pesanan pelanggan.',
      'Meneruskan pesanan sesuai alur operasional Rengganis.',
    ],
    keunggulan: [
      'Tidak menyimpan stok sendiri.',
      'Modal awal paling ringan.',
      'Cocok untuk yang kuat di konten dan jaringan pertemanan.',
    ],
  },
  stockist: {
    id: 'stockist',
    label: 'Stockist',
    judul: 'Punya Stok, Capai Komisi Lebih Tinggi Lebih Cepat.',
    ringkas: 'Menyimpan stok sendiri dan menjual langsung, dengan ambang komisi tinggi yang jauh lebih dekat.',
    komisiDasar: 1500,
    komisiTinggi: 2000,
    ambang: 25,
    dasarPerluKonfirmasi: true, // NEEDS BUSINESS CONFIRMATION
    tanggungJawab: [
      'Menyediakan dan mengelola stok produk sendiri.',
      'Melayani penjualan langsung ke pelanggan.',
    ],
    keunggulan: [
      'Ambang komisi tinggi tercapai mulai 25 botol per transaksi.',
      'Bisa melayani pembeli seketika dari stok yang ada.',
      'Cocok untuk yang punya titik jualan atau pasar tetap.',
    ],
  },
};

/** Ambang dihitung PER TRANSAKSI, tidak pernah diakumulasi antar transaksi. */
export function komisiTransaksi(model: ModelId, qty: number): { rate: number; total: number; memenuhi: boolean } {
  const m = MODELS[model];
  const memenuhi = qty >= m.ambang;
  // ASUMSI (perlu konfirmasi): tarif tinggi berlaku untuk SELURUH botol pada
  // transaksi yang memenuhi ambang, bukan hanya kelebihannya.
  const rate = memenuhi ? m.komisiTinggi : m.komisiDasar;
  return { rate, total: qty * rate, memenuhi };
}

export const UKURAN_BOTOL = [
  { id: '150', label: '150 ml', hargaMitra: 8500, hargaAnjuran: 10000 },
  { id: '250', label: '250 ml', hargaMitra: 15500, hargaAnjuran: 17000 },
] as const;

/** Lima rasa resmi, sesuai katalog Rengganis. */
export const RASA = ['Original', 'Pandan', 'Creme Brulee', 'Salted Caramel', 'Taro'] as const;

export const RASA_DESKRIPSI: Record<string, string> = {
  'Original': 'Dawet klasik dengan gula aren murni — manis legit yang jadi penanda Rengganis.',
  'Pandan': 'Aroma daun pandan yang wangi dan menyegarkan.',
  'Creme Brulee': 'Manis karamel lembut dengan sentuhan gurih seperti puding panggang.',
  'Salted Caramel': 'Perpaduan manis dan asin yang berimbang, tidak bikin enek.',
  'Taro': 'Creamy dan legit dengan aroma talas yang khas.',
};

export const BIAYA_AKTIVASI_MITRA = 80000;

/** Hal yang BELUM dikonfirmasi pemilik usaha — ditampilkan jujur di UI. */
export const PERLU_KONFIRMASI = {
  stockistKomisiDasar: true,
  tarifTinggiBerlakuSeluruhBotol: true,
  hargaJualAnjuran: false, // dikonfirmasi: mengikuti harga pusat, Rp10.000 (150 ml) & Rp17.000 (250 ml)
  minimumPembelianStockist: true,
  jadwalPencairanKomisi: true,
  fotoKemasanBotol: true,
} as const;
