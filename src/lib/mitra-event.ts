import { getSupabaseAdmin, isAdminConfigured } from './supabaseAdmin';

/**
 * Pengajuan acara besar (SERVER-ONLY).
 *
 * Mitra mengajukan, pusat menyiapkan proposalnya, dan mitra yang
 * meneruskan ke calon pelanggan — jadi hubungan dengan pelanggan tetap
 * milik mitra. Komisinya sama seperti pesanan biasa; cashback acara
 * ditentukan admin per acara dan masuk sebagai saldo belanja.
 */

export type StatusEvent = 'baru' | 'diproses' | 'proposal_terkirim' | 'deal' | 'batal';

export const LABEL_STATUS_EVENT: Record<StatusEvent, string> = {
  baru: 'Baru masuk',
  diproses: 'Sedang disiapkan pusat',
  proposal_terkirim: 'Proposal sudah dikirim ke kamu',
  deal: 'Deal',
  batal: 'Batal',
};

export const LABEL_JENIS_EVENT: Record<string, string> = {
  corporate: 'Acara kantor',
  wedding: 'Pernikahan',
  ulang_tahun: 'Ulang tahun',
  hampers: 'Hampers',
  lainnya: 'Lainnya',
};

export interface EventMitra {
  id: string; kode: string;
  mitraId: string; mitraNama: string; mitraHp: string | null;
  jenis: string; namaAcara: string;
  tanggalAcara: string | null; perkiraanPorsi: number | null;
  lokasi: string | null; kontak: string | null; catatan: string | null;
  status: StatusEvent;
  proposalUrl: string | null; catatanAdmin: string | null;
  cashback: number; cashbackDibayar: boolean;
  dibuatPada: string;
}

const KOLOM =
  'id, kode, mitra_id, jenis, nama_acara, tanggal_acara, perkiraan_porsi, lokasi, kontak, ' +
  'catatan, status, proposal_url, catatan_admin, cashback, cashback_dibayar, created_at, ' +
  'mitra_dropship(nama, no_hp)';

function petakan(r: Record<string, unknown>): EventMitra {
  const m = (r.mitra_dropship ?? {}) as Record<string, unknown>;
  return {
    id: r.id as string,
    kode: (r.kode as string) || '—',
    mitraId: r.mitra_id as string,
    mitraNama: (m.nama as string) ?? '—',
    mitraHp: (m.no_hp as string) ?? null,
    jenis: (r.jenis as string) || 'lainnya',
    namaAcara: (r.nama_acara as string) || '—',
    tanggalAcara: (r.tanggal_acara as string) || null,
    perkiraanPorsi: r.perkiraan_porsi ? Number(r.perkiraan_porsi) : null,
    lokasi: (r.lokasi as string) || null,
    kontak: (r.kontak as string) || null,
    catatan: (r.catatan as string) || null,
    status: ((r.status as StatusEvent) || 'baru'),
    proposalUrl: (r.proposal_url as string) || null,
    catatanAdmin: (r.catatan_admin as string) || null,
    cashback: Number(r.cashback) || 0,
    cashbackDibayar: Boolean(r.cashback_dibayar),
    dibuatPada: String(r.created_at ?? ''),
  };
}

export async function getEventMitra(mitraId: string): Promise<EventMitra[]> {
  if (!isAdminConfigured()) return [];
  const { data } = await getSupabaseAdmin().from('mitra_event').select(KOLOM)
    .eq('mitra_id', mitraId).order('created_at', { ascending: false }).limit(50);
  return ((data ?? []) as unknown as Record<string, unknown>[]).map(petakan);
}

