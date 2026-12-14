import { getSupabaseAdmin, isAdminConfigured } from './supabaseAdmin';
import { BULAN_NONAKTIF } from './mitra-bisnis';
import { wilayahMitra, urutWilayah } from './mitra-wilayah';

/**
 * Ringkasan dan rekap kemitraan (SERVER-ONLY).
 *
 * Satu aturan yang dipegang di sini: setiap angka dihitung ulang dari
 * baris aslinya, tidak ada yang disimpan sebagai total. Total yang
 * disimpan akan berbohong begitu ada satu pesanan dibatalkan atau satu
 * klaim disetujui, dan kebohongan itu tidak terlihat sampai ada yang
 * menghitung manual.
 *
 * Yang dihitung "dalam periode" mengikuti kejadiannya, bukan tanggal
 * pesanannya: pesanan dihitung saat dibuat, pengiriman saat dikirim,
 * penerimaan saat diterima. Jadi pesanan akhir November yang diterima
 * awal Desember masuk ke penjualan November dan penerimaan Desember —
 * yang memang begitu kenyataannya.
 */

export interface BarisWilayah {
  wilayah: string; mitra: number; mitraAktif: number;
  pesanan: number; botol: number; nilai: number;
}
export interface BarisProduk { nama: string; ukuran: string; botol: number; nilai: number }
export interface BarisMitraTeratas {
  id: string; nama: string; wilayah: string; pesanan: number; botol: number; nilai: number;
}

export interface Ringkasan {
  periode: { dari: string | null; sampai: string | null; label: string };
  penjualan: {
    pesanan: number; botol: number; nilai: number; rataPerPesanan: number;
    mitraBertransaksi: number;
  };
  alur: {
    dibuat: number; dikirim: number; diterima: number; dibatalkan: number;
    nilaiDibatalkan: number;
  };
  klaim: { jumlah: number; botol: number; disetujui: number; nilaiGanti: number; menunggu: number };
  saldo: { topupMasuk: number; cashback: number; saldoBeredar: number };
  mitra: { total: number; aktif: number; nonaktif: number; belumPernahPesan: number };
  wilayah: BarisWilayah[];
  produk: BarisProduk[];
  teratas: BarisMitraTeratas[];
}

const n = (v: unknown) => Number(v) || 0;
/** Tanggal lokal (WIB) dari timestamp UTC, untuk perbandingan periode. */
const tglWIB = (iso: unknown): string =>
  iso ? new Date(new Date(String(iso)).getTime() + 7 * 3600 * 1000).toISOString().slice(0, 10) : '';

const dalam = (tgl: string, dari: string | null, sampai: string | null) =>
  !!tgl && (!dari || tgl >= dari) && (!sampai || tgl <= sampai);

/** Baris mentah yang dibutuhkan perhitungan. Dipisah supaya bisa diuji. */
export interface DataMentah {
  mitra: Record<string, unknown>[];
  pesanan: Record<string, unknown>[];
  item: Record<string, unknown>[];
  klaim: Record<string, unknown>[];
  saldo: Record<string, unknown>[];
}

export function ringkasanKosong(
  dari: string | null, sampai: string | null, label: string
): Ringkasan {
  return {
    periode: { dari, sampai, label },
    penjualan: { pesanan: 0, botol: 0, nilai: 0, rataPerPesanan: 0, mitraBertransaksi: 0 },
    alur: { dibuat: 0, dikirim: 0, diterima: 0, dibatalkan: 0, nilaiDibatalkan: 0 },
    klaim: { jumlah: 0, botol: 0, disetujui: 0, nilaiGanti: 0, menunggu: 0 },
    saldo: { topupMasuk: 0, cashback: 0, saldoBeredar: 0 },
    mitra: { total: 0, aktif: 0, nonaktif: 0, belumPernahPesan: 0 },
    wilayah: [], produk: [], teratas: [],
  };
}

