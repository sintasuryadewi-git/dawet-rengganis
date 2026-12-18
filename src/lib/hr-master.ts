/**
 * Master data HR — parameter payroll, item SOP, dan cabang. SERVER-ONLY.
 *
 * Ketiganya sudah punya tabel sejak awal tapi tidak pernah punya layar, jadi
 * tiap perubahan kecil harus lewat SQL. Berkas ini yang membuatnya bisa
 * diubah dari dashboard.
 */
import { getSupabaseAdmin } from './supabaseAdmin';
import { DEFAULT_PAYROLL_SETTINGS, type PayrollSettings } from './payroll';

/* ============================ PARAMETER PAYROLL ============================ */

export type ModeProrata = 'tidak' | 'hari_kerja' | 'hari_kalender';

export interface ParameterPayroll extends PayrollSettings {
  bonus_disiplin_aktif: boolean;
  proration_mode: ModeProrata;
}

/** Satu tempat untuk menjelaskan tiap angka — dipakai layar, bukan ditulis dua kali. */
export const PENJELASAN_PARAMETER: Record<string, { label: string; satuan: string; jelas: string }> = {
  toleransi_telat: {
    label: 'Toleransi telat', satuan: 'menit',
    jelas: 'Menit keterlambatan yang dimaafkan sebelum tunjangan kinerja mulai terpotong.',
  },
  pengurang_kinerja_per_menit: {
    label: 'Pengurang per menit telat', satuan: 'Rp',
    jelas: 'Potongan tunjangan kinerja untuk tiap menit telat di atas toleransi.',
  },
  pengurang_sop_per_item: {
    label: 'Pengurang per item SOP', satuan: 'Rp',
    jelas: 'Potongan untuk tiap item SOP yang tidak dikerjakan pada hari kerja. Hari izin, cuti, dan sakit tidak dinilai.',
  },
  tunj_kinerja_maks: {
    label: 'Tunjangan kinerja maksimal', satuan: 'Rp',
    jelas: 'Nilai penuh tunjangan kinerja sebulan, sebelum dikurangi telat dan SOP.',
  },
  bonus_disiplin: {
    label: 'Bonus disiplin', satuan: 'Rp',
    jelas: 'Nilai penuh sebulan. Pada mode bulanan cair utuh hanya bila sebulan bersih. Pada mode mingguan dipecah ke tiap minggu sebanding hari kerjanya, lalu tiap minggu dinilai sendiri.',
  },
  tunj_makan_harian: {
    label: 'Uang makan', satuan: 'Rp/hari',
    jelas: 'Dihitung per hari MASUK, bukan per hari terjadwal. Hari cuti dan sakit tidak dapat.',
  },
  tunj_transport_harian: {
    label: 'Uang transport', satuan: 'Rp/hari',
    jelas: 'Sama seperti uang makan — hanya untuk hari yang benar-benar masuk.',
  },
  pembagi_upah_harian: {
    label: 'Pembagi upah harian', satuan: 'hari',
    jelas: 'Pembagi gaji pokok untuk mendapat nilai sehari. Dipakai saat memotong hari yang tidak dibayar.',
  },
  lembur_per_jam: {
    label: 'Upah lembur', satuan: 'Rp/jam',
    jelas: 'Sebelum ini terkunci di nilai bawaan karena kolomnya belum ada.',
  },
  bpjs_persen_bulanan: {
    label: 'Potongan BPJS', satuan: '% dari gaji pokok + tunjangan jabatan',
    jelas: 'Hanya untuk basis Bulanan. Isi 0 bila tidak memotong. Sistem tidak menghitung PPh 21 sama sekali.',
  },
  telat_jatah_mingguan: {
    label: 'Jatah telat per minggu', satuan: 'kali',
    jelas: 'Mode pilar: berapa kali telat yang masih dimaafkan dalam SATU MINGGU. Dinilai per minggu, bukan per bulan — telat yang tersebar beda dari yang menumpuk di satu pekan. Telat di bawah toleransi harian tidak berstatus telat, jadi tidak memakan jatah ini.',
  },
  telat_maks_menit: {
    label: 'Batas menit per keterlambatan', satuan: 'menit',
    jelas: 'Mode pilar: sekali telat melewati angka ini, bagian absensi hangus walau jatahnya belum habis. Datang sejam terlambat bukan hal yang sama dengan telat tujuh menit.',
  },
  sop_jatah_bulanan: {
    label: 'Jatah hari laporan meleset', satuan: 'hari',
    jelas: 'Mode pilar: berapa hari SOP tidak lengkap atau telat submit yang masih dimaafkan sebulan. Isi 0 untuk tanpa toleransi. Samakan dengan jatah telat bila ingin dua sisi sama ketatnya.',
  },
  lembur_maks_jam_harian: {
    label: 'Batas lembur dibayar', satuan: 'jam/hari',
    jelas: 'Jam lembur di atas angka ini tidak dibayar. Isi 0 untuk tanpa batas.',
  },
};

