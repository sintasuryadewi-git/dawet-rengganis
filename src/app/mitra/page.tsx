import { redirect } from 'next/navigation';
import { getCurrentMitra, periodeWIB } from '@/lib/mitra-auth';
import { getSupabaseAdmin, isAdminConfigured } from '@/lib/supabaseAdmin';
import { getKatalog, getPesanan, getSaldo } from '@/lib/mitra-order';
import { getTopupMitra } from '@/lib/mitra-topup';
import { getKlaimMitra } from '@/lib/mitra-klaim';
import { getKoreksi, getPenjualan, getStok } from '@/lib/mitra-pos';
import MitraPos from './MitraPos';
import { getKonten } from '@/lib/mitra-konten';
import { getEventMitra } from '@/lib/mitra-event';
import MitraMateri from './MitraMateri';
import MitraDashboard from './MitraDashboard';
import MitraShell from './MitraShell';

/**
 * Dashboard Mitra — SERVER COMPONENT ber-gerbang sesi login mitra.
 * Menyiapkan profil, katalog, saldo, pesanan, dan target periode berjalan.
 */
export const dynamic = 'force-dynamic';

const C = { forest: '#173F32', ivory: '#F7F3E9', cream: '#FFFDF7', brown: '#382E25', taupe: '#B5A58F' };
const WA_ADMIN = '6285231954540';

async function getHargaRataRata(): Promise<number> {
  if (!isAdminConfigured()) return 0;
  try {
    const { data } = await getSupabaseAdmin()
      .from('products').select('price').eq('is_available', true).limit(50);
    const harga = (data || []).map((p) => Number(p.price) || 0).filter((n) => n > 0);
    if (harga.length === 0) return 0;
    return Math.round(harga.reduce((a, b) => a + b, 0) / harga.length);
  } catch {
    return 0;
  }
}

export default async function MitraPage() {
  const mitra = await getCurrentMitra();
  if (!mitra) redirect('/mitra/login?next=/mitra');

  const periode = periodeWIB();

  if (mitra.status !== 'aktif') {
    return (
      <main className="min-h-screen grid place-items-center p-6" style={{ background: C.ivory }}>
        <div className="max-w-md text-center rounded-3xl p-8" style={{ background: C.cream, border: `1px solid ${C.taupe}55` }}>
          <div className="text-4xl mb-3">⏳</div>
          <h1 className="font-serif text-2xl mb-2" style={{ color: C.forest }}>Menunggu aktivasi</h1>
          <p className="text-sm leading-relaxed" style={{ color: C.brown }}>
            Halo {mitra.nama}, akunmu sudah terdaftar tetapi kemitraanmu berstatus{' '}
            <b>{mitra.status}</b>. Dashboard terbuka setelah admin memverifikasi pembayaran
            aktivasimu. Hubungi admin bila sudah membayar lebih dari 1×24 jam lalu.
          </p>
        </div>
      </main>
    );
  }

  const [katalog, saldoData, pesanan, topup, klaim, stok, penjualan, koreksi, hargaRata] =
    await Promise.all([
      getKatalog(),
      getSaldo(mitra.mitraId),
      getPesanan(mitra.mitraId),
      getTopupMitra(mitra.mitraId),
      getKlaimMitra(mitra.mitraId),
      getStok(mitra.mitraId),
      getPenjualan(mitra.mitraId),
      getKoreksi(mitra.mitraId),
      getHargaRataRata(),
    ]);

  const [konten, event] = await Promise.all([
    getKonten(mitra.mitraId),
    getEventMitra(mitra.mitraId),
  ]);

  let target = { target_omset: 5_000_000, harga_per_botol: 0, botol_terjual: 0 };
  if (isAdminConfigured()) {
    const { data } = await getSupabaseAdmin()
      .from('mitra_target')
      .select('target_omset, harga_per_botol, botol_terjual')
      .eq('mitra_id', mitra.mitraId)
      .eq('periode', periode)
      .maybeSingle();
    if (data) {
      target = {
        target_omset: Number(data.target_omset) || 0,
        harga_per_botol: Number(data.harga_per_botol) || 0,
        botol_terjual: Number(data.botol_terjual) || 0,
      };
    }
  }
  if (!target.harga_per_botol) target.harga_per_botol = hargaRata || 15000;

  return (
    <MitraShell
      nama={mitra.nama}
      kota={mitra.kota}
      noHp={mitra.noHp}
      waAdmin={WA_ADMIN}
      saldo={saldoData.saldo}
      tertahan={saldoData.tertahan}
      mutasi={saldoData.mutasi}
      katalog={katalog}
      pesanan={pesanan}
      topup={topup}
      klaim={klaim}
      kasirTab={
        <MitraPos nama={mitra.nama} noHp={mitra.noHp} kota={mitra.kota}
          stok={stok} penjualan={penjualan} koreksi={koreksi} />
      }
      materiTab={
        <MitraMateri nama={mitra.nama} noHp={mitra.noHp} kota={mitra.kota}
          konten={konten} event={event} />
      }
      targetTab={
        <MitraDashboard
          nama={mitra.nama}
          kota={mitra.kota}
          noHp={mitra.noHp}
          periode={periode}
          initial={target}
          hargaRata={hargaRata}
          tanpaKerangka
        />
      }
    />
  );
}
