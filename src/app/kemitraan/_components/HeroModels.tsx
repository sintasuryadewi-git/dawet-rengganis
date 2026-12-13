import { C, rp } from './theme';
import { MODELS, BIAYA_AKTIVASI_MITRA } from './business';
import CtaLink from './CtaLink';

/**
 * SECTION 01 — Hero.
 * Foto sajian asli hanya 480x600px, jadi ditampilkan dalam bingkai potret
 * (tidak dibentang) agar tetap tajam. Dua model kemitraan langsung terlihat.
 */
export default function HeroModels({ image, landscape }: { image: string; landscape?: string | null }) {
  return (
    <header className="relative overflow-hidden" style={{ background: C.ivory }}>
      <span className="absolute -top-32 -right-28 w-[560px] h-[560px] rounded-full opacity-70"
        style={{ background: `radial-gradient(circle, ${C.sand} 0%, transparent 70%)` }} aria-hidden="true" />

      <div className={
        landscape
          ? 'relative max-w-6xl mx-auto px-6 pt-12 pb-16 sm:pt-16 sm:pb-20 flex flex-col gap-10'
          : 'relative max-w-6xl mx-auto px-6 pt-12 pb-16 sm:pt-16 sm:pb-20 grid lg:grid-cols-[1.02fr_0.98fr] gap-10 lg:gap-14 items-center'
      }>
        <div className={landscape ? 'max-w-3xl' : 'order-2 lg:order-1'}>
          <p className="text-[11px] tracking-[0.32em] uppercase mb-5" style={{ color: C.green }}>
            Kemitraan Dawet Rengganis
          </p>
          <h1 className="font-serif leading-[1.06] mb-5 max-w-[14ch]" style={{ color: C.forest, fontSize: 'clamp(2.3rem, 5vw, 3.9rem)' }}>
            Jual Dawet Rengganis. Pilih Cara yang Paling Cocok untukmu.
          </h1>
          <p className="text-[16px] leading-relaxed max-w-lg mb-7" style={{ color: C.muted }}>
            Mulai tanpa menyimpan stok sendiri, atau jadi Stockist dan raih komisi{' '}
            <b style={{ color: C.forest }}>{rp(MODELS.stockist.komisiTinggi)} per botol</b> mulai
            pembelian {MODELS.stockist.ambang} botol dalam satu transaksi.
          </p>

          {/* Petunjuk dua model */}
          <div className="grid sm:grid-cols-2 gap-3 mb-7 max-w-lg">
            {(['dropshipper', 'stockist'] as const).map((k) => {
              const m = MODELS[k];
              return (
                <div key={k} className="rounded-2xl px-4 py-3.5"
                  style={{ background: C.cream, border: `1px solid ${C.taupe}55` }}>
                  <p className="text-[13px] font-bold mb-0.5" style={{ color: C.forest }}>{m.label}</p>
                  <p className="text-[12px]" style={{ color: C.muted }}>
                    {rp(m.komisiTinggi)}/botol mulai <b>{m.ambang} botol</b> per transaksi
                  </p>
                </div>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row gap-3 mb-5">
            <CtaLink href="#model" event="partnership_hero_cta_click"
              className="rounded-full px-8 py-4 text-sm font-bold text-center transition-transform duration-200 hover:scale-[1.03] active:scale-[0.98]"
              style={{ background: C.forest, color: C.ivory }}>
              Pilih Model Kemitraan
            </CtaLink>
            <CtaLink href="#produk" event="partnership_product_cta_click"
              className="rounded-full px-8 py-4 text-sm font-semibold text-center border"
              style={{ borderColor: `${C.forest}33`, color: C.forest }}>
              Kenali Produk Rengganis
            </CtaLink>
          </div>

          <p className="text-[13px]" style={{ color: C.muted }}>
            Aktivasi <b style={{ color: C.forest }}>{rp(BIAYA_AKTIVASI_MITRA)}</b> — seluruhnya jadi saldo belanja pertamamu.
          </p>
        </div>

        <div className={landscape ? 'w-full' : 'order-1 lg:order-2 flex justify-center lg:justify-end'}>
          <figure className={landscape ? 'relative w-full' : 'relative w-full max-w-[420px]'}>
            <span className="absolute -inset-4 rounded-[2rem] -z-10" style={{ background: C.sand }} aria-hidden="true" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={landscape || image}
              alt={landscape
                ? 'Botol Dawet Rengganis 150 ml dan 250 ml'
                : 'Sajian Dawet Rengganis dengan gula aren dan daun pandan'}
              width={landscape ? 2400 : 480}
              height={landscape ? 1200 : 600}
              fetchPriority="high"
              className={landscape
                ? 'w-full aspect-[2/1] object-cover rounded-[1.75rem]'
                : 'w-full aspect-[4/5] object-cover rounded-[1.75rem]'}
            />
          </figure>
        </div>
      </div>
    </header>
  );
}