/** Mode penilaian bonus — dijelaskan sekali, dipakai layar. */
export const PENJELASAN_BONUS_MODE: Record<string, { label: string; jelas: string }> = {
  bulanan: {
    label: 'Bulanan — semua atau tidak',
    jelas: 'Satu pelanggaran kapan pun dalam sebulan menghanguskan seluruh bonus. Setelah itu tidak ada lagi dorongan finansial untuk tertib sampai bulan berikutnya.',
  },
  mingguan: {
    label: 'Mingguan — dinilai & reset tiap Senin',
    jelas: 'Bonus dipecah ke tiap minggu sebanding hari kerjanya, lalu dinilai per minggu menurut jumlah HARI tidak tertib. Satu hari buruk hanya mengurangi minggu itu; Senin berikutnya papan bersih lagi.',
  },
  pilar: {
    label: 'Dua pilar — absensi & laporan SOP',
    jelas: 'Bonus dibagi dua sama rata. Bagian absensi aman selama telat masih dalam jatah MINGGUAN, tidak ada yang melewati batas menit, dan tidak ada hari tidak dibayar. Bagian laporan aman bila SOP lengkap tiap hari kerja dan tidak ada laporan telat submit.',
  },
};

export async function getParameter(): Promise<ParameterPayroll> {
  const { data } = await getSupabaseAdmin()
    .from('payroll_settings').select('*').eq('id', 1).single();
  const bersih = Object.fromEntries(
    Object.entries(data || {}).filter(([, v]) => v !== null && v !== undefined)
  );
  return {
    ...DEFAULT_PAYROLL_SETTINGS,
    bonus_disiplin_aktif: true,
    proration_mode: 'tidak',
    ...bersih,
  } as ParameterPayroll;
}

const ANGKA_PARAMETER = Object.keys(PENJELASAN_PARAMETER);

