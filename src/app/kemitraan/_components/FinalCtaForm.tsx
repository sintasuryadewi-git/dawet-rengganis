import { C } from './theme';
import KemitraanForm from '../KemitraanForm';

/**
 * SECTION 07 — Final CTA sekaligus titik konversi.
 * Form pendaftaran diletakkan di sini agar pengunjung tidak perlu mencari lagi.
 */
export default function FinalCtaForm({ image }: { image: string }) {
  return (
    <section id="daftar" className="relative scroll-mt-2 overflow-hidden" style={{ background: C.forest }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={image} alt="" aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover opacity-25" loading="lazy" />
      <div className="absolute inset-0" style={{ background: `linear-gradient(170deg, ${C.forest}E6, ${C.forest}FA)` }} aria-hidden="true" />

      <div className="relative max-w-5xl mx-auto px-6 py-16 sm:py-24 grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
        <div>
          <h2 className="font-serif leading-[1.08] mb-4 max-w-[14ch]" style={{ color: C.ivory, fontSize: 'clamp(2rem,4.5vw,3.2rem)' }}>
            Yuk, Mulai Jadi Bagian dari Rengganis.
          </h2>
          <p className="text-base max-w-sm" style={{ color: '#F7F3E9C4' }}>
            Satu langkah untuk mulai mengenalkan Dawet Rengganis kepada lebih banyak orang.
          </p>
        </div>

        <div>
          <KemitraanForm />
        </div>
      </div>
    </section>
  );
}
