/**
 * Pengajuan izin / cuti / sakit — lapisan data SERVER-ONLY.
 *
 * Sebelum ini tidak ada satu pun jalan di aplikasi untuk menyatakan seseorang
 * sakit atau cuti: tabel absensi hanya pernah ditulis oleh tombol clock-in,
 * dan clock-in cuma bisa menulis Hadir atau Telat. Semua ketidakhadiran
 * karena itu terbaca sebagai Alpha oleh mesin payroll.
 *
 * Seluruh fungsi di sini memakai service role dan WAJIB dipanggil dari route
 * yang sudah memeriksa peran. employeeId untuk staff selalu diambil dari sesi,
 * tidak pernah dari badan permintaan.
 */
import { getSupabaseAdmin } from './supabaseAdmin';

export type JenisIzin = 'Cuti' | 'Sakit' | 'Izin';
export type StatusIzin = 'menunggu' | 'disetujui' | 'ditolak' | 'dibatalkan';

export const JENIS: JenisIzin[] = ['Cuti', 'Sakit', 'Izin'];

/** Berapa lama pengajuan boleh mundur ke belakang, per jenis. */
export const MUNDUR_MAKS_HARI: Record<JenisIzin, number> = {
  Cuti: 0,     // cuti diajukan untuk hari ini atau ke depan
  Sakit: 14,   // orang sakit dulu, baru mengurus suratnya
  Izin: 14,
};

export const CUTI_MAKS_HARI_SEKALI = 2;

export interface Pengajuan {
  id: string;
  employeeId: string;
  nama: string;
  jenis: JenisIzin;
  tglMulai: string;
  tglSelesai: string;
  alasan: string;
  adaSurat: boolean;
  suratPath: string | null;
  status: StatusIzin;
  dibayar: boolean | null;
  hariKerja: number | null;
  catatanOwner: string;
  diputusOleh: string;
  diputusAt: string | null;
  createdAt: string;
}

export interface SisaCuti {
  jatahTahun: number;
  terpakai: number;
  sisa: number;
  ambilBulanIni: number;
  maksPerBulan: number;
  sisaAmbilBulan: number;
}

/** Tanggal hari ini menurut WIB, bukan menurut jam server. */
export function hariIniWIB(): string {
  return new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export function selisihHari(dari: string, sampai: string): number {
  const a = Date.parse(dari + 'T00:00:00Z');
  const b = Date.parse(sampai + 'T00:00:00Z');
  if (Number.isNaN(a) || Number.isNaN(b)) return NaN;
  return Math.round((b - a) / 86_400_000);
}

const TANGGAL = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Hari kerja yang benar-benar terkena rentang ini: hari terjadwal yang
 * bukan OFF. Cuti yang jatuh di hari libur seseorang tidak memakan jatahnya,
 * dan tidak perlu baris absensi — payroll memang melewati hari OFF.
 */
export async function hitungHariKerja(
  employeeId: string, dari: string, sampai: string
): Promise<number> {
  const { count } = await getSupabaseAdmin()
    .from('schedules')
    .select('id', { count: 'exact', head: true })
    .eq('employee_id', employeeId)
    .gte('tanggal', dari)
    .lte('tanggal', sampai)
    .neq('kode', 'OFF');
  return count || 0;
}

export async function getSisaCuti(employeeId: string, acuan?: string): Promise<SisaCuti> {
  const { data, error } = await getSupabaseAdmin().rpc('hr_sisa_cuti', {
    p_employee_id: employeeId,
    p_acuan: acuan || hariIniWIB(),
  });
  if (error || !data) {
    return {
      jatahTahun: 12, terpakai: 0, sisa: 12,
      ambilBulanIni: 0, maksPerBulan: 2, sisaAmbilBulan: 2,
    };
  }
  const d = data as Record<string, number>;
  return {
    jatahTahun: d.jatah_tahun, terpakai: d.terpakai, sisa: d.sisa,
    ambilBulanIni: d.ambil_bulan_ini, maksPerBulan: d.maks_per_bulan,
    sisaAmbilBulan: d.sisa_ambil_bulan,
  };
}

interface BarisPengajuan {
  id: string; employee_id: string; jenis: string;
  tgl_mulai: string; tgl_selesai: string; alasan: string | null;
  surat_path: string | null; status: string; dibayar: boolean | null;
  hari_kerja: number | null; catatan_owner: string | null;
  diputus_oleh: string | null; diputus_at: string | null; created_at: string;
  employees?: { nama?: string } | { nama?: string }[] | null;
}

function bentuk(r: BarisPengajuan): Pengajuan {
  const emp = r.employees;
  const nama = Array.isArray(emp) ? emp[0]?.nama : emp?.nama;
  return {
    id: r.id,
    employeeId: r.employee_id,
    nama: nama || '(tanpa nama)',
    jenis: r.jenis as JenisIzin,
    tglMulai: r.tgl_mulai,
    tglSelesai: r.tgl_selesai,
    alasan: r.alasan || '',
    adaSurat: Boolean(r.surat_path),
    suratPath: r.surat_path,
    status: r.status as StatusIzin,
    dibayar: r.dibayar,
    hariKerja: r.hari_kerja,
    catatanOwner: r.catatan_owner || '',
    diputusOleh: r.diputus_oleh || '',
    diputusAt: r.diputus_at,
    createdAt: r.created_at,
  };
}

export async function getPengajuan(opsi: {
  employeeId?: string;
  status?: StatusIzin;
  batas?: number;
} = {}): Promise<Pengajuan[]> {
  let q = getSupabaseAdmin()
    .from('leave_requests')
    .select('*, employees(nama)')
    .order('created_at', { ascending: false })
    .limit(opsi.batas ?? 100);
  if (opsi.employeeId) q = q.eq('employee_id', opsi.employeeId);
  if (opsi.status) q = q.eq('status', opsi.status);
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return ((data || []) as BarisPengajuan[]).map(bentuk);
}

export async function getSatuPengajuan(id: string): Promise<Pengajuan | null> {
  const { data } = await getSupabaseAdmin()
    .from('leave_requests').select('*, employees(nama)').eq('id', id).single();
  return data ? bentuk(data as BarisPengajuan) : null;
}

/** Berapa pengajuan yang menunggu keputusan owner — untuk lencana di menu. */
export async function jumlahMenunggu(): Promise<number> {
  const { count } = await getSupabaseAdmin()
    .from('leave_requests')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'menunggu');
  return count || 0;
}

