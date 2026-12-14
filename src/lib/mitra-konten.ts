import { getSupabaseAdmin, isAdminConfigured } from './supabaseAdmin';
import { hariIniWIB, selisihHari } from './mitra-bisnis';

/**
 * Materi & alat jualan mitra (SERVER-ONLY).
 *
 * Caption disimpan dengan penanda, bukan dengan nama mitra yang sudah
 * tertulis. Satu materi dipakai banyak mitra; menulis namanya di
 * penyimpanan berarti membuat satu salinan per mitra, dan salinan itu
 * akan basi begitu captionnya diperbaiki.
 */

export type Kategori = 'sosmed' | 'katalog' | 'flyer';

export interface Konten {
  id: string;
  kategori: Kategori;
  jenis: string;
  format: string;
  judul: string;
  deskripsi: string | null;
  caption: string | null;
  hashtag: string | null;
  berkasUrl: string | null;
  thumbUrl: string | null;
  tanggalTayang: string | null;
  urutan: number;
  /** Benar bila mitra ini sudah menandainya diposting. */
  sudahDiposting: boolean;
  tanggalPosting: string | null;
}

export interface RingkasKonsistensi {
  hariTerisi: number;        // dari 7 hari terakhir
  totalHari: number;
  belumDipakai: number;      // materi sosmed yang belum ditandai
  beruntun: number;          // hari berturut-turut sampai hari ini
}

export const LABEL_JENIS: Record<string, string> = {
  promo: 'Promo', edukasi: 'Edukasi', testimoni: 'Testimoni',
  resep: 'Resep & sajian', dapur: 'Di balik dapur', penawaran: 'Penawaran pusat',
};

export const LABEL_FORMAT: Record<string, string> = {
  foto: 'Foto', video: 'Video', carousel: 'Carousel',
  story: 'Story', teks: 'Teks saja', pdf: 'PDF',
};

/**
 * Isi penanda pada caption dengan data mitra.
 * Penandanya sengaja berbahasa Indonesia supaya orang yang menulis
 * caption di dashboard admin paham tanpa perlu diajari.
 */
export function isiCaption(
  caption: string | null,
  mitra: { nama: string; noHp: string; kota: string | null }
): string {
  if (!caption) return '';
  const wa = (mitra.noHp || '').replace(/\D/g, '').replace(/^0/, '62');
  return caption
    .replace(/\{nama\}/g, mitra.nama)
    .replace(/\{hp\}/g, mitra.noHp)
    .replace(/\{wa\}/g, wa ? `wa.me/${wa}` : '')
    .replace(/\{kota\}/g, mitra.kota || '');
}

const petakan = (r: Record<string, unknown>, posting: Map<string, string>): Konten => ({
  id: r.id as string,
  kategori: ((r.kategori as Kategori) || 'sosmed'),
  jenis: (r.jenis as string) || 'promo',
  format: (r.format as string) || 'foto',
  judul: (r.judul as string) || '—',
  deskripsi: (r.deskripsi as string) || null,
  caption: (r.caption as string) || null,
  hashtag: (r.hashtag as string) || null,
  berkasUrl: (r.berkas_url as string) || null,
  thumbUrl: (r.thumb_url as string) || null,
  tanggalTayang: (r.tanggal_tayang as string) || null,
  urutan: Number(r.urutan) || 0,
  sudahDiposting: posting.has(r.id as string),
  tanggalPosting: posting.get(r.id as string) ?? null,
});

/** Semua materi aktif, ditandai mana yang sudah diposting mitra ini. */
export async function getKonten(mitraId: string): Promise<Konten[]> {
  if (!isAdminConfigured()) return [];
  const db = getSupabaseAdmin();
  const [kontenRes, postRes] = await Promise.all([
    db.from('mitra_konten')
      .select('id, kategori, jenis, format, judul, deskripsi, caption, hashtag, berkas_url, thumb_url, tanggal_tayang, urutan')
      .eq('aktif', true)
      .order('urutan', { ascending: true })
      .order('created_at', { ascending: false })
      .limit(500),
    db.from('mitra_konten_posting').select('konten_id, tanggal').eq('mitra_id', mitraId).limit(1000),
  ]);

  const posting = new Map<string, string>();
  for (const p of (postRes.data ?? []) as Record<string, unknown>[]) {
    posting.set(p.konten_id as string, String(p.tanggal ?? '').slice(0, 10));
  }
  return ((kontenRes.data ?? []) as Record<string, unknown>[]).map((r) => petakan(r, posting));
}

