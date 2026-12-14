import { getSupabaseAdmin, isAdminConfigured } from './supabaseAdmin';
import { hariIniWIB, kondisiUmur, selisihHari, type KondisiBatch } from './mitra-bisnis';

/**
 * Mini POS mitra (SERVER-ONLY): stok, penjualan harian, dan laba.
 *
 * Dua aturan yang dipegang di sini:
 *  1. Stok masuk tidak pernah diinput tangan. Ia datang dari pesanan yang
 *     sudah dikonfirmasi diterima, jadi stok tidak bisa meleset dari
 *     pesanan — dan mitra tidak mengetik hal yang sama dua kali.
 *  2. Harga pokok memakai harga mitra yang benar-benar dibayar, dibaca
 *     dari tabel produk, bukan dari taksiran yang dikirim aplikasi.
 */

/**
 * Pecah botol yang masuk menjadi kumpulan per tanggal terima, lalu
 * kurangi dari yang tertua lebih dulu — sebagaimana orang menjual dawet:
 * yang datang duluan dihabiskan duluan. Yang tersisa karenanya adalah
 * botol termuda, dan umurnya bisa dipercaya.
 *
 * Dipisah dari pengambilan data supaya bisa diuji langsung.
 */
export function pecahBatch(
  masukPerTanggal: Array<[string, number]>,
  terpakai: number,
  hariIni: string
): Batch[] {
  let sisaPakai = Math.max(terpakai, 0);
  const batch: Batch[] = [];
  const urut = [...masukPerTanggal].sort((a, b) => a[0].localeCompare(b[0]));
  for (const [tanggal, jumlah] of urut) {
    const dipakai = Math.min(sisaPakai, jumlah);
    sisaPakai -= dipakai;
    const tersisa = jumlah - dipakai;
    if (tersisa <= 0) continue;
    const umur = selisihHari(tanggal, hariIni);
    batch.push({ tanggal, qty: tersisa, umur, kondisi: kondisiUmur(umur) });
  }
  return batch;
}

/** Sekumpulan botol dari satu tanggal penerimaan yang belum terjual. */
export interface Batch {
  tanggal: string; qty: number; umur: number; kondisi: KondisiBatch;
}

export interface BarisStok {
  produkId: string | null;
  nama: string; ukuran: string;
  masuk: number; terjual: number; koreksi: number; sisa: number;
  hargaMitra: number; hargaAnjuran: number;
  nilaiModal: number;
  /** Sisa botol dipecah menurut tanggal terimanya, tertua lebih dulu. */
  batch: Batch[];
  /** Botol yang sudah melewati masa simpan dan sebaiknya tidak dijual. */
  lewat: number;
  /** Botol yang masuk masa "sebaiknya habis hari ini juga". */
  segera: number;
  /** Umur botol tertua yang masih ada, dalam hari. */
  umurTertua: number | null;
}

export interface ItemJual { nama: string; ukuran: string; qty: number; hargaJual: number; hpp: number }
export interface Penjualan {
  id: string; kode: string; tanggal: string;
  pelanggan: string | null; catatan: string | null;
  totalBotol: number; omzet: number; hpp: number; laba: number;
  items: ItemJual[];
}

export interface Laba {
  omzet: number; hpp: number; laba: number; botol: number;
  margin: number; labaPerBotol: number; transaksi: number;
  perProduk: Array<{ nama: string; ukuran: string; botol: number; omzet: number; hpp: number; laba: number }>;
}

export interface Koreksi {
  id: string; nama: string; ukuran: string; qty: number;
  tipe: string; catatan: string | null; tanggal: string;
}

const n = (v: unknown) => Number(v) || 0;
const kunci = (nama: string, ukuran: string) => `${nama}|${ukuran}`;

/**
 * Stok per produk, dihitung dari tiga sumber: botol yang diterima lewat
 * pesanan, botol yang sudah dicatat terjual, dan koreksi.
 */