export async function getRingkasan(
  dari: string | null,
  sampai: string | null,
  label = 'Semua periode'
): Promise<Ringkasan> {
  if (!isAdminConfigured()) return ringkasanKosong(dari, sampai, label);

  const db = getSupabaseAdmin();
  const [mitraRes, pesananRes, itemRes, klaimRes, saldoRes] = await Promise.all([
    db.from('mitra_dropship').select('id, nama, kota, wilayah, status').eq('status', 'aktif').limit(1000),
    db.from('mitra_pesanan')
      .select('id, mitra_id, subtotal, total_botol, status, created_at, tgl_kirim, tgl_diterima')
      .limit(10000),
    db.from('mitra_pesanan_item').select('pesanan_id, nama, ukuran, qty, harga').limit(50000),
    db.from('mitra_klaim').select('mitra_id, jumlah_botol, status, nominal_ganti, created_at').limit(5000),
    db.from('mitra_saldo').select('mitra_id, nominal, tipe, status, created_at').eq('status', 'verified').limit(20000),
  ]);

  return hitungRingkasan(
    {
      mitra: (mitraRes.data ?? []) as Record<string, unknown>[],
      pesanan: (pesananRes.data ?? []) as Record<string, unknown>[],
      item: (itemRes.data ?? []) as Record<string, unknown>[],
      klaim: (klaimRes.data ?? []) as Record<string, unknown>[],
      saldo: (saldoRes.data ?? []) as Record<string, unknown>[],
    },
    dari, sampai, label,
  );
}

/**
 * Perhitungan murni dari baris mentah. Tidak menyentuh basis data, jadi
 * bisa diuji langsung dengan data buatan — dan memang perlu, karena di
 * sinilah kesalahan paling mudah menyelinap tanpa terlihat.
 */