/** Materi untuk hari ini: yang dijadwalkan hari ini, atau yang bebas waktu. */
export function kontenHariIni(semua: Konten[], hari = hariIniWIB()): Konten[] {
  const terjadwal = semua.filter((k) => k.kategori === 'sosmed' && k.tanggalTayang === hari);
  if (terjadwal.length) return terjadwal;
  // Tidak ada yang dijadwalkan: tawarkan yang belum pernah dipakai, supaya
  // pilihan hari ini tidak pernah kosong dan tidak itu-itu saja.
  return semua
    .filter((k) => k.kategori === 'sosmed' && !k.tanggalTayang && !k.sudahDiposting)
    .slice(0, 6);
}

/** Tujuh hari ke depan beserta materi yang dijadwalkan di tiap hari. */
export function kalender(semua: Konten[], hari = hariIniWIB()): Array<{ tanggal: string; konten: Konten[] }> {
  const mulai = Date.parse(hari + 'T00:00:00Z');
  return Array.from({ length: 7 }, (_, i) => {
    const tanggal = new Date(mulai + i * 86_400_000).toISOString().slice(0, 10);
    return { tanggal, konten: semua.filter((k) => k.tanggalTayang === tanggal) };
  });
}

/** Hitungan konsistensi tujuh hari terakhir. */
export function konsistensi(semua: Konten[], hari = hariIniWIB()): RingkasKonsistensi {
  const tanggalPosting = new Set(
    semua.filter((k) => k.tanggalPosting).map((k) => k.tanggalPosting as string)
  );
  let hariTerisi = 0;
  for (let i = 0; i < 7; i += 1) {
    const t = new Date(Date.parse(hari + 'T00:00:00Z') - i * 86_400_000).toISOString().slice(0, 10);
    if (tanggalPosting.has(t)) hariTerisi += 1;
  }
  let beruntun = 0;
  for (let i = 0; i < 60; i += 1) {
    const t = new Date(Date.parse(hari + 'T00:00:00Z') - i * 86_400_000).toISOString().slice(0, 10);
    if (tanggalPosting.has(t)) beruntun += 1;
    else if (i > 0 || selisihHari(t, hari) > 0) break;
  }
  return {
    hariTerisi,
    totalHari: 7,
    belumDipakai: semua.filter((k) => k.kategori === 'sosmed' && !k.sudahDiposting).length,
    beruntun,
  };
}

/** Tandai satu materi sudah diposting. Aman diulang. */
export async function tandaiDiposting(
  mitraId: string, kontenId: string
): Promise<{ ok: boolean; error?: string }> {
  if (!isAdminConfigured()) return { ok: false, error: 'Server belum dikonfigurasi.' };
  const { error } = await getSupabaseAdmin().from('mitra_konten_posting')
    .upsert({ mitra_id: mitraId, konten_id: kontenId, tanggal: hariIniWIB() },
            { onConflict: 'mitra_id,konten_id' });
  return error ? { ok: false, error: 'Gagal menandai.' } : { ok: true };
}

/** Batalkan tanda diposting, untuk salah tekan. */
export async function batalTanda(mitraId: string, kontenId: string): Promise<{ ok: boolean }> {
  if (!isAdminConfigured()) return { ok: false };
  const { error } = await getSupabaseAdmin().from('mitra_konten_posting')
    .delete().eq('mitra_id', mitraId).eq('konten_id', kontenId);
  return { ok: !error };
}

/* ---------------- SISI ADMIN ---------------- */

