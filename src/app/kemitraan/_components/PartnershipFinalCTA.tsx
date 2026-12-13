import { C, waLink } from './theme';
import CtaLink from './CtaLink';

/** SECTION 9 — Final CTA. */
export default function PartnershipFinalCTA({ image }: { image: string | null }) {
  return (
    <section className="relative overflow-hidden" style={{ background: C.forest }}>
      {image && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={image} alt="" aria-hidden="true" className="absolute inset-0 w-full h-full object-cover opacity-20" loading="lazy" />
          <div className="absolute inset-0" style={{ background: `linear-gradient(to right, ${C.forest}F2, ${C.forest}CC)` }} aria-hidden="true" />
        </>
      )}
      <div className="relative max-w-3xl mx-auto px-6 py-16 sm:py-24 text-center">
        <h2 className="font-serif text-[1.9rem] leading-tight sm:text-4xl mb-4" style={{ color: C.ivory }}>
          Satu Langkah Kecil untuk Memulai Peluang Baru.
        </h2>
        <p className="text-[15px] leading-relaxed max-w-xl mx-auto mb-8" style={{ color: '#F7F3E9BB' }}>
          Mulai kenalkan Dawet Rengganis kepada orang-orang di sekitarmu dan jadilah bagian dari
          perjalanan brand minuman tradisional Indonesia yang terus berkembang.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <CtaLink
            href="#daftar" event="partnership_final_cta_click"
            className="rounded-full px-8 py-3.5 text-sm font-bold text-white"
            style={{ background: C.gold }}
          >
            Gabung Jadi Mitra Rengganis
          </CtaLink>
          <CtaLink
            href={waLink('Halo admin Dawet Rengganis, saya mau tanya soal kemitraan dropshipper.')}
            event="partnership_whatsapp_click" params={{ from: 'final_cta' }} external
            className="rounded-full px-8 py-3.5 text-sm font-semibold border"
            style={{ borderColor: '#F7F3E955', color: C.ivory }}
          >
            Tanya via WhatsApp
          </CtaLink>
        </div>
      </div>
    </section>
  );
}
