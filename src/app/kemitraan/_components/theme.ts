/** Palet & konstanta halaman Kemitraan (sesuai brand guideline). */
export const C = {
  forest: '#173F32',  // Deep Forest Green — primary
  green: '#496B4E',   // Natural Green — secondary
  ivory: '#F7F3E9',   // Warm Ivory — background utama
  cream: '#FFFDF7',   // Soft Cream — background card
  gold: '#C5A66B',    // Muted Gold — aksen kecil
  brown: '#382E25',   // Earthy Brown — tipografi
  taupe: '#B5A58F',   // Warm Taupe — HANYA garis/elemen, bukan teks
  muted: '#6F6354',   // teks sekunder (kontras cukup di latar terang)
  sand:  '#EFE6D5',   // bidang hangat lembut
} as const;

export const WA_NUMBER = '6285231954540';

export const BIAYA_AKTIVASI = 80000;
export const KOMISI_DASAR = 1500;
export const KOMISI_TINGKAT_2 = 2000;
export const AMBANG_BOTOL = 100;

export const waLink = (text: string) =>
  `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`;

export const rp = (n: number) => 'Rp' + Math.round(n).toLocaleString('id-ID');