export async function getStok(mitraId: string): Promise<BarisStok[]> {
  if (!isAdminConfigured()) return [];
  const db = getSupabaseAdmin();

  const [produkRes, pesananRes, jualRes, koreksiRes] = await Promise.all([
    db.from('mitra_produk').select('id, rasa, ukuran, harga_mitra, harga_anjuran, aktif, urutan')
      .order('urutan', { ascending: true }),
    db.from('mitra_pesanan').select('id, status, tgl_diterima').eq('mitra_id', mitraId).limit(2000),
    db.from('mitra_penjualan').select('id').eq('mitra_id', mitraId).limit(5000),
    db.from('mitra_stok_koreksi').select('nama, ukuran, qty').eq('mitra_id', mitraId).limit(5000),
  ]);

  const diterima = ((pesananRes.data ?? []) as Record<string, unknown>[])
    .filter((p) => p.tgl_diterima && p.status !== 'dibatalkan');
  const pesananDiterima = diterima.map((p) => p.id as string);
  const tglTerima = new Map<string, string>();
  for (const p of diterima) tglTerima.set(p.id as string, String(p.tgl_diterima).slice(0, 10));
  const penjualanIds = ((jualRes.data ?? []) as Record<string, unknown>[]).map((p) => p.id as string);

  const [itemMasukRes, itemKeluarRes] = await Promise.all([
    pesananDiterima.length
      ? db.from('mitra_pesanan_item').select('pesanan_id, nama, ukuran, qty').in('pesanan_id', pesananDiterima).limit(20000)
      : Promise.resolve({ data: [] as unknown[] }),
    penjualanIds.length
      ? db.from('mitra_penjualan_item').select('nama, ukuran, qty').in('penjualan_id', penjualanIds).limit(20000)
      : Promise.resolve({ data: [] as unknown[] }),
  ]);

  const masuk = new Map<string, number>();
  // Botol dikelompokkan menurut tanggal terimanya, supaya umur sisa stok
  // bisa dihitung — tanpa itu peringatan masa simpan mustahil dibuat.
  const batchMentah = new Map<string, Map<string, number>>();
  for (const i of (itemMasukRes.data ?? []) as Record<string, unknown>[]) {
    const k = kunci(i.nama as string, i.ukuran as string);
    const qty = n(i.qty);
    masuk.set(k, (masuk.get(k) ?? 0) + qty);
    const tgl = tglTerima.get(i.pesanan_id as string) ?? '';
    if (!tgl) continue;
    const per = batchMentah.get(k) ?? new Map<string, number>();
    per.set(tgl, (per.get(tgl) ?? 0) + qty);
    batchMentah.set(k, per);
  }
  const keluar = new Map<string, number>();
  for (const i of (itemKeluarRes.data ?? []) as Record<string, unknown>[]) {
    const k = kunci(i.nama as string, i.ukuran as string);
    keluar.set(k, (keluar.get(k) ?? 0) + n(i.qty));
  }
  const koreksi = new Map<string, number>();
  for (const i of (koreksiRes.data ?? []) as Record<string, unknown>[]) {
    const k = kunci(i.nama as string, i.ukuran as string);
    koreksi.set(k, (koreksi.get(k) ?? 0) + n(i.qty));
  }

  const hariIni = hariIniWIB();

  const baris = ((produkRes.data ?? []) as Record<string, unknown>[]).map((p) => {
    const nama = p.rasa as string;
    const ukuran = p.ukuran as string;
    const k = kunci(nama, ukuran);
    const m = masuk.get(k) ?? 0;
    const t = keluar.get(k) ?? 0;
    const c = koreksi.get(k) ?? 0;
    const sisa = m - t + c;
    const hargaMitra = n(p.harga_mitra);

    // Penjualan dan koreksi negatif sama-sama mengurangi botol di tangan.
    const batch = pecahBatch(
      Array.from(batchMentah.get(k)?.entries() ?? []), t - c, hariIni
    );

    return {
      produkId: p.id as string, nama, ukuran,
      masuk: m, terjual: t, koreksi: c, sisa,
      hargaMitra, hargaAnjuran: n(p.harga_anjuran),
      nilaiModal: Math.max(sisa, 0) * hargaMitra,
      batch,
      lewat: batch.filter((b) => b.kondisi === 'lewat').reduce((a, b) => a + b.qty, 0),
      segera: batch.filter((b) => b.kondisi === 'segera').reduce((a, b) => a + b.qty, 0),
      umurTertua: batch.length ? batch[0].umur : null,
      aktif: p.aktif !== false,
    };
  });

  // Produk yang sudah dinonaktifkan tetap tampil selama masih ada jejaknya,
  // supaya botol yang nyata-nyata di tangan mitra tidak menghilang dari layar.
  return baris
    .filter((b) => b.aktif || b.sisa !== 0 || b.masuk > 0)
    .map(({ aktif: _aktif, ...sisanya }) => sisanya);
}

