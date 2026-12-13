import { C } from './theme';
import Reveal from './Reveal';

/**
 * SECTION 03 — Benefits.
 * Split-screen: satu foto besar + empat manfaat ringkas. Tanpa paragraf panjang.
 */
const items = [
  { n: '01', t: 'Tidak perlu memproduksi sendiri', d: 'Dapur kami yang membuat.' },
  { n: '02', t: 'Tidak perlu menyimpan stok', d: 'Produksi jalan setelah ada pesanan.' },
  { n: '03', t: 'Materi promosi tersedia', d: 'Katalog, foto, dan konten siap posting.' },
  { n: '04', t: 'Dukungan pemrosesan pesanan', d: 'Tim kami bantu sampai barang terkirim.' },
];

export default function BenefitsSplit({ image }: { image: string }) {
  return (
    <section style={{ background: C.ivory }}>
      <div className="grid lg:grid-cols-2">
        <div className="flex justify-center lg:justify-end px-6 lg:px-0 py-12 lg:py-20">
          {/* Foto asli 480x600 — ditampilkan mendekati ukuran aslinya agar tajam */}
          <img src={image} alt="Penyajian Dawet Rengganis" width={480} height={600} loading="lazy"
            className="w-full max-w-[420px] aspect-[4/5] object-cover rounded-[1.75rem]" />
        </div>

        <div className="px-6 sm:px-12 lg:px-16 py-14 lg:py-24 flex flex-col justify-center">
          <Reveal>
            <h2 className="font-serif leading-tight mb-10 max-w-[16ch]" style={{ color: C.forest, fontSize: 'clamp(1.9rem,3.6vw,3rem)' }}>
              Kamu Fokus Jualan. Kami Bantu di Belakangnya.
            </h2>
          </Reveal>

          <div className="grid sm:grid-cols-2 gap-x-8 gap-y-7">
            {items.map((it, i) => (
              <Reveal key={it.n} delay={i * 70}>
                <div className="group">
                  <span className="font-serif text-xl block mb-1 transition-colors" style={{ color: C.gold }}>{it.n}</span>
                  <h3 className="font-semibold text-[15px] mb-1 leading-snug" style={{ color: C.forest }}>{it.t}</h3>
                  <p className="text-[14px] leading-relaxed" style={{ color: C.muted }}>{it.d}</p>
                  <span className="block mt-3 h-px w-10 transition-all duration-300 group-hover:w-20" style={{ background: `${C.gold}99` }} />
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
