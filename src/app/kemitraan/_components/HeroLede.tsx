import { C, rp, BIAYA_AKTIVASI } from './theme';
import CtaLink from './CtaLink';

/**
 * SECTION 01 — Image-led hero.
 * Foto produk mendominasi; teks dijaga pendek agar langsung terbaca sekilas.
 */
export default function HeroLede({ image }: { image: string }) {
  return (
    <section className="relative min-h-[88svh] flex items-end overflow-hidden">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={image}
        alt="Segelas Dawet Rengganis yang siap dinikmati"
        className="absolute inset-0 w-full h-full object-cover"
        fetchPriority="high"
      />
      <div
        className="absolute inset-0"
        style={{ background: `linear-gradient(180deg, ${C.forest}66 0%, ${C.forest}59 30%, ${C.forest}D9 62%, ${C.forest} 100%)` }}
        aria-hidden="true"
      />

      <div className="relative w-full max-w-6xl mx-auto px-6 pb-14 sm:pb-20">
        <p className="text-[11px] tracking-[0.32em] uppercase mb-4" style={{ color: C.gold }}>
          Kemitraan Dawet Rengganis
        </p>
        <h1
          className="font-serif leading-[1.04] mb-5 max-w-[15ch] [text-shadow:0_2px_24px_rgba(0,0,0,.35)]"
          style={{ color: C.ivory, fontSize: 'clamp(2.4rem, 7vw, 4.6rem)' }}
        >
          Jual Dawet Rengganis. Kami Bantu Urus Sisanya.
        </h1>
        <p className="text-base sm:text-lg max-w-md mb-8" style={{ color: '#F7F3E9EE' }}>
          Kenalkan Dawet Rengganis dan dapatkan komisi dari setiap penjualan yang berhasil.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <CtaLink
            href="#daftar" event="partnership_hero_cta_click"
            className="rounded-full px-9 py-4 text-sm font-bold text-center text-white transition-transform duration-200 hover:scale-[1.03] active:scale-[0.98]"
            style={{ background: C.gold }}
          >
            Gabung Jadi Mitra
          </CtaLink>
          <CtaLink
            href="#cara-kerja" event="partnership_how_it_works_click"
            className="rounded-full px-9 py-4 text-sm font-semibold text-center border backdrop-blur-sm transition-colors"
            style={{ borderColor: '#F7F3E966', color: C.ivory, background: '#FFFFFF12' }}
          >
            Lihat Cara Kerjanya
          </CtaLink>
        </div>

        <p className="text-xs" style={{ color: '#F7F3E9CC' }}>
          Tanpa stok · tanpa produksi · aktivasi {rp(BIAYA_AKTIVASI)} yang jadi saldo belanja
        </p>
      </div>
    </section>
  );
}
