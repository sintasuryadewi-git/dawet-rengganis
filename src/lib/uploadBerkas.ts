/**
 * Unggah berkas apa adanya ke Supabase Storage (KLIEN).
 *
 * Berbeda dari uploadToSupabaseStorage di db.ts, yang menerima data URL
 * base64. Base64 membengkakkan berkas sekitar sepertiga dan harus muat
 * seluruhnya di memori — boleh untuk tangkapan layar, berbahaya untuk video
 * klaim dari ponsel yang bisa puluhan megabita. Di sini berkasnya dikirim
 * sebagai Blob, jadi yang diunggah persis sebesar aslinya.
 */

const EKSTENSI: Record<string, string> = {
  'video/mp4': 'mp4', 'video/quicktime': 'mov', 'video/webm': 'webm', 'video/3gpp': '3gp',
  'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/heic': 'heic',
};

export const BATAS_UNGGAH_MB = 60;

export async function unggahBerkas(file: File, folder: string): Promise<string> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
  if (!url || !anon) throw new Error('Penyimpanan berkas belum dikonfigurasi.');

  if (file.size > BATAS_UNGGAH_MB * 1024 * 1024) {
    throw new Error(
      `Berkas ${(file.size / 1048576).toFixed(0)} MB, melebihi batas ${BATAS_UNGGAH_MB} MB. ` +
      'Rekam ulang lebih pendek — 10–15 detik sudah cukup untuk menunjukkan kerusakan.'
    );
  }

  const ext = EKSTENSI[file.type] || (file.name.split('.').pop() || 'bin').toLowerCase().slice(0, 5);
  const nama = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${ext}`;

  const { createClient } = await import('@supabase/supabase-js');
  const supabase = createClient(url, anon);
  const { error } = await supabase.storage.from('nota-struk').upload(nama, file, {
    contentType: file.type || 'application/octet-stream',
    cacheControl: '3600',
    upsert: false,
  });
  if (error) throw new Error(`Gagal mengunggah berkas: ${error.message}`);

  return `${url}/storage/v1/object/public/nota-struk/${nama}`;
}

/**
 * Waktu rekam berkas, dari metadata berkas itu sendiri.
 *
 * Peramban hanya memberi lastModified. Pada berkas hasil kamera, itu waktu
 * rekam; pada berkas hasil unduhan ulang dari chat, itu waktu unduh — yang
 * justru ingin kita tolak, karena bukti yang dikirim ulang lewat chat sudah
 * kehilangan jejak aslinya. Nilai 0 atau tanggal yang mustahil dianggap
 * tidak ada, dan klaim tanpa waktu rekam tidak diterima.
 */
export function waktuRekam(file: File): string | null {
  const t = file.lastModified;
  if (!t || t < 946_684_800_000) return null;          // sebelum tahun 2000
  if (t > Date.now() + 86_400_000) return null;        // lebih dari sehari di masa depan
  return new Date(t).toISOString();
}