export interface HasilAjukan {
  ok: boolean;
  error?: string;
  id?: string;
  hariKerja?: number;
}

/**
 * Pemeriksaan di sini sengaja mengikuti urutan isian di layar: rentang
 * tanggal dulu, baru aturannya. Pengaju yang salah mengisi tanggal tidak
 * perlu mengunggah surat dulu untuk tahu bahwa tanggalnya tidak diterima.
 */
export async function ajukanIzin(p: {
  employeeId: string;
  jenis: JenisIzin;
  tglMulai: string;
  tglSelesai: string;
  alasan?: string;
  suratPath?: string | null;
}): Promise<HasilAjukan> {
  if (!JENIS.includes(p.jenis)) return { ok: false, error: 'Jenis pengajuan tidak dikenal.' };
  if (!TANGGAL.test(p.tglMulai) || !TANGGAL.test(p.tglSelesai)) {
    return { ok: false, error: 'Tanggal belum diisi dengan benar.' };
  }
  const rentang = selisihHari(p.tglMulai, p.tglSelesai);
  if (Number.isNaN(rentang) || rentang < 0) {
    return { ok: false, error: 'Tanggal selesai tidak boleh lebih awal dari tanggal mulai.' };
  }

  const hariIni = hariIniWIB();
  const mundur = selisihHari(p.tglMulai, hariIni);
  const batasMundur = MUNDUR_MAKS_HARI[p.jenis];
  if (mundur > batasMundur) {
    return {
      ok: false,
      error: batasMundur === 0
        ? 'Cuti diajukan untuk hari ini atau ke depan. Untuk mencatat hari yang sudah lewat, minta owner memakai layar koreksi absensi.'
        : `Pengajuan ${p.jenis.toLowerCase()} paling lama mundur ${batasMundur} hari. Untuk yang lebih lama, minta owner memakai layar koreksi absensi.`,
    };
  }

  if (p.jenis === 'Cuti' && rentang + 1 > CUTI_MAKS_HARI_SEKALI) {
    return {
      ok: false,
      error: `Sekali ambil cuti maksimal ${CUTI_MAKS_HARI_SEKALI} hari berturut-turut.`,
    };
  }

  // Bentrok dengan pengajuan lain yang masih hidup.
  const { data: bentrok } = await getSupabaseAdmin()
    .from('leave_requests')
    .select('id, tgl_mulai, tgl_selesai, jenis, status')
    .eq('employee_id', p.employeeId)
    .in('status', ['menunggu', 'disetujui'])
    .lte('tgl_mulai', p.tglSelesai)
    .gte('tgl_selesai', p.tglMulai)
    .limit(1);
  if (bentrok && bentrok.length > 0) {
    const b = bentrok[0] as { jenis: string; status: string; tgl_mulai: string };
    return {
      ok: false,
      error: `Sudah ada pengajuan ${b.jenis} (${b.status}) di tanggal itu, mulai ${b.tgl_mulai}.`,
    };
  }

  const hariKerja = await hitungHariKerja(p.employeeId, p.tglMulai, p.tglSelesai);

  if (p.jenis === 'Cuti') {
    const kuota = await getSisaCuti(p.employeeId, p.tglMulai);
    if (kuota.sisaAmbilBulan < 1) {
      return {
        ok: false,
        error: `Jatah pengambilan cuti bulan itu sudah habis (maksimal ${kuota.maksPerBulan} kali sebulan).`,
      };
    }
    if (hariKerja > kuota.sisa) {
      return {
        ok: false,
        error: `Sisa cuti tahun ini ${kuota.sisa} hari kerja, sedangkan pengajuan ini ${hariKerja} hari kerja.`,
      };
    }
  }

  const { data, error } = await getSupabaseAdmin()
    .from('leave_requests')
    .insert({
      employee_id: p.employeeId,
      jenis: p.jenis,
      tgl_mulai: p.tglMulai,
      tgl_selesai: p.tglSelesai,
      alasan: (p.alasan || '').slice(0, 500),
      surat_path: p.suratPath || null,
    })
    .select('id')
    .single();
  if (error) return { ok: false, error: error.message };
  return { ok: true, id: (data as { id: string }).id, hariKerja };
}

