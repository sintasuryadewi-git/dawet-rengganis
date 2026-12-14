/**
 * Pilihan periode untuk rekap.
 *
 * Semua tanggal dihitung di WIB, bukan UTC. Tanpa itu, "hari ini" di
 * dashboard berganti pukul 07.00 pagi — dan rekap harian akan terlihat
 * kosong setiap pagi sampai jam tujuh.
 */

export const hariWIB = (geser = 0): Date =>
  new Date(Date.now() + 7 * 3600 * 1000 + geser * 86_400_000);

const iso = (d: Date) => d.toISOString().slice(0, 10);

export type Preset =
  | 'semua' | 'bulan-ini' | 'bulan-lalu' | '30-hari' | '90-hari' | 'tahun-ini' | 'kustom';

export const LABEL_PRESET: Record<Preset, string> = {
  'semua': 'Semua periode',
  'bulan-ini': 'Bulan ini',
  'bulan-lalu': 'Bulan lalu',
  '30-hari': '30 hari terakhir',
  '90-hari': '90 hari terakhir',
  'tahun-ini': 'Tahun ini',
  'kustom': 'Periode tertentu',
};

/** Rentang tanggal untuk sebuah preset. null berarti tak berbatas. */
export function rentang(preset: Preset): { dari: string | null; sampai: string | null } {
  const kini = hariWIB();
  const y = kini.getUTCFullYear();
  const m = kini.getUTCMonth();

  switch (preset) {
    case 'bulan-ini':
      return { dari: iso(new Date(Date.UTC(y, m, 1))), sampai: iso(kini) };
    case 'bulan-lalu':
      return {
        dari: iso(new Date(Date.UTC(y, m - 1, 1))),
        sampai: iso(new Date(Date.UTC(y, m, 0))),
      };
    case '30-hari':
      return { dari: iso(hariWIB(-29)), sampai: iso(kini) };
    case '90-hari':
      return { dari: iso(hariWIB(-89)), sampai: iso(kini) };
    case 'tahun-ini':
      return { dari: iso(new Date(Date.UTC(y, 0, 1))), sampai: iso(kini) };
    default:
      return { dari: null, sampai: null };
  }
}
