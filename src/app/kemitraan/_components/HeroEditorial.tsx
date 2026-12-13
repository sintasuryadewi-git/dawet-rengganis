import { C, rp, BIAYA_AKTIVASI } from './theme';
import CtaLink from './CtaLink';

/**
 * SECTION 01 — Hero editorial.
 * Foto produk asli hanya 480x600px, jadi TIDAK dibentang full-bleed (akan buram
 * dan komposisinya terpotong). Foto ditampilkan dalam bingkai potret 4:5 pada
 * ukuran mendekati aslinya agar tetap tajam, dengan latar terang.
 */
export default function HeroEditorial({ image }: { image: string }) {
  return (
    <section className="relative overflow-hidden" style={{ background: C.ivory }}>
      <span
        className="absolute -top-24 -right-24 w-[520px] h-[520px] rounded-full opacity-60"
        style={{ background: `radial-gradient(circle, ${C.sand} 0%, transparent 70%)` }}
        aria-hidden="true"
      />
      <div className="relative max-w-6xl mx-auto px-6 py-14 sm:py-20 grid lg:grid-cols-[1.05fr_0.95fr] gap-10 lg:gap-16 items-center">
        <div className="order-2 lg:order-1">
          <p className="text-[11px] tracking-[0.32em] uppercase mb-5" style={{ color: C.green }}>
            Kemitraan Dawet Rengganis
          </p>
          <h1 className="font-serif leading-[1.05] mb-6 max-w-[13ch]" style={{ color: C.forest, fontSize: 'clamp(2.5rem, 5.4vw, 4.2rem)' }}>
            Jual Dawet Rengganis. Kami Bantu Urus Sisanya.
          </h1>
          <p className="text-[17px] leading-relaxed max-w-md mb-8" style={{ color: C.muted }}>
            Kenalkan Dawet Rengganis dan dapatkan komisi dari setiap penjualan yang berhasil.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 mb-6">
            <CtaLink href="#daftar" event="partnership_hero_cta_click"
              className="rounded-full px-9 py-4 text-sm font-bold text-center transition-transform duration-200 hover:scale-[1.03] active:scale-[0.98]"
              style={{ background: C.forest, color: C.ivory }}>
              Gabung Jadi Mitra
            </CtaLink>
            <CtaLink href="#cara-kerja" event="partnership_how_it_works_click"
              className="rounded-full px-9 py-4 text-sm font-semibold text-center border transition-colors"
              style={{ borderColor: `${C.forest}33`, color: C.forest }}>
              Lihat Cara Kerjanya
            </CtaLink>
          </div>

          <p className="text-[13px]" style={{ color: C.muted }}>
            Tanpa stok · tanpa produksi · aktivasi <b style={{ color: C.forest }}>{rp(BIAYA_AKTIVASI)}</b> yang jadi saldo belanja
          </p>
        </div>

        {/* Foto dalam bingkai potret — ukuran dijaga agar tetap tajam */}
        <div className="order-1 lg:order-2 flex justify-center lg:justify-end">
          <figure className="relative w-full max-w-[430px]">
            <span className="absolute -inset-4 rounded-[2rem] -z-10" style={{ background: C.sand }} aria-hidden="true" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image} alt="Segelas Dawet Rengganis dengan topping dan gula aren"
              width={480} height={600} fetchPriority="high"
              className="w-full aspect-[4/5] object-cover rounded-[1.75rem]" />
            <figcaption
              className="absolute -bottom-5 left-5 rounded-full px-5 py-2.5 text-[12px] font-bold shadow-sm"
              style={{ background: C.forest, color: C.gold }}>
              Komisi Rp1.500 / botol
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