export function hitungRingkasan(
  data: DataMentah,
  dari: string | null,
  sampai: string | null,
  label = 'Semua periode'
): Ringkasan {
  const { mitra, pesanan, item, klaim, saldo } = data;
  const hasil = ringkasanKosong(dari, sampai, label);

  // --- Penjualan dan alur pesanan ---------------------------------
  const mitraSet = new Set<string>();
  const dalamPeriode = new Set<string>();      // id pesanan yang dibuat dalam periode
  const perMitra = new Map<string, { pesanan: number; botol: number; nilai: number }>();
  /** Pesanan terakhir tiap mitra, untuk hitungan aktif/nonaktif (tanpa periode). */
  const terakhir = new Map<string, string>();

  for (const p of pesanan) {
    const id = p.id as string;
    const mid = p.mitra_id as string;
    const batal = p.status === 'dibatalkan';
    const tglBuat = tglWIB(p.created_at);

    if (!batal) {
      const t = String(p.created_at ?? '');
      if (t && (!terakhir.get(mid) || t > (terakhir.get(mid) as string))) terakhir.set(mid, t);
    }

    if (dalam(tglBuat, dari, sampai)) {
      hasil.alur.dibuat += 1;
      if (batal) {
        hasil.alur.dibatalkan += 1;
        hasil.alur.nilaiDibatalkan += n(p.subtotal);
      } else {
        dalamPeriode.add(id);
        mitraSet.add(mid);
        hasil.penjualan.pesanan += 1;
        hasil.penjualan.botol += n(p.total_botol);
        hasil.penjualan.nilai += n(p.subtotal);
        const k = perMitra.get(mid) ?? { pesanan: 0, botol: 0, nilai: 0 };
        k.pesanan += 1; k.botol += n(p.total_botol); k.nilai += n(p.subtotal);
        perMitra.set(mid, k);
      }
    }

    if (!batal && dalam(tglWIB(p.tgl_kirim), dari, sampai)) hasil.alur.dikirim += 1;
    if (!batal && dalam(tglWIB(p.tgl_diterima), dari, sampai)) hasil.alur.diterima += 1;
  }

  hasil.penjualan.mitraBertransaksi = mitraSet.size;
  hasil.penjualan.rataPerPesanan = hasil.penjualan.pesanan
    ? Math.round(hasil.penjualan.nilai / hasil.penjualan.pesanan)
    : 0;

  // --- Rasa dan ukuran yang terjual --------------------------------
  const perProduk = new Map<string, BarisProduk>();
  for (const i of item) {
    if (!dalamPeriode.has(i.pesanan_id as string)) continue;
    const nama = (i.nama as string) || '—';
    const ukuran = (i.ukuran as string) || '—';
    const kunci = `${nama}|${ukuran}`;
    const b = perProduk.get(kunci) ?? { nama, ukuran, botol: 0, nilai: 0 };
    b.botol += n(i.qty);
    b.nilai += n(i.qty) * n(i.harga);
    perProduk.set(kunci, b);
  }
  hasil.produk = Array.from(perProduk.values()).sort((a, b) => b.botol - a.botol);

  // --- Klaim --------------------------------------------------------
  for (const k of klaim) {
    const t = tglWIB(k.created_at);
    if (!dalam(t, dari, sampai)) continue;
    hasil.klaim.jumlah += 1;
    hasil.klaim.botol += n(k.jumlah_botol);
    if (k.status === 'disetujui') {
      hasil.klaim.disetujui += 1;
      hasil.klaim.nilaiGanti += n(k.nominal_ganti);
    }
    if (k.status === 'menunggu') hasil.klaim.menunggu += 1;
  }

  // --- Saldo ---------------------------------------------------------
  for (const s of saldo) {
    hasil.saldo.saldoBeredar += n(s.nominal);          // saldo beredar tidak mengenal periode
    if (!dalam(tglWIB(s.created_at), dari, sampai)) continue;
    if (s.tipe === 'topup') hasil.saldo.topupMasuk += n(s.nominal);
    if (s.tipe === 'cashback') hasil.saldo.cashback += n(s.nominal);
  }

  // --- Mitra: aktif, nonaktif, dan sebaran wilayah --------------------
  const batasAktif = Date.now() - BULAN_NONAKTIF * 30 * 86_400_000;
  const perWilayah = new Map<string, BarisWilayah>();

  for (const m of mitra) {
    const id = m.id as string;
    const w = wilayahMitra((m.wilayah as string) || null, (m.kota as string) || null);
    const t = terakhir.get(id);
    const aktif = Boolean(t && Date.parse(t) >= batasAktif);

    hasil.mitra.total += 1;
    if (aktif) hasil.mitra.aktif += 1; else hasil.mitra.nonaktif += 1;
    if (!t) hasil.mitra.belumPernahPesan += 1;

    const b = perWilayah.get(w) ?? { wilayah: w, mitra: 0, mitraAktif: 0, pesanan: 0, botol: 0, nilai: 0 };
    b.mitra += 1;
    if (aktif) b.mitraAktif += 1;
    const agg = perMitra.get(id);
    if (agg) { b.pesanan += agg.pesanan; b.botol += agg.botol; b.nilai += agg.nilai; }
    perWilayah.set(w, b);
  }
  hasil.wilayah = Array.from(perWilayah.values()).sort((a, b) => urutWilayah(a.wilayah, b.wilayah));

  // --- Mitra dengan belanja terbesar pada periode ---------------------
  const namaMitra = new Map<string, Record<string, unknown>>();
  for (const m of mitra) namaMitra.set(m.id as string, m);
  hasil.teratas = Array.from(perMitra.entries())
    .map(([id, a]) => {
      const m = namaMitra.get(id);
      return {
        id,
        nama: (m?.nama as string) ?? 'Mitra terhapus',
        wilayah: m ? wilayahMitra((m.wilayah as string) || null, (m.kota as string) || null) : 'Luar area',
        pesanan: a.pesanan, botol: a.botol, nilai: a.nilai,
      };
    })
    .sort((a, b) => b.nilai - a.nilai)
    .slice(0, 10);

  hasil.periode = { dari, sampai, label };
  return hasil;
}
