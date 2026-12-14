/**
 * Pengelompokan mitra per area per kota.
 *
 * Mitra mengisi kotanya sendiri saat mendaftar, jadi isinya bebas:
 * "Rungkut", "sby timur", "Gresik kota". Fungsi di sini menebak
 * wilayahnya dari teks itu supaya daftar mitra bisa dikelompokkan tanpa
 * menunggu seluruh data dirapikan. Tebakan yang salah diperbaiki admin
 * lewat kolom `wilayah` di tabel mitra, dan koreksi itu selalu menang.
 */

export const WILAYAH = [
  'Surabaya Pusat',
  'Surabaya Utara',
  'Surabaya Timur',
  'Surabaya Selatan',
  'Surabaya Barat',
  'Kota Gresik',
  'Kab Gresik',
  'Kota Sidoarjo',
  'Kab Sidoarjo',
  'Belum dipetakan',
  'Luar area',
] as const;

export type Wilayah = (typeof WILAYAH)[number];

/** Kecamatan per wilayah. Dipakai untuk menebak dari alamat atau nama kota. */
const KECAMATAN: Record<string, string[]> = {
  'Surabaya Pusat': ['tegalsari', 'simokerto', 'genteng', 'bubutan'],
  'Surabaya Utara': ['bulak', 'kenjeran', 'semampir', 'pabean', 'krembangan', 'perak'],
  'Surabaya Timur': [
    'gubeng', 'gunung anyar', 'gununganyar', 'sukolilo', 'tambaksari', 'mulyorejo',
    'rungkut', 'tenggilis', 'keputih', 'medokan', 'kertajaya', 'manyar kertoarjo',
  ],
  'Surabaya Selatan': [
    'wonokromo', 'wonocolo', 'wiyung', 'karang pilang', 'karangpilang', 'jambangan',
    'gayungan', 'dukuh pakis', 'dukuhpakis', 'sawahan', 'margorejo', 'ketintang',
  ],
  'Surabaya Barat': [
    'benowo', 'pakal', 'asemrowo', 'sukomanunggal', 'tandes', 'sambikerep',
    'lakarsantri', 'citraland', 'darmo permai',
  ],
  'Kota Gresik': ['kebomas', 'manyar', 'gresik kota', 'kota gresik', 'gkb', 'petrokimia'],
  'Kab Gresik': [
    'driyorejo', 'menganti', 'cerme', 'benjeng', 'balongpanggang', 'duduksampeyan',
    'bungah', 'sidayu', 'dukun', 'panceng', 'ujungpangkah', 'wringinanom', 'kedamean',
    'sangkapura', 'tambak', 'legundi',
  ],
  'Kota Sidoarjo': ['sidoarjo kota', 'kota sidoarjo', 'sidokare', 'lemahputro'],
  'Kab Sidoarjo': [
    'waru', 'taman', 'krian', 'gedangan', 'buduran', 'candi', 'tanggulangin', 'porong',
    'sukodono', 'sedati', 'wonoayu', 'tulangan', 'prambon', 'krembung', 'balongbendo',
    'jabon', 'tarik', 'juanda', 'aloha',
  ],
};

/** Penyebutan arah yang sering dipakai orang: "sby timur", "surabaya tmr". */
const ARAH: Array<[RegExp, Wilayah]> = [
  [/\b(sby|surabaya|sbya)\b[^a-z]{0,3}(timur|tmr|east)\b/, 'Surabaya Timur'],
  [/\b(sby|surabaya|sbya)\b[^a-z]{0,3}(barat|brt|west)\b/, 'Surabaya Barat'],
  [/\b(sby|surabaya|sbya)\b[^a-z]{0,3}(utara|utr|north)\b/, 'Surabaya Utara'],
  [/\b(sby|surabaya|sbya)\b[^a-z]{0,3}(selatan|sltn|south)\b/, 'Surabaya Selatan'],
  [/\b(sby|surabaya|sbya)\b[^a-z]{0,3}(pusat|tengah|center|centre)\b/, 'Surabaya Pusat'],
];

/** Kota yang disebut di teks, untuk mempersempit pencarian kecamatan. */
function kotaDisebut(s: string): 'surabaya' | 'gresik' | 'sidoarjo' | null {
  if (/\b(surabaya|sby|sbya)\b/.test(s)) return 'surabaya';
  if (/\bgresik\b/.test(s)) return 'gresik';
  if (/\bsidoarjo\b/.test(s)) return 'sidoarjo';
  return null;
}

const KOTA_WILAYAH: Record<string, string[]> = {
  surabaya: ['Surabaya Pusat', 'Surabaya Utara', 'Surabaya Timur', 'Surabaya Selatan', 'Surabaya Barat'],
  gresik: ['Kota Gresik', 'Kab Gresik'],
  sidoarjo: ['Kota Sidoarjo', 'Kab Sidoarjo'],
};

/** Cocokkan sebagai kata utuh, bukan potongan. */
const adaKata = (teks: string, kata: string) =>
  new RegExp(`(^|[^a-z])${kata.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^a-z])`).test(teks);

/**
 * Tebak wilayah dari teks bebas (kota dan/atau alamat).
 *
 * Nama kota diperiksa lebih dulu dan membatasi kecamatan mana yang boleh
 * cocok. Tanpa itu "Taman Pondok Indah, Surabaya" akan tertebak Kab
 * Sidoarjo hanya karena ada kecamatan bernama Taman di sana — kesalahan
 * yang tidak terlihat sampai seseorang membuka daftarnya.
 *
 * Bila kotanya dikenali tetapi areanya tidak, hasilnya 'Belum dipetakan',
 * bukan tebakan asal. Mitra itu muncul dalam kelompok tersendiri yang
 * tinggal dibetulkan admin, alih-alih duduk diam di wilayah yang salah.
 */
export function tebakWilayah(...teks: Array<string | null | undefined>): Wilayah | null {
  const s = teks.filter(Boolean).join(' ').toLowerCase();
  if (!s.trim()) return null;

  for (const [pola, wilayah] of ARAH) if (pola.test(s)) return wilayah;

  const kota = kotaDisebut(s);
  const kandidat = kota ? KOTA_WILAYAH[kota] : Object.keys(KECAMATAN);

  for (const wilayah of kandidat) {
    if ((KECAMATAN[wilayah] || []).some((k) => adaKata(s, k))) return wilayah as Wilayah;
  }

  return kota ? 'Belum dipetakan' : null;
}

/** Wilayah yang dipakai di tampilan: koreksi admin menang atas tebakan. */
export function wilayahMitra(
  simpanan: string | null | undefined,
  kota: string | null | undefined,
  alamat?: string | null
): Wilayah {
  const tersimpan = (simpanan || '').trim();
  if (tersimpan && (WILAYAH as readonly string[]).includes(tersimpan)) return tersimpan as Wilayah;
  return tebakWilayah(kota, alamat) ?? 'Luar area';
}

/** Urutan tetap supaya pengelompokan tidak berpindah-pindah tiap muat. */
export function urutWilayah(a: string, b: string): number {
  const ia = (WILAYAH as readonly string[]).indexOf(a);
  const ib = (WILAYAH as readonly string[]).indexOf(b);
  return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
}
