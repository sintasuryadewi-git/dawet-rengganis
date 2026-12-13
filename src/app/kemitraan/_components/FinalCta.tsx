import { C, waLink } from './theme';
import CtaLink from './CtaLink';
import KemitraanForm from '../KemitraanForm';

/** SECTION 09 — CTA penutup sekaligus titik konversi. */
export default function FinalCta() {
  return (
    <section id="daftar" className="relative scroll-mt-16 overflow-hidden" style={{ background: C.forest }}>
      <span className="absolute inset-0 opacity-[0.07]" aria-hidden="true"
        style={{ backgroundImage: `radial-gradient(circle at 20% 30%, ${C.ivory} 1px, transparent 1px)`, backgroundSize: '30px 30px' }} />
      <div className="relative max-w-5xl mx-auto px-6 py-16 sm:py-24 grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
        <div>
          <h2 className="font-serif leading-[1.1] mb-4 max-w-[16ch]" style={{ color: C.ivory, fontSize: 'clamp(1.9rem,4.2vw,3rem)' }}>
            Siap Mulai Jualan Dawet Rengganis dengan Cara yang Cocok untukmu?
          </h2>
          <p className="text-[15px] leading-relaxed max-w-sm mb-7" style={{ color: '#F7F3E9C4' }}>
            Pilih model kemitraan, kenali sistemnya, lalu mulai kembangkan jaringan pelangganmu
            bersama Rengganis.
          </p>
          <CtaLink href={waLink('Halo admin Dawet Rengganis, saya mau konsultasi soal kemitraan.')}
            event="partnership_whatsapp_click" params={{ from: 'final_cta' }} external
            className="inline-block rounded-full px-7 py-3.5 text-sm font-semibold border"
            style={{ borderColor: '#F7F3E955', color: C.ivory }}>
            Konsultasi dengan Admin
          </CtaLink>
        </div>
        <div><KemitraanForm /></div>
      </div>
    </section>
  );
}