const PESAN_SQL: Record<string, string> = {
  PENGAJUAN_TIDAK_DITEMUKAN: 'Pengajuan tidak ditemukan.',
  KUOTA_BULAN_HABIS: 'Jatah pengambilan cuti bulan itu sudah habis (maksimal 2 kali sebulan).',
  KUOTA_TAHUN_HABIS: 'Sisa cuti tahun ini tidak cukup untuk pengajuan ini.',
};

export interface HasilKeputusan {
  ok: boolean;
  error?: string;
  status?: string;
  dibayar?: boolean;
  hariKerja?: number;
  absensiDitulis?: number;
}

export async function putuskanIzin(
  id: string, setuju: boolean, catatan: string, oleh: string
): Promise<HasilKeputusan> {
  const { data, error } = await getSupabaseAdmin().rpc('hr_putuskan_izin', {
    p_id: id,
    p_setuju: setuju,
    p_catatan: (catatan || '').slice(0, 500),
    p_oleh: oleh,
  });
  if (error) {
    const kode = (error.message || '').split(':')[0].trim();
    if (kode === 'PENGAJUAN_SUDAH_DIPUTUS') {
      return { ok: false, error: 'Pengajuan ini sudah diputus sebelumnya. Muat ulang halaman.' };
    }
    return { ok: false, error: PESAN_SQL[kode] || error.message };
  }
  const d = (data || {}) as Record<string, unknown>;
  return {
    ok: true,
    status: d.status as string,
    dibayar: d.dibayar as boolean,
    hariKerja: d.hari_kerja as number,
    absensiDitulis: d.absensi_ditulis as number,
  };
}

/**
 * Tautan bertanda tangan untuk melihat surat dokter.
 *
 * Buckets 'berkas-izin' PRIVAT: surat dokter adalah data kesehatan, bukan
 * berkas yang boleh terbuka bagi siapa pun yang menebak URL-nya. Tautannya
 * dibuat sesaat dan kedaluwarsa dalam lima menit.
 */
export async function tautanSurat(path: string): Promise<string | null> {
  const { data } = await getSupabaseAdmin()
    .storage.from('berkas-izin').createSignedUrl(path, 300);
  return data?.signedUrl || null;
}

export async function unggahSurat(
  employeeId: string, berkas: File
): Promise<{ ok: boolean; path?: string; error?: string }> {
  const BATAS_MB = 10;
  if (berkas.size > BATAS_MB * 1024 * 1024) {
    return { ok: false, error: `Berkas melebihi ${BATAS_MB} MB. Foto surat saja sudah cukup.` };
  }
  const tipe = berkas.type || 'application/octet-stream';
  const bolehkan = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'application/pdf'];
  if (!bolehkan.includes(tipe)) {
    return { ok: false, error: 'Surat harus berupa foto (JPG/PNG) atau PDF.' };
  }
  const ext = tipe === 'application/pdf' ? 'pdf' : (tipe.split('/')[1] || 'jpg');
  const nama = `${employeeId}/${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${ext}`;
  const buf = Buffer.from(await berkas.arrayBuffer());
  const { error } = await getSupabaseAdmin()
    .storage.from('berkas-izin')
    .upload(nama, buf, { contentType: tipe, upsert: false });
  if (error) {
    return { ok: false, error: `Gagal mengunggah surat: ${error.message}` };
  }
  return { ok: true, path: nama };
}
