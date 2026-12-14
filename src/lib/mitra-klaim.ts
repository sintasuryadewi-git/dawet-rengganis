import { getSupabaseAdmin, isAdminConfigured } from './supabaseAdmin';
import type { StatusKlaim } from './mitra-bisnis';
import { BATAS_KLAIM_HARI } from './mitra-bisnis';

/**
 * Klaim barang rusak (SERVER-ONLY).
 *
 * Ini satu-satunya jalan membatalkan nilai pesanan yang saldonya sudah
 * terpotong, jadi pintunya sempit dengan sengaja: harus ada bukti, bukti
 * harus punya waktu rekam, dan hanya owner yang memutuskan. Pemeriksaan
 * batas waktu dan keabsahan bukti ada di fungsi SQL, bukan di sini, supaya
 * tidak bisa dilewati oleh pemanggil mana pun.
 */

export interface Klaim {
  id: string;
  mitraId: string;
  mitraNama: string;
  mitraHp: string | null;
  pesananId: string;
  pesananKode: string;
  pesananSubtotal: number;
  pesananTotalBotol: number;
  tglDiterima: string | null;
  jumlahBotol: number;
  nama: string | null;
  ukuran: string | null;
  deskripsi: string;
  buktiUrl: string;
  buktiTipe: 'video' | 'foto';
  buktiWaktu: string | null;
  status: StatusKlaim;
  nominalGanti: number;
  alasan: string | null;
  diputusOleh: string | null;
  diputusPada: string | null;
  dibuatPada: string;
}

const KOLOM =
  'id, mitra_id, pesanan_id, jumlah_botol, nama, ukuran, deskripsi, bukti_url, bukti_tipe, bukti_waktu, ' +
  'status, nominal_ganti, alasan, diputus_oleh, diputus_at, created_at, ' +
  'mitra_dropship(nama, no_hp), mitra_pesanan(kode, subtotal, total_botol, tgl_diterima)';

function petakan(r: Record<string, unknown>): Klaim {
  const mitra = (r.mitra_dropship ?? {}) as Record<string, unknown>;
  const pesanan = (r.mitra_pesanan ?? {}) as Record<string, unknown>;
  return {
    id: r.id as string,
    mitraId: r.mitra_id as string,
    mitraNama: (mitra.nama as string) ?? '—',
    mitraHp: (mitra.no_hp as string) ?? null,
    pesananId: r.pesanan_id as string,
    pesananKode: (pesanan.kode as string) ?? '—',
    pesananSubtotal: Number(pesanan.subtotal) || 0,
    pesananTotalBotol: Number(pesanan.total_botol) || 0,
    tglDiterima: (pesanan.tgl_diterima as string) || null,
    jumlahBotol: Number(r.jumlah_botol) || 0,
    nama: (r.nama as string) || null,
    ukuran: (r.ukuran as string) || null,
    deskripsi: (r.deskripsi as string) || '',
    buktiUrl: (r.bukti_url as string) || '',
    buktiTipe: ((r.bukti_tipe as string) === 'foto' ? 'foto' : 'video'),
    buktiWaktu: (r.bukti_waktu as string) || null,
    status: ((r.status as StatusKlaim) || 'menunggu'),
    nominalGanti: Number(r.nominal_ganti) || 0,
    alasan: (r.alasan as string) || null,
    diputusOleh: (r.diputus_oleh as string) || null,
    diputusPada: (r.diputus_at as string) || null,
    dibuatPada: String(r.created_at ?? ''),
  };
}

/** Klaim milik satu mitra. */
export async function getKlaimMitra(mitraId: string): Promise<Klaim[]> {
  if (!isAdminConfigured()) return [];
  const { data, error } = await getSupabaseAdmin()
    .from('mitra_klaim').select(KOLOM)
    .eq('mitra_id', mitraId)
    .order('created_at', { ascending: false }).limit(30);
  if (error || !data) return [];
  return (data as unknown as Record<string, unknown>[]).map(petakan);
}

/** Seluruh klaim untuk sisi admin; yang menunggu diletakkan paling awal. */
export async function getSemuaKlaim(status?: string): Promise<Klaim[]> {
  if (!isAdminConfigured()) return [];
  let q = getSupabaseAdmin().from('mitra_klaim').select(KOLOM);
  if (status && status !== 'semua') q = q.eq('status', status);
  const { data, error } = await q.order('created_at', { ascending: true }).limit(200);
  if (error || !data) return [];
  const rows = (data as unknown as Record<string, unknown>[]).map(petakan);
  return rows.sort((a, b) => {
    const am = a.status === 'menunggu' ? 0 : 1;
    const bm = b.status === 'menunggu' ? 0 : 1;
    return am !== bm ? am - bm : a.dibuatPada.localeCompare(b.dibuatPada);
  });
}

