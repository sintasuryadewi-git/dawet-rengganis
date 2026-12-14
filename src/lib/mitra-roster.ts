import { getSupabaseAdmin, isAdminConfigured } from './supabaseAdmin';
import { BULAN_NONAKTIF } from './mitra-bisnis';
import { wilayahMitra, urutWilayah, type Wilayah } from './mitra-wilayah';

/**
 * Daftar mitra beserta keaktifannya (SERVER-ONLY).
 *
 * "Tidak aktif" bukan status yang diketik seseorang, melainkan kesimpulan
 * dari data pesanan: tidak ada pembelian dalam BULAN_NONAKTIF bulan
 * terakhir. Jadi tidak ada daftar yang perlu dirawat manual dan tidak ada
 * mitra yang tertinggal hanya karena lupa diubah statusnya.
 */

export interface RingkasMitra {
  id: string;
  nama: string;
  noHp: string;
  email: string | null;
  kota: string | null;
  wilayah: Wilayah;
  wilayahManual: boolean;
  punyaAkun: boolean;
  bergabung: string;
  jumlahPesanan: number;
  totalBelanja: number;
  totalBotol: number;
  pesananTerakhir: string | null;
  hariSejakPesanan: number | null;
  aktif: boolean;
  saldo: number;
  followUp: null | { id: string; status: string; promo: string | null; catatan: string | null };
}

export interface FollowUpRow {
  id: string; mitraId: string; alasan: string; promo: string | null;
  catatan: string | null; status: 'terbuka' | 'dihubungi' | 'selesai';
  dibuatOleh: string | null; dibuatPada: string;
}

const hariSejak = (iso: string | null): number | null =>
  iso ? Math.floor((Date.now() - Date.parse(iso)) / 86_400_000) : null;

/** Seluruh mitra berstatus aktif, lengkap dengan rekam belanjanya. */
export async function getRosterMitra(): Promise<RingkasMitra[]> {
  if (!isAdminConfigured()) return [];
  const db = getSupabaseAdmin();

  const [mitraRes, pesananRes, saldoRes, fuRes] = await Promise.all([
    db.from('mitra_dropship')
      .select('id, nama, no_hp, email, kota, wilayah, auth_user_id, created_at, status')
      .eq('status', 'aktif').order('nama', { ascending: true }).limit(500),
    db.from('mitra_pesanan')
      .select('mitra_id, subtotal, total_botol, status, created_at').limit(5000),
    db.from('mitra_saldo').select('mitra_id, nominal, status').eq('status', 'verified').limit(10000),
    db.from('mitra_followup')
      .select('id, mitra_id, alasan, promo, catatan, status, dibuat_oleh, created_at')
      .neq('status', 'selesai').limit(500),
  ]);

  const mitra = (mitraRes.data ?? []) as Record<string, unknown>[];
  const pesanan = (pesananRes.data ?? []) as Record<string, unknown>[];
  const saldo = (saldoRes.data ?? []) as Record<string, unknown>[];
  const followUp = (fuRes.data ?? []) as Record<string, unknown>[];

  const batas = Date.now() - BULAN_NONAKTIF * 30 * 86_400_000;

  const perMitra = new Map<string, { n: number; rp: number; botol: number; terakhir: string | null }>();
  for (const p of pesanan) {
    if (p.status === 'dibatalkan') continue;
    const id = p.mitra_id as string;
    const kini = perMitra.get(id) ?? { n: 0, rp: 0, botol: 0, terakhir: null };
    kini.n += 1;
    kini.rp += Number(p.subtotal) || 0;
    kini.botol += Number(p.total_botol) || 0;
    const t = String(p.created_at ?? '');
    if (t && (!kini.terakhir || t > kini.terakhir)) kini.terakhir = t;
    perMitra.set(id, kini);
  }

  const perSaldo = new Map<string, number>();
  for (const s of saldo) {
    const id = s.mitra_id as string;
    perSaldo.set(id, (perSaldo.get(id) ?? 0) + (Number(s.nominal) || 0));
  }

  const perFu = new Map<string, Record<string, unknown>>();
  for (const f of followUp) perFu.set(f.mitra_id as string, f);

  const rows: RingkasMitra[] = mitra.map((m) => {
    const id = m.id as string;
    const agg = perMitra.get(id) ?? { n: 0, rp: 0, botol: 0, terakhir: null };
    const fu = perFu.get(id);
    const simpanan = (m.wilayah as string) || null;
    return {
      id,
      nama: (m.nama as string) || '—',
      noHp: (m.no_hp as string) || '',
      email: (m.email as string) || null,
      kota: (m.kota as string) || null,
      wilayah: wilayahMitra(simpanan, m.kota as string),
      wilayahManual: Boolean(simpanan),
      punyaAkun: Boolean(m.auth_user_id),
      bergabung: String(m.created_at ?? ''),
      jumlahPesanan: agg.n,
      totalBelanja: agg.rp,
      totalBotol: agg.botol,
      pesananTerakhir: agg.terakhir,
      hariSejakPesanan: hariSejak(agg.terakhir),
      aktif: Boolean(agg.terakhir && Date.parse(agg.terakhir) >= batas),
      saldo: perSaldo.get(id) ?? 0,
      followUp: fu
        ? {
            id: fu.id as string,
            status: (fu.status as string) || 'terbuka',
            promo: (fu.promo as string) || null,
            catatan: (fu.catatan as string) || null,
          }
        : null,
    };
  });

  // Kelompokkan per wilayah dengan urutan tetap, lalu nama di dalamnya.
  return rows.sort((a, b) => urutWilayah(a.wilayah, b.wilayah) || a.nama.localeCompare(b.nama));
}

