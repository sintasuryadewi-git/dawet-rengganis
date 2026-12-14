import { getSupabaseAdmin, isAdminConfigured } from './supabaseAdmin';
import { MIN_BOTOL_PER_PESANAN, StatusPesanan } from './mitra-bisnis';

/**
 * Akses data Fase A (SERVER-ONLY).
 *
 * Dua aturan yang dipegang di sini dan tidak boleh pindah ke klien:
 *  1. mitra_id selalu berasal dari sesi, tidak pernah dari body permintaan.
 *  2. Harga selalu dibaca dari tabel, tidak pernah dari apa yang dikirim klien.
 */

export interface Produk {
  id: string; rasa: string; ukuran: string;
  hargaMitra: number; hargaAnjuran: number; imageUrl: string | null;
}
export interface Mutasi {
  id: string; tanggal: string; keterangan: string;
  tipe: string; nominal: number; status: string; ref: string | null;
}
export interface SaldoMitra { saldo: number; tertahan: number; mutasi: Mutasi[] }
export interface ItemPesanan { nama: string; ukuran: string; qty: number; harga: number }
export interface Pesanan {
  id: string; kode: string; tanggal: string; metode: string;
  tanggalTerima: string | null; alamat: string | null; catatan: string | null;
  totalBotol: number; subtotal: number; status: StatusPesanan;
  kurir: string | null; tglKirim: string | null; tglDiterima: string | null;
  items: ItemPesanan[];
}

export async function getKatalog(): Promise<Produk[]> {
  if (!isAdminConfigured()) return [];
  const { data, error } = await getSupabaseAdmin()
    .from('mitra_produk')
    .select('id, rasa, ukuran, harga_mitra, harga_anjuran, image_url')
    .eq('aktif', true)
    .order('urutan', { ascending: true });
  if (error || !data) return [];
  return data.map((p) => ({
    id: p.id as string,
    rasa: p.rasa as string,
    ukuran: p.ukuran as string,
    hargaMitra: Number(p.harga_mitra) || 0,
    hargaAnjuran: Number(p.harga_anjuran) || 0,
    imageUrl: (p.image_url as string) || null,
  }));
}

export async function getSaldo(mitraId: string): Promise<SaldoMitra> {
  if (!isAdminConfigured()) return { saldo: 0, tertahan: 0, mutasi: [] };
  const { data, error } = await getSupabaseAdmin()
    .from('mitra_saldo')
    .select('id, tanggal, keterangan, tipe, nominal, status, ref')
    .eq('mitra_id', mitraId)
    .order('created_at', { ascending: false })
    .limit(100);
  if (error || !data) return { saldo: 0, tertahan: 0, mutasi: [] };

  const mutasi: Mutasi[] = data.map((m) => ({
    id: m.id as string,
    tanggal: (m.tanggal as string) ?? '',
    keterangan: m.keterangan as string,
    tipe: m.tipe as string,
    nominal: Number(m.nominal) || 0,
    status: m.status as string,
    ref: (m.ref as string) || null,
  }));
  // Saldo hanya dari mutasi terverifikasi; top-up yang belum dicek admin
  // ditampilkan terpisah sebagai "tertahan" supaya tidak menyesatkan.
  const saldo = mutasi.filter((m) => m.status === 'verified').reduce((a, m) => a + m.nominal, 0);
  const tertahan = mutasi.filter((m) => m.status === 'pending' && m.nominal > 0)
    .reduce((a, m) => a + m.nominal, 0);
  return { saldo, tertahan, mutasi };
}

export async function getPesanan(mitraId: string): Promise<Pesanan[]> {
  if (!isAdminConfigured()) return [];
  const supabaseAdmin = getSupabaseAdmin();
  const { data, error } = await supabaseAdmin
    .from('mitra_pesanan')
    .select('id, kode, created_at, metode, tanggal_terima, alamat, catatan, total_botol, subtotal, status, kurir, tgl_kirim, tgl_diterima')
    .eq('mitra_id', mitraId)
    .order('created_at', { ascending: false })
    .limit(50);
  if (error || !data || data.length === 0) return [];

  const ids = data.map((p) => p.id as string);
  const { data: itemRows } = await supabaseAdmin
    .from('mitra_pesanan_item')
    .select('pesanan_id, nama, ukuran, qty, harga')
    .in('pesanan_id', ids);

  const perPesanan = new Map<string, ItemPesanan[]>();
  (itemRows || []).forEach((i) => {
    const key = i.pesanan_id as string;
    const daftar = perPesanan.get(key) || [];
    daftar.push({
      nama: i.nama as string, ukuran: i.ukuran as string,
      qty: Number(i.qty) || 0, harga: Number(i.harga) || 0,
    });
    perPesanan.set(key, daftar);
  });

  return data.map((p) => ({
    id: p.id as string,
    kode: p.kode as string,
    tanggal: String(p.created_at ?? '').slice(0, 10),
    metode: (p.metode as string) || 'kirim',
    tanggalTerima: (p.tanggal_terima as string) || null,
    alamat: (p.alamat as string) || null,
    catatan: (p.catatan as string) || null,
    totalBotol: Number(p.total_botol) || 0,
    subtotal: Number(p.subtotal) || 0,
    status: (p.status as StatusPesanan) || 'menunggu_konfirmasi',
    kurir: (p.kurir as string) || null,
    tglKirim: (p.tgl_kirim as string) || null,
    tglDiterima: (p.tgl_diterima as string) || null,
    items: perPesanan.get(p.id as string) || [],
  }));
}