const PESAN: Record<string, string> = {
  PESANAN_TIDAK_DITEMUKAN: 'Pesanan tidak ditemukan.',
  BELUM_DITERIMA: 'Pesanan ini belum kamu tandai diterima, jadi batas klaimnya belum mulai berjalan.',
  BUKTI_KOSONG: 'Bukti video atau foto wajib diunggah.',
  BUKTI_TANPA_WAKTU:
    'Berkas yang kamu pilih tidak punya waktu rekam, jadi tidak bisa dipakai sebagai bukti. ' +
    'Rekam ulang langsung dari kamera, jangan kirim ulang hasil unduhan dari chat.',
  BUKTI_WAKTU_TIDAK_MASUK_AKAL:
    'Waktu rekam berkas ini di luar masa klaim — bukti harus direkam setelah barang sampai.',
  KLAIM_SUDAH_ADA: 'Masih ada klaim untuk pesanan ini yang menunggu keputusan.',
  PRODUK_BUKAN_DARI_PESANAN_INI: 'Produk itu tidak ada di pesanan ini.',
};

function terjemahkan(pesan: string): string {
  const [kode, detail] = pesan.split(':');
  if (kode === 'LEWAT_BATAS') {
    return `Batas klaim ${detail || BATAS_KLAIM_HARI} hari sejak barang diterima sudah lewat.`;
  }
  if (kode === 'JUMLAH_TIDAK_VALID') {
    return `Jumlah botol rusak harus antara 1 dan ${detail || '—'} — sebanyak yang ada di pesanan itu.`;
  }
  return PESAN[kode] ?? 'Klaim gagal diajukan.';
}

/** Mitra mengajukan klaim. */
export async function ajukanKlaim(args: {
  mitraId: string;
  pesananId: string;
  jumlahBotol: number;
  nama: string | null;
  ukuran: string | null;
  deskripsi: string;
  buktiUrl: string;
  buktiTipe: string;
  buktiWaktu: string | null;
}): Promise<{ ok: boolean; error?: string; klaimId?: string }> {
  if (!isAdminConfigured()) return { ok: false, error: 'Server belum dikonfigurasi.' };
  const { data, error } = await getSupabaseAdmin().rpc('mitra_ajukan_klaim', {
    p_mitra_id: args.mitraId,
    p_pesanan_id: args.pesananId,
    p_jumlah_botol: args.jumlahBotol,
    p_deskripsi: args.deskripsi,
    p_bukti_url: args.buktiUrl,
    p_bukti_tipe: args.buktiTipe,
    p_bukti_waktu: args.buktiWaktu,
    p_batas_hari: BATAS_KLAIM_HARI,
    p_nama: args.nama,
    p_ukuran: args.ukuran,
  });
  if (error) return { ok: false, error: terjemahkan(error.message || '') };
  const hasil = (data ?? {}) as { klaim_id?: string };
  return { ok: true, klaimId: hasil.klaim_id };
}

/** Owner memutuskan klaim. Disetujui berarti ganti rugi masuk ke saldo mitra. */
export async function putuskanKlaim(args: {
  klaimId: string;
  setuju: boolean;
  nominal: number;
  alasan: string;
  oleh: string;
}): Promise<{ ok: boolean; error?: string; stokDisesuaikan?: boolean }> {
  if (!isAdminConfigured()) return { ok: false, error: 'Server belum dikonfigurasi.' };
  const { data, error } = await getSupabaseAdmin().rpc('mitra_putuskan_klaim', {
    p_klaim_id: args.klaimId,
    p_setuju: args.setuju,
    p_nominal: Math.max(0, Math.round(args.nominal || 0)),
    p_alasan: args.alasan || null,
    p_oleh: args.oleh,
  });
  if (!error) {
    const h = (data ?? {}) as { stok_disesuaikan?: boolean };
    return { ok: true, stokDisesuaikan: Boolean(h.stok_disesuaikan) };
  }
  const [kode, detail] = (error.message || '').split(':');
  if (kode === 'KLAIM_SUDAH_DIPUTUS') return { ok: false, error: 'Klaim ini sudah diputus sebelumnya.' };
  if (kode === 'NOMINAL_KOSONG') return { ok: false, error: 'Isi nominal ganti rugi dulu.' };
  if (kode === 'NOMINAL_LEBIH_BESAR_DARI_PESANAN') {
    return { ok: false, error: `Ganti rugi tidak boleh melebihi nilai pesanan (${detail}).` };
  }
  return { ok: false, error: 'Keputusan gagal disimpan.' };
}

/** Owner memberi cashback; langsung menjadi saldo yang bisa dibelanjakan. */
export async function beriCashback(args: {
  mitraId: string; nominal: number; keterangan: string; oleh: string;
}): Promise<{ ok: boolean; error?: string }> {
  if (!isAdminConfigured()) return { ok: false, error: 'Server belum dikonfigurasi.' };
  const { error } = await getSupabaseAdmin().rpc('mitra_beri_cashback', {
    p_mitra_id: args.mitraId,
    p_nominal: Math.round(args.nominal || 0),
    p_keterangan: args.keterangan || 'Cashback',
    p_oleh: args.oleh,
  });
  if (!error) return { ok: true };
  if ((error.message || '').startsWith('NOMINAL_TIDAK_VALID')) {
    return { ok: false, error: 'Nominal cashback harus lebih dari nol.' };
  }
  return { ok: false, error: 'Cashback gagal disimpan.' };
}