export async function simpanParameter(
  masuk: Record<string, unknown>
): Promise<{ ok: boolean; error?: string }> {
  const baris: Record<string, unknown> = { id: 1, updated_at: new Date().toISOString() };

  for (const k of ANGKA_PARAMETER) {
    if (!(k in masuk)) continue;
    const n = Number(masuk[k]);
    if (!Number.isFinite(n) || n < 0) {
      return { ok: false, error: `${PENJELASAN_PARAMETER[k].label} harus angka tidak negatif.` };
    }
    baris[k] = Math.round(n);
  }
  // Pembagi nol akan membuat upah sehari jadi tak hingga, dan potongan satu
  // hari alpha memakan seluruh gaji. Ditahan di sini, bukan dibiarkan sampai
  // slip gaji keluar.
  if (baris.pembagi_upah_harian !== undefined && Number(baris.pembagi_upah_harian) < 1) {
    return { ok: false, error: 'Pembagi upah harian minimal 1.' };
  }
  if (baris.bpjs_persen_bulanan !== undefined && Number(baris.bpjs_persen_bulanan) > 100) {
    return { ok: false, error: 'Potongan BPJS tidak masuk akal di atas 100%.' };
  }
  if (baris.telat_jatah_mingguan !== undefined && Number(baris.telat_jatah_mingguan) > 7) {
    return { ok: false, error: 'Jatah telat per minggu tidak masuk akal di atas 7 kali.' };
  }
  if (baris.telat_maks_menit !== undefined && Number(baris.telat_maks_menit) > 480) {
    return { ok: false, error: 'Batas menit per keterlambatan tidak masuk akal di atas 480 menit.' };
  }
  if (baris.sop_jatah_bulanan !== undefined && Number(baris.sop_jatah_bulanan) > 31) {
    return { ok: false, error: 'Jatah hari laporan meleset tidak masuk akal di atas 31 hari.' };
  }
  if ('bonus_disiplin_aktif' in masuk) baris.bonus_disiplin_aktif = Boolean(masuk.bonus_disiplin_aktif);
  if ('telat_hanguskan_semua' in masuk) {
    baris.telat_hanguskan_semua = Boolean(masuk.telat_hanguskan_semua);
  }
  if ('bonus_mode' in masuk) {
    const m = String(masuk.bonus_mode);
    if (!['bulanan', 'mingguan', 'pilar'].includes(m)) {
      return { ok: false, error: 'Mode bonus tidak dikenal.' };
    }
    baris.bonus_mode = m;
  }
  if ('bonus_tingkat' in masuk) {
    const raw = masuk.bonus_tingkat;
    const arr = Array.isArray(raw)
      ? raw.map(Number)
      : String(raw ?? '').split(',').map((x) => Number(x.trim()));
    if (arr.length < 2 || arr.some((n) => !Number.isFinite(n) || n < 0 || n > 100)) {
      return { ok: false, error: 'Jenjang bonus harus minimal dua angka antara 0 dan 100.' };
    }
    // Jenjang yang naik akan membayar bonus LEBIH BESAR justru ketika
    // karyawan makin tidak tertib. Ditahan di sini, bukan dibiarkan sampai
    // slip gaji keluar.
    for (let i = 1; i < arr.length; i++) {
      if (arr[i] > arr[i - 1]) {
        return { ok: false, error: 'Jenjang bonus harus menurun — makin banyak hari tidak tertib, persennya tidak boleh naik.' };
      }
    }
    baris.bonus_tingkat = arr.map((n) => Math.round(n));
  }
  if ('sop_batas_jam' in masuk) {
    const v = String(masuk.sop_batas_jam ?? '').trim();
    if (v === '') {
      baris.sop_batas_jam = null;
    } else if (!/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(v)) {
      return { ok: false, error: 'Batas jam submit laporan harus format HH:MM, atau dikosongkan.' };
    } else {
      baris.sop_batas_jam = v;
    }
  }
  if ('proration_mode' in masuk) {
    const m = String(masuk.proration_mode);
    if (!['tidak', 'hari_kerja', 'hari_kalender'].includes(m)) {
      return { ok: false, error: 'Mode proporsi tidak dikenal.' };
    }
    baris.proration_mode = m;
  }

  const { error } = await getSupabaseAdmin()
    .from('payroll_settings').upsert(baris, { onConflict: 'id' });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

/* ================================ ITEM SOP ================================ */

export interface ItemSop { id: string; urutan: number; teks: string; aktif: boolean; }

export async function getSop(semua = true): Promise<ItemSop[]> {
  let q = getSupabaseAdmin().from('sop_master').select('*').order('urutan');
  if (!semua) q = q.eq('aktif', true);
  const { data } = await q;
  return (data || []) as ItemSop[];
}

export async function simpanSop(
  item: { id?: string; teks: string; urutan?: number; aktif?: boolean }
): Promise<{ ok: boolean; error?: string }> {
  const teks = (item.teks || '').trim();
  if (teks.length < 3) return { ok: false, error: 'Teks SOP terlalu pendek.' };
  const supabaseAdmin = getSupabaseAdmin();
  if (item.id) {
    const { error } = await supabaseAdmin.from('sop_master').update({
      teks, urutan: Number(item.urutan) || 0, aktif: item.aktif !== false,
    }).eq('id', item.id);
    return error ? { ok: false, error: error.message } : { ok: true };
  }
  const { error } = await supabaseAdmin.from('sop_master').insert({
    teks, urutan: Number(item.urutan) || 0, aktif: item.aktif !== false,
  });
  return error ? { ok: false, error: error.message } : { ok: true };
}

/**
 * Item SOP TIDAK dihapus, hanya dinonaktifkan.
 *
 * sop_daily menyimpan id item yang dicentang. Menghapus baris master akan
 * membuat catatan bulan-bulan lalu menunjuk item yang tidak ada lagi, dan
 * slip gaji yang sudah dibayar jadi tidak bisa dijelaskan.
 */
export async function nonaktifkanSop(id: string): Promise<{ ok: boolean; error?: string }> {
  const { error } = await getSupabaseAdmin()
    .from('sop_master').update({ aktif: false }).eq('id', id);
  return error ? { ok: false, error: error.message } : { ok: true };
}

/* ================================= CABANG ================================= */

export interface Cabang {
  id: string; nama: string; alamat: string | null;
  lat: number | null; lng: number | null;
  radius_m: number; aktif: boolean;
  jumlahKaryawan?: number;
}

export async function getCabang(): Promise<Cabang[]> {
  const supabaseAdmin = getSupabaseAdmin();
  const [{ data: lokasi }, { data: emp }] = await Promise.all([
    supabaseAdmin.from('store_locations').select('*').order('nama'),
    supabaseAdmin.from('employees').select('branch_id').eq('aktif', true),
  ]);
  const hitung = new Map<string, number>();
  for (const e of emp || []) {
    const b = (e as { branch_id: string | null }).branch_id;
    if (b) hitung.set(b, (hitung.get(b) || 0) + 1);
  }
  return ((lokasi || []) as Cabang[]).map((c) => ({ ...c, jumlahKaryawan: hitung.get(c.id) || 0 }));
}

export async function simpanCabang(c: {
  id?: string; nama: string; alamat?: string;
  lat?: number | null; lng?: number | null; radius_m?: number; aktif?: boolean;
}): Promise<{ ok: boolean; error?: string }> {
  const nama = (c.nama || '').trim();
  if (nama.length < 2) return { ok: false, error: 'Nama cabang terlalu pendek.' };

  const adaTitik = c.lat !== null && c.lat !== undefined && c.lng !== null && c.lng !== undefined;
  if (adaTitik) {
    const lat = Number(c.lat), lng = Number(c.lng);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
      return { ok: false, error: 'Lintang (lat) harus antara -90 dan 90.' };
    }
    if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
      return { ok: false, error: 'Bujur (lng) harus antara -180 dan 180.' };
    }
  }
  const radius = Number(c.radius_m) || 100;
  if (radius < 10 || radius > 5000) {
    return { ok: false, error: 'Radius masuk akal antara 10 dan 5.000 meter.' };
  }

  const baris = {
    nama,
    alamat: (c.alamat || '').trim() || null,
    lat: adaTitik ? Number(c.lat) : null,
    lng: adaTitik ? Number(c.lng) : null,
    radius_m: radius,
    aktif: c.aktif !== false,
    updated_at: new Date().toISOString(),
  };
  const supabaseAdmin = getSupabaseAdmin();
  if (c.id) {
    const { error } = await supabaseAdmin.from('store_locations').update(baris).eq('id', c.id);
    return error ? { ok: false, error: error.message } : { ok: true };
  }
  const { error } = await supabaseAdmin.from('store_locations').insert(baris);
  if (error) {
    return {
      ok: false,
      error: error.code === '23505' ? `Cabang bernama "${nama}" sudah ada.` : error.message,
    };
  }
  return { ok: true };
}