export type HasilPesanan =
  | { ok: true; kode: string; subtotal: number; totalBotol: number; saldoSisa: number }
  | { ok: false; kode: 'MIN_BOTOL' | 'SALDO_KURANG' | 'PRODUK_TIDAK_VALID' | 'GAGAL'; pesan: string; kurang?: number };

/**
 * Membuat pesanan lewat fungsi SQL supaya pemeriksaan saldo, pemotongan
 * saldo, dan penulisan pesanan terjadi dalam satu transaksi. Tanpa itu,
 * dua pesanan yang dikirim bersamaan bisa sama-sama lolos dan membuat
 * saldo mitra menjadi minus.
 */
export async function buatPesanan(
  mitraId: string,
  input: {
    metode: 'kirim' | 'ambil';
    tanggalTerima: string | null;
    alamat: string | null;
    catatan: string | null;
    items: { produkId: string; qty: number }[];
  },
): Promise<HasilPesanan> {
  if (!isAdminConfigured()) return { ok: false, kode: 'GAGAL', pesan: 'Server belum siap.' };

  const { data, error } = await getSupabaseAdmin().rpc('mitra_buat_pesanan', {
    p_mitra_id: mitraId,
    p_metode: input.metode,
    p_tanggal_terima: input.tanggalTerima,
    p_alamat: input.alamat,
    p_catatan: input.catatan,
    p_items: input.items.map((i) => ({ produk_id: i.produkId, qty: Math.max(0, Math.round(i.qty)) })),
    p_min_botol: MIN_BOTOL_PER_PESANAN,
  });

  if (error) {
    const m = error.message || '';
    if (m.includes('MIN_BOTOL')) {
      const kurang = Number(m.split('MIN_BOTOL:')[1]) || 0;
      return {
        ok: false, kode: 'MIN_BOTOL', kurang,
        pesan: `Minimum pembelian ${MIN_BOTOL_PER_PESANAN} botol per pesanan — kurang ${kurang} botol lagi.`,
      };
    }
    if (m.includes('SALDO_KURANG')) {
      const kurang = Number(m.split('SALDO_KURANG:')[1]) || 0;
      return {
        ok: false, kode: 'SALDO_KURANG', kurang,
        pesan: 'Saldo belum mencukupi. Top up dulu sebelum memesan.',
      };
    }
    if (m.includes('PRODUK_TIDAK_VALID')) {
      return { ok: false, kode: 'PRODUK_TIDAK_VALID', pesan: 'Ada produk yang sudah tidak tersedia.' };
    }
    return { ok: false, kode: 'GAGAL', pesan: 'Pesanan gagal disimpan. Coba lagi sebentar.' };
  }

  const hasil = (data || {}) as Record<string, unknown>;
  return {
    ok: true,
    kode: String(hasil.kode ?? ''),
    subtotal: Number(hasil.subtotal) || 0,
    totalBotol: Number(hasil.total_botol) || 0,
    saldoSisa: Number(hasil.saldo_sisa) || 0,
  };
}

/**
 * Mitra menandai barang sudah diterima. Hanya pesanan miliknya sendiri dan
 * hanya yang berstatus 'dikirim' — admin tidak pernah menutup pesanan sepihak.
 */
export async function konfirmasiTerima(mitraId: string, pesananId: string, tanggal: string): Promise<boolean> {
  if (!isAdminConfigured()) return false;
  const { data, error } = await getSupabaseAdmin()
    .from('mitra_pesanan')
    .update({ status: 'selesai', tgl_diterima: tanggal })
    .eq('id', pesananId)
    .eq('mitra_id', mitraId)
    .eq('status', 'dikirim')
    .select('id');
  return !error && Array.isArray(data) && data.length > 0;
}

/* ---------- SISI ADMIN ---------- */

export interface PesananAdmin extends Pesanan {
  mitraId: string; mitraNama: string; mitraHp: string | null; mitraKota: string | null;
}