/** Penjualan mitra, terbaru lebih dulu. */
export async function getPenjualan(mitraId: string, batas = 60): Promise<Penjualan[]> {
  if (!isAdminConfigured()) return [];
  const db = getSupabaseAdmin();
  const { data, error } = await db.from('mitra_penjualan')
    .select('id, kode, tanggal, pelanggan, catatan, total_botol, omzet, hpp, created_at')
    .eq('mitra_id', mitraId)
    .order('tanggal', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(batas);
  if (error || !data || data.length === 0) return [];

  const ids = (data as Record<string, unknown>[]).map((d) => d.id as string);
  const { data: itemRows } = await db.from('mitra_penjualan_item')
    .select('penjualan_id, nama, ukuran, qty, harga_jual, hpp').in('penjualan_id', ids);

  const per = new Map<string, ItemJual[]>();
  for (const i of (itemRows ?? []) as Record<string, unknown>[]) {
    const k = i.penjualan_id as string;
    const l = per.get(k) ?? [];
    l.push({
      nama: i.nama as string, ukuran: i.ukuran as string,
      qty: n(i.qty), hargaJual: n(i.harga_jual), hpp: n(i.hpp),
    });
    per.set(k, l);
  }

  return (data as Record<string, unknown>[]).map((d) => ({
    id: d.id as string,
    kode: d.kode as string,
    tanggal: String(d.tanggal ?? '').slice(0, 10),
    pelanggan: (d.pelanggan as string) || null,
    catatan: (d.catatan as string) || null,
    totalBotol: n(d.total_botol),
    omzet: n(d.omzet),
    hpp: n(d.hpp),
    laba: n(d.omzet) - n(d.hpp),
    items: per.get(d.id as string) ?? [],
  }));
}

/** Koreksi stok terakhir, untuk ditampilkan sebagai jejak. */
export async function getKoreksi(mitraId: string, batas = 30): Promise<Koreksi[]> {
  if (!isAdminConfigured()) return [];
  const { data } = await getSupabaseAdmin().from('mitra_stok_koreksi')
    .select('id, nama, ukuran, qty, tipe, catatan, tanggal')
    .eq('mitra_id', mitraId)
    .order('tanggal', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(batas);
  return ((data ?? []) as Record<string, unknown>[]).map((k) => ({
    id: k.id as string, nama: k.nama as string, ukuran: k.ukuran as string,
    qty: n(k.qty), tipe: (k.tipe as string) || 'lainnya',
    catatan: (k.catatan as string) || null, tanggal: String(k.tanggal ?? '').slice(0, 10),
  }));
}

/** Laba untuk rentang tanggal; dihitung dari baris penjualan, bukan total simpanan. */
export function hitungLaba(penjualan: Penjualan[], dari: string | null, sampai: string | null): Laba {
  const hasil: Laba = {
    omzet: 0, hpp: 0, laba: 0, botol: 0, margin: 0, labaPerBotol: 0, transaksi: 0, perProduk: [],
  };
  const per = new Map<string, Laba['perProduk'][number]>();

  for (const p of penjualan) {
    if (dari && p.tanggal < dari) continue;
    if (sampai && p.tanggal > sampai) continue;
    hasil.transaksi += 1;
    hasil.omzet += p.omzet;
    hasil.hpp += p.hpp;
    hasil.botol += p.totalBotol;
    for (const i of p.items) {
      const k = kunci(i.nama, i.ukuran);
      const b = per.get(k) ?? { nama: i.nama, ukuran: i.ukuran, botol: 0, omzet: 0, hpp: 0, laba: 0 };
      b.botol += i.qty;
      b.omzet += i.qty * i.hargaJual;
      b.hpp += i.qty * i.hpp;
      b.laba = b.omzet - b.hpp;
      per.set(k, b);
    }
  }

  hasil.laba = hasil.omzet - hasil.hpp;
  hasil.margin = hasil.omzet > 0 ? Math.round((hasil.laba / hasil.omzet) * 1000) / 10 : 0;
  hasil.labaPerBotol = hasil.botol > 0 ? Math.round(hasil.laba / hasil.botol) : 0;
  hasil.perProduk = Array.from(per.values()).sort((a, b) => b.laba - a.laba);
  return hasil;
}

const PESAN: Record<string, string> = {
  MITRA_TIDAK_DITEMUKAN: 'Mitra tidak ditemukan.',
  TANGGAL_DI_MASA_DEPAN: 'Tanggal penjualan tidak boleh melewati hari ini.',
  PRODUK_TIDAK_VALID: 'Ada produk yang sudah tidak berlaku. Muat ulang halamannya.',
  KOSONG: 'Belum ada botol yang diisi jumlahnya.',
  PENJUALAN_TIDAK_DITEMUKAN: 'Catatan penjualan itu tidak ditemukan.',
};

function terjemahkan(pesan: string): string {
  const bagian = pesan.split(':');
  if (bagian[0] === 'STOK_KURANG') {
    const [, nama, ukuran, sisa] = bagian;
    return `Stok ${nama} ${ukuran} ml tinggal ${sisa} botol — tidak cukup untuk jumlah yang kamu isi.`;
  }
  if (bagian[0] === 'HARGA_KOSONG') return `Harga jual ${bagian[1]} belum diisi.`;
  return PESAN[bagian[0]] ?? 'Penjualan gagal disimpan.';
}

export async function catatPenjualan(args: {
  mitraId: string; tanggal: string; pelanggan: string; catatan: string;
  items: Array<{ produkId: string; qty: number; hargaJual: number }>;
}): Promise<{ ok: boolean; error?: string; kode?: string; laba?: number; omzet?: number }> {
  if (!isAdminConfigured()) return { ok: false, error: 'Server belum dikonfigurasi.' };
  const { data, error } = await getSupabaseAdmin().rpc('mitra_catat_penjualan', {
    p_mitra_id: args.mitraId,
    p_tanggal: /^\d{4}-\d{2}-\d{2}$/.test(args.tanggal) ? args.tanggal : hariIniWIB(),
    p_pelanggan: args.pelanggan || null,
    p_catatan: args.catatan || null,
    p_items: args.items.map((i) => ({
      produk_id: i.produkId, qty: Math.round(i.qty), harga_jual: Math.round(i.hargaJual),
    })),
  });
  if (error) return { ok: false, error: terjemahkan(error.message || '') };
  const h = (data ?? {}) as { kode?: string; laba?: number; omzet?: number };
  return { ok: true, kode: h.kode, laba: h.laba, omzet: h.omzet };
}

export async function hapusPenjualan(mitraId: string, id: string): Promise<{ ok: boolean; error?: string }> {
  if (!isAdminConfigured()) return { ok: false, error: 'Server belum dikonfigurasi.' };
  const { error } = await getSupabaseAdmin()
    .rpc('mitra_hapus_penjualan', { p_mitra_id: mitraId, p_penjualan_id: id });
  if (error) return { ok: false, error: terjemahkan(error.message || '') };
  return { ok: true };
}

export async function catatKoreksi(args: {
  mitraId: string; nama: string; ukuran: string; qty: number; tipe: string; catatan: string;
}): Promise<{ ok: boolean; error?: string }> {
  if (!isAdminConfigured()) return { ok: false, error: 'Server belum dikonfigurasi.' };
  if (!args.qty) return { ok: false, error: 'Jumlah koreksi belum diisi.' };
  const { error } = await getSupabaseAdmin().from('mitra_stok_koreksi').insert({
    mitra_id: args.mitraId, nama: args.nama, ukuran: args.ukuran,
    qty: Math.round(args.qty), tipe: args.tipe,
    catatan: args.catatan || null, tanggal: hariIniWIB(),
  });
  return error ? { ok: false, error: 'Koreksi gagal disimpan.' } : { ok: true };
}