/** Masukkan mitra ke daftar follow-up pengaktifan kembali. */
export async function tambahFollowUp(args: {
  mitraIds: string[]; promo: string; catatan: string; oleh: string;
}): Promise<{ ok: boolean; ditambah: number; error?: string }> {
  if (!isAdminConfigured()) return { ok: false, ditambah: 0, error: 'Server belum dikonfigurasi.' };
  const ids = Array.from(new Set(args.mitraIds.filter(Boolean)));
  if (!ids.length) return { ok: false, ditambah: 0, error: 'Belum ada mitra yang dipilih.' };

  const db = getSupabaseAdmin();
  const { data: sudah } = await db.from('mitra_followup')
    .select('mitra_id').in('mitra_id', ids).neq('status', 'selesai');
  const adaSet = new Set(((sudah ?? []) as Record<string, unknown>[]).map((r) => r.mitra_id as string));
  const baru = ids.filter((id) => !adaSet.has(id));
  if (!baru.length) return { ok: true, ditambah: 0 };

  const { error } = await db.from('mitra_followup').insert(
    baru.map((mitra_id) => ({
      mitra_id,
      alasan: `Tidak memesan ${BULAN_NONAKTIF} bulan terakhir`,
      promo: args.promo || null,
      catatan: args.catatan || null,
      dibuat_oleh: args.oleh,
    }))
  );
  if (error) return { ok: false, ditambah: 0, error: 'Gagal menyimpan daftar follow-up.' };
  return { ok: true, ditambah: baru.length };
}

/** Ubah status satu baris follow-up (sudah dihubungi / selesai). */
export async function ubahFollowUp(
  id: string,
  status: 'terbuka' | 'dihubungi' | 'selesai',
  catatan?: string
): Promise<{ ok: boolean; error?: string }> {
  if (!isAdminConfigured()) return { ok: false, error: 'Server belum dikonfigurasi.' };
  const patch: Record<string, unknown> = { status, updated_at: new Date().toISOString() };
  if (typeof catatan === 'string') patch.catatan = catatan;
  const { error } = await getSupabaseAdmin().from('mitra_followup').update(patch).eq('id', id);
  return error ? { ok: false, error: 'Gagal memperbarui follow-up.' } : { ok: true };
}

/** Simpan koreksi wilayah seorang mitra. */
export async function setWilayahMitra(mitraId: string, wilayah: string): Promise<{ ok: boolean }> {
  if (!isAdminConfigured()) return { ok: false };
  const { error } = await getSupabaseAdmin().from('mitra_dropship')
    .update({ wilayah: wilayah || null }).eq('id', mitraId);
  return { ok: !error };
}
