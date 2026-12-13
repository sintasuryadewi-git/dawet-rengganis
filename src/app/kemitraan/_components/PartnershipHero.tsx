import { C, rp, BIAYA_AKTIVASI } from './theme';
import CtaLink from './CtaLink';

/**
 * SECTION 1 — Hero.
 * Desktop: teks + visual produk (komposisi editorial). Mobile: headline, CTA, lalu visual.
 */
export default function PartnershipHero({ heroImage }: { heroImage: string | null }) {
  return (
    <section className="relative overflow-hidden" style={{ background: C.forest }}>
      <div
        className="absolute inset-0 opacity-[0.06]"
        style={{ backgroundImage: `radial-gradient(circle at 15% 25%, ${C.ivory} 1px, transparent 1px)`, backgroundSize: '28px 28px' }}
        aria-hidden="true"
      />
      <div className="relative max-w-6xl mx-auto px-6 py-14 sm:py-20 grid lg:grid-cols-2 gap-10 lg:gap-14 items-center">
        {/* Teks */}
        <div className="order-1">
          <p className="text-[11px] tracking-[0.3em] uppercase mb-5" style={{ color: C.gold }}>
            Kemitraan Dawet Rengganis
          </p>
          <h1 className="font-serif text-[2.1rem] leading-[1.15] sm:text-5xl sm:leading-[1.1] mb-5" style={{ color: C.ivory }}>
            Suka Berbagi Rekomendasi Kuliner? Sekarang Saatnya Jadi Peluang Penghasilan.
          </h1>
          <p className="text-[15px] leading-relaxed mb-7 max-w-xl" style={{ color: '#F7F3E9CC' }}>
            Jadikan Dawet Rengganis sebagai produk yang kamu promosikan. Tidak perlu memasak,
            tidak perlu memproduksi minuman sendiri, dan tidak perlu mengurus pengiriman. Kamu
            fokus mengenalkan produk kepada pelanggan, sementara kami membantu proses di belakangnya.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 mb-5">
            <CtaLink
              href="#daftar" event="partnership_hero_cta_click"
              className="rounded-full px-8 py-3.5 text-sm font-bold text-center text-white"
              style={{ background: C.gold }}
            >
              Gabung Jadi Mitra
            </CtaLink>
            <CtaLink
              href="#cara-kerja" event="partnership_how_it_works_click"
              className="rounded-full px-8 py-3.5 text-sm font-semibold text-center border"
              style={{ borderColor: '#F7F3E955', color: C.ivory }}
            >
              Pelajari Cara Kerjanya
            </CtaLink>
          </div>

          {/* Transparansi biaya */}
          <p className="text-xs leading-relaxed" style={{ color: '#F7F3E999' }}>
            Biaya aktivasi <b style={{ color: C.gold }}>{rp(BIAYA_AKTIVASI)}</b> — seluruhnya
            dikonversi menjadi saldo belanja pertamamu, bukan biaya hangus.
          </p>
        </div>

        {/* Visual */}
        <div className="order-2">
          {heroImage ? (
            <div className="relative">
              <div
                className="absolute -inset-3 rounded-[2rem] opacity-30"
                style={{ background: `linear-gradient(140deg, ${C.gold}, transparent 60%)` }}
                aria-hidden="true"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={heroImage}
                alt="Minuman Dawet Rengganis siap dinikmati"
                className="relative w-full h-[260px] sm:h-[400px] object-cover rounded-[1.75rem]"
                loading="eager"
              />
            </div>
          ) : (
            <div
              className="w-full h-[240px] sm:h-[360px] rounded-[1.75rem] grid place-items-center text-center px-8"
              style={{ background: C.green, color: '#F7F3E9AA' }}
            >
              <span className="text-sm">Foto produk lifestyle akan tampil di sini</span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