export interface KontenAdmin extends Omit<Konten, 'sudahDiposting' | 'tanggalPosting'> {
  aktif: boolean;
  /** Berapa mitra sudah menandai materi ini diposting. */
  dipakai: number;
}

/** Semua materi termasuk yang dinonaktifkan, beserta berapa mitra memakainya. */
export async function getKontenAdmin(): Promise<KontenAdmin[]> {
  if (!isAdminConfigured()) return [];
  const db = getSupabaseAdmin();
  const [kontenRes, postRes] = await Promise.all([
    db.from('mitra_konten')
      .select('id, kategori, jenis, format, judul, deskripsi, caption, hashtag, berkas_url, thumb_url, tanggal_tayang, urutan, aktif')
      .order('urutan', { ascending: true })
      .order('created_at', { ascending: false })
      .limit(500),
    db.from('mitra_konten_posting').select('konten_id').limit(20000),
  ]);

  const hitung = new Map<string, number>();
  for (const p of (postRes.data ?? []) as Record<string, unknown>[]) {
    const k = p.konten_id as string;
    hitung.set(k, (hitung.get(k) ?? 0) + 1);
  }

  return ((kontenRes.data ?? []) as Record<string, unknown>[]).map((r) => {
    const { sudahDiposting: _a, tanggalPosting: _b, ...dasar } = petakan(r, new Map());
    return { ...dasar, aktif: r.aktif !== false, dipakai: hitung.get(r.id as string) ?? 0 };
  });
}

export interface IsiKonten {
  kategori: string; jenis: string; format: string; judul: string;
  deskripsi: string; caption: string; hashtag: string;
  berkasUrl: string; thumbUrl: string; tanggalTayang: string | null;
  urutan: number; aktif: boolean;
}

const keBaris = (i: IsiKonten) => ({
  kategori: i.kategori, jenis: i.jenis, format: i.format, judul: i.judul,
  deskripsi: i.deskripsi || null, caption: i.caption || null, hashtag: i.hashtag || null,
  berkas_url: i.berkasUrl || null, thumb_url: i.thumbUrl || null,
  tanggal_tayang: i.tanggalTayang, urutan: i.urutan, aktif: i.aktif,
});

export async function simpanKonten(
  id: string | null, isi: IsiKonten
): Promise<{ ok: boolean; error?: string }> {
  if (!isAdminConfigured()) return { ok: false, error: 'Server belum dikonfigurasi.' };
  const db = getSupabaseAdmin();
  const { error } = id
    ? await db.from('mitra_konten').update(keBaris(isi)).eq('id', id)
    : await db.from('mitra_konten').insert(keBaris(isi));
  return error ? { ok: false, error: 'Materi gagal disimpan.' } : { ok: true };
}

/**
 * Materi tidak dihapus melainkan dinonaktifkan bila sudah pernah dipakai:
 * menghapusnya akan ikut menghapus jejak posting mitra, dan hitungan
 * konsistensi mereka mundur tanpa sebab yang bisa mereka lihat.
 */
export async function hapusKonten(id: string): Promise<{ ok: boolean; dinonaktifkan: boolean; error?: string }> {
  if (!isAdminConfigured()) return { ok: false, dinonaktifkan: false, error: 'Server belum dikonfigurasi.' };
  const db = getSupabaseAdmin();
  const { count } = await db.from('mitra_konten_posting')
    .select('id', { count: 'exact', head: true }).eq('konten_id', id);

  if ((count ?? 0) > 0) {
    const { error } = await db.from('mitra_konten').update({ aktif: false }).eq('id', id);
    return error
      ? { ok: false, dinonaktifkan: false, error: 'Gagal menonaktifkan materi.' }
      : { ok: true, dinonaktifkan: true };
  }

  const { error } = await db.from('mitra_konten').delete().eq('id', id);
  return error
    ? { ok: false, dinonaktifkan: false, error: 'Gagal menghapus materi.' }
    : { ok: true, dinonaktifkan: false };
}