export async function getSemuaEvent(status?: string): Promise<EventMitra[]> {
  if (!isAdminConfigured()) return [];
  let q = getSupabaseAdmin().from('mitra_event').select(KOLOM);
  if (status && status !== 'semua') q = q.eq('status', status);
  const { data } = await q.order('created_at', { ascending: true }).limit(300);
  const rows = ((data ?? []) as unknown as Record<string, unknown>[]).map(petakan);
  // Yang belum ditangani naik ke atas; sisanya menurut waktu masuk.
  const urutan: Record<string, number> = { baru: 0, diproses: 1, proposal_terkirim: 2, deal: 3, batal: 4 };
  return rows.sort((a, b) =>
    (urutan[a.status] ?? 9) - (urutan[b.status] ?? 9) || a.dibuatPada.localeCompare(b.dibuatPada));
}

const PESAN: Record<string, string> = {
  MITRA_TIDAK_DITEMUKAN: 'Mitra tidak ditemukan.',
  NAMA_ACARA_KOSONG: 'Tulis dulu nama atau keterangan acaranya.',
  TANGGAL_SUDAH_LEWAT: 'Tanggal acaranya sudah lewat.',
  TERLALU_BANYAK_TERBUKA:
    'Masih ada 5 pengajuanmu yang belum selesai. Tunggu yang itu diproses dulu, ' +
    'atau hubungi admin kalau ada yang perlu dibatalkan.',
};

export async function ajukanEvent(args: {
  mitraId: string; jenis: string; namaAcara: string; tanggal: string | null;
  porsi: number; lokasi: string; kontak: string; catatan: string;
}): Promise<{ ok: boolean; error?: string; kode?: string }> {
  if (!isAdminConfigured()) return { ok: false, error: 'Server belum dikonfigurasi.' };
  const { data, error } = await getSupabaseAdmin().rpc('mitra_ajukan_event', {
    p_mitra_id: args.mitraId,
    p_jenis: args.jenis,
    p_nama_acara: args.namaAcara,
    p_tanggal: args.tanggal,
    p_porsi: Math.round(args.porsi || 0),
    p_lokasi: args.lokasi,
    p_kontak: args.kontak,
    p_catatan: args.catatan,
  });
  if (error) return { ok: false, error: PESAN[(error.message || '').split(':')[0]] ?? 'Pengajuan gagal dikirim.' };
  const h = (data ?? {}) as { kode?: string };
  return { ok: true, kode: h.kode };
}

export async function ubahEvent(args: {
  id: string; status?: string; proposalUrl?: string; catatanAdmin?: string;
}): Promise<{ ok: boolean; error?: string }> {
  if (!isAdminConfigured()) return { ok: false, error: 'Server belum dikonfigurasi.' };
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (args.status) patch.status = args.status;
  if (typeof args.proposalUrl === 'string') patch.proposal_url = args.proposalUrl || null;
  if (typeof args.catatanAdmin === 'string') patch.catatan_admin = args.catatanAdmin || null;
  const { error } = await getSupabaseAdmin().from('mitra_event').update(patch).eq('id', args.id);
  return error ? { ok: false, error: 'Gagal menyimpan perubahan.' } : { ok: true };
}

export async function bayarCashbackEvent(args: {
  id: string; nominal: number; oleh: string;
}): Promise<{ ok: boolean; error?: string }> {
  if (!isAdminConfigured()) return { ok: false, error: 'Server belum dikonfigurasi.' };
  const { error } = await getSupabaseAdmin().rpc('mitra_bayar_cashback_event', {
    p_event_id: args.id, p_nominal: Math.round(args.nominal || 0), p_oleh: args.oleh,
  });
  if (!error) return { ok: true };
  const kode = (error.message || '').split(':')[0];
  if (kode === 'CASHBACK_SUDAH_DIBAYAR') return { ok: false, error: 'Cashback acara ini sudah pernah dibayar.' };
  if (kode === 'BELUM_DEAL') return { ok: false, error: 'Tandai acaranya Deal dulu sebelum membayar cashback.' };
  if (kode === 'NOMINAL_TIDAK_VALID') return { ok: false, error: 'Nominal cashback harus lebih dari nol.' };
  return { ok: false, error: 'Cashback gagal dibayar.' };
}