/** Seluruh pesanan mitra untuk dashboard admin. */
export async function getSemuaPesanan(status?: string): Promise<PesananAdmin[]> {
  if (!isAdminConfigured()) return [];
  const supabaseAdmin = getSupabaseAdmin();
  let q = supabaseAdmin
    .from('mitra_pesanan')
    .select('id, kode, created_at, metode, tanggal_terima, alamat, catatan, total_botol, subtotal, status, kurir, tgl_kirim, tgl_diterima, mitra_id, mitra_dropship(nama, no_hp, kota)');
  if (status && status !== 'semua') q = q.eq('status', status);
  const { data, error } = await q.order('created_at', { ascending: false }).limit(200);
  if (error || !data || data.length === 0) return [];

  const ids = data.map((p) => p.id as string);
  const { data: itemRows } = await supabaseAdmin
    .from('mitra_pesanan_item')
    .select('pesanan_id, nama, ukuran, qty, harga')
    .in('pesanan_id', ids);

  const perPesanan = new Map<string, ItemPesanan[]>();
  (itemRows || []).forEach((i) => {
    const key = i.pesanan_id as string;
    const daftar = perPesanan.get(key) || [];
    daftar.push({ nama: i.nama as string, ukuran: i.ukuran as string, qty: Number(i.qty) || 0, harga: Number(i.harga) || 0 });
    perPesanan.set(key, daftar);
  });

  return (data as unknown as Record<string, unknown>[]).map((p) => {
    const m = (p.mitra_dropship ?? {}) as Record<string, unknown>;
    return {
      id: p.id as string,
      kode: p.kode as string,
      tanggal: String(p.created_at ?? '').slice(0, 10),
      metode: (p.metode as string) || 'kirim',
      tanggalTerima: (p.tanggal_terima as string) || null,
      alamat: (p.alamat as string) || null,
      catatan: (p.catatan as string) || null,
      totalBotol: Number(p.total_botol) || 0,
      subtotal: Number(p.subtotal) || 0,
      status: (p.status as StatusPesanan) || 'menunggu_konfirmasi',
      kurir: (p.kurir as string) || null,
      tglKirim: (p.tgl_kirim as string) || null,
      tglDiterima: (p.tgl_diterima as string) || null,
      items: perPesanan.get(p.id as string) || [],
      mitraId: p.mitra_id as string,
      mitraNama: (m.nama as string) ?? '—',
      mitraHp: (m.no_hp as string) ?? null,
      mitraKota: (m.kota as string) ?? null,
    };
  });
}

/** Admin mengonfirmasi pesanan: menunggu_konfirmasi -> diproses. */
export async function konfirmasiPesanan(pesananId: string): Promise<boolean> {
  if (!isAdminConfigured()) return false;
  const { data, error } = await getSupabaseAdmin()
    .from('mitra_pesanan')
    .update({ status: 'diproses' })
    .eq('id', pesananId)
    .eq('status', 'menunggu_konfirmasi')
    .select('id');
  return !error && Array.isArray(data) && data.length > 0;
}

/** Admin menandai pesanan dikirim: diproses -> dikirim. */
export async function tandaiDikirim(
  pesananId: string, kurir: string, tglKirim: string | null,
): Promise<boolean> {
  if (!isAdminConfigured()) return false;
  const { data, error } = await getSupabaseAdmin()
    .from('mitra_pesanan')
    .update({ status: 'dikirim', kurir, tgl_kirim: tglKirim })
    .eq('id', pesananId)
    .eq('status', 'diproses')
    .select('id');
  return !error && Array.isArray(data) && data.length > 0;
}

/**
 * Pembatalan oleh owner. Memakai fungsi SQL supaya perubahan status dan
 * pengembalian saldo terjadi dalam satu transaksi — kalau dipisah, pesanan
 * bisa batal tanpa saldo kembali, atau saldo kembali dua kali.
 */
export async function batalkanPesanan(
  pesananId: string, alasan: string,
): Promise<{ ok: true; dikembalikan: number; saldoBaru: number } | { ok: false; pesan: string }> {
  if (!isAdminConfigured()) return { ok: false, pesan: 'Server belum siap.' };
  const { data, error } = await getSupabaseAdmin()
    .rpc('mitra_batalkan_pesanan', { p_pesanan_id: pesananId, p_alasan: alasan });
  if (error) {
    const m = error.message || '';
    if (m.includes('TIDAK_BISA_DIBATALKAN')) {
      return { ok: false, pesan: 'Pesanan ini sudah dikirim atau sudah selesai, jadi tidak bisa dibatalkan.' };
    }
    return { ok: false, pesan: 'Pembatalan gagal. Coba lagi sebentar.' };
  }
  const h = (data || {}) as Record<string, unknown>;
  return { ok: true, dikembalikan: Number(h.dikembalikan) || 0, saldoBaru: Number(h.saldo_baru) || 0 };
}
