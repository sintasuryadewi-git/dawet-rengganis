import { getSupabaseAdmin, isAdminConfigured } from './supabaseAdmin';

/**
 * Pengajuan dan verifikasi top-up saldo (SERVER-ONLY).
 *
 * Penambahan saldo tidak pernah dilakukan dengan beberapa perintah terpisah.
 * Semuanya lewat fungsi SQL yang mengunci baris top-up lebih dulu, supaya
 * tombol yang terklik dua kali tidak menambah saldo dua kali.
 */

export interface Topup {
  id: string; mitraId: string; mitraNama: string; mitraKode: string | null;
  nominal: number; metode: string; tanggalTransfer: string | null;
  buktiUrl: string; catatan: string | null;
  status: 'menunggu' | 'terverifikasi' | 'ditolak';
  alasanTolak: string | null; dibuatPada: string; diprosesPada: string | null;
}

function petakan(r: Record<string, unknown>): Topup {
  const mitra = (r.mitra_dropship ?? {}) as Record<string, unknown>;
  return {
    id: r.id as string,
    mitraId: r.mitra_id as string,
    mitraNama: (mitra.nama as string) ?? '—',
    mitraKode: (mitra.no_hp as string) ?? null,
    nominal: Number(r.nominal) || 0,
    metode: (r.metode as string) || '—',
    tanggalTransfer: (r.tanggal_transfer as string) || null,
    buktiUrl: (r.bukti_url as string) || '',
    catatan: (r.catatan as string) || null,
    status: (r.status as Topup['status']) || 'menunggu',
    alasanTolak: (r.alasan_tolak as string) || null,
    dibuatPada: String(r.created_at ?? ''),
    diprosesPada: (r.diproses_at as string) || null,
  };
}

const KOLOM = 'id, mitra_id, nominal, metode, tanggal_transfer, bukti_url, catatan, status, alasan_tolak, created_at, diproses_at, mitra_dropship(nama, no_hp)';

/** Top-up milik satu mitra. */
export async function getTopupMitra(mitraId: string): Promise<Topup[]> {
  if (!isAdminConfigured()) return [];
  const { data, error } = await getSupabaseAdmin()
    .from('mitra_topup').select(KOLOM)
    .eq('mitra_id', mitraId)
    .order('created_at', { ascending: false }).limit(30);
  if (error || !data) return [];
  return (data as unknown as Record<string, unknown>[]).map(petakan);
}

/** Seluruh top-up untuk sisi admin. */
export async function getSemuaTopup(status?: string): Promise<Topup[]> {
  if (!isAdminConfigured()) return [];
  let q = getSupabaseAdmin().from('mitra_topup').select(KOLOM);
  if (status && status !== 'semua') q = q.eq('status', status);
  const { data, error } = await q.order('created_at', { ascending: true }).limit(200);
  if (error || !data) return [];
  return (data as unknown as Record<string, unknown>[]).map(petakan);
}

export async function ajukanTopup(
  mitraId: string,
  input: { nominal: number; metode: string; tanggalTransfer: string | null; buktiUrl: string; catatan: string | null },
): Promise<{ ok: true; id: string } | { ok: false; pesan: string }> {
  if (!isAdminConfigured()) return { ok: false, pesan: 'Server belum siap.' };
  const { data, error } = await getSupabaseAdmin()
    .from('mitra_topup')
    .insert({
      mitra_id: mitraId,
      nominal: input.nominal,
      metode: input.metode,
      tanggal_transfer: input.tanggalTransfer,
      bukti_url: input.buktiUrl,
      catatan: input.catatan,
    })
    .select('id').single();
  if (error || !data) return { ok: false, pesan: 'Pengajuan gagal disimpan. Coba lagi sebentar.' };
  return { ok: true, id: data.id as string };
}

export async function verifikasiTopup(
  topupId: string, olehAuthUserId: string,
): Promise<{ ok: true; nominal: number; saldoBaru: number } | { ok: false; pesan: string }> {
  if (!isAdminConfigured()) return { ok: false, pesan: 'Server belum siap.' };
  const { data, error } = await getSupabaseAdmin()
    .rpc('mitra_verifikasi_topup', { p_topup_id: topupId, p_oleh: olehAuthUserId });
  if (error) {
    const m = error.message || '';
    if (m.includes('SUDAH_DIPROSES')) return { ok: false, pesan: 'Top-up ini sudah pernah diproses.' };
    if (m.includes('TOPUP_TIDAK_DITEMUKAN')) return { ok: false, pesan: 'Pengajuan tidak ditemukan.' };
    return { ok: false, pesan: 'Verifikasi gagal. Coba lagi sebentar.' };
  }
  const h = (data || {}) as Record<string, unknown>;
  return { ok: true, nominal: Number(h.nominal) || 0, saldoBaru: Number(h.saldo_baru) || 0 };
}

export async function tolakTopup(
  topupId: string, olehAuthUserId: string, alasan: string,
): Promise<boolean> {
  if (!isAdminConfigured()) return false;
  const { data, error } = await getSupabaseAdmin()
    .from('mitra_topup')
    .update({ status: 'ditolak', alasan_tolak: alasan, diproses_oleh: olehAuthUserId, diproses_at: new Date().toISOString() })
    .eq('id', topupId)
    .eq('status', 'menunggu')   // hanya yang masih menunggu, supaya tidak menimpa hasil verifikasi
    .select('id');
  return !error && Array.isArray(data) && data.length > 0;
}
