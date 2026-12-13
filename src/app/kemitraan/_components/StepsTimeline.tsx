import { C } from './theme';
import Reveal from './Reveal';

/** SECTION 05 — Timeline visual 4 langkah (horizontal desktop, vertikal mobile). */
const steps = [
  { n: '01', t: 'Daftar jadi mitra', d: 'Isi formulir singkat lalu selesaikan aktivasi.' },
  { n: '02', t: 'Kenali produk & materi', d: 'Katalog dan konten siap pakai dibagikan ke kamu.' },
  { n: '03', t: 'Promosikan ke pelanggan', d: 'Sebar lewat WhatsApp, media sosial, atau komunitasmu.' },
  { n: '04', t: 'Terima komisi', d: 'Dihitung dari pesanan yang berhasil diproses.' },
];

export default function StepsTimeline() {
  return (
    <section id="cara-kerja" className="py-16 sm:py-24 scroll-mt-2" style={{ background: C.ivory }}>
      <div className="max-w-6xl mx-auto px-6">
        <Reveal>
          <h2 className="font-serif leading-tight mb-12 max-w-[12ch]" style={{ color: C.forest, fontSize: 'clamp(1.9rem,4vw,3rem)' }}>
            Empat Langkah untuk Memulai.
          </h2>
        </Reveal>

        <ol className="relative grid gap-10 md:grid-cols-4 md:gap-6">
          {/* garis timeline */}
          <span className="hidden md:block absolute left-0 right-0 top-[18px] h-px" style={{ background: `${C.taupe}66` }} aria-hidden="true" />
          <span className="md:hidden absolute left-[18px] top-2 bottom-2 w-px" style={{ background: `${C.taupe}66` }} aria-hidden="true" />

          {steps.map((s, i) => (
            <li key={s.n} className="relative pl-12 md:pl-0">
              <Reveal delay={i * 90}>
                <span
                  className="absolute left-0 top-0 md:static w-9 h-9 rounded-full grid place-items-center font-serif text-sm font-bold md:mb-5"
                  style={{ background: C.forest, color: C.gold, boxShadow: `0 0 0 6px ${C.ivory}` }}
                >
                  {s.n}
                </span>
                <h3 className="font-semibold text-[15px] mb-1.5 md:mt-0" style={{ color: C.forest }}>{s.t}</h3>
                <p className="text-[14px] leading-relaxed" style={{ color: C.muted }}>{s.d}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
