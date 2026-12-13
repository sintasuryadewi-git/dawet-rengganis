import { C } from './theme';

/** SECTION 07 — Dukungan pemasaran & operasional (pelengkap, bukan pengulangan dashboard). */
const ITEMS = [
  { t: 'Katalog rasa & ukuran', d: 'Daftar lengkap lima rasa dengan dua ukuran botol, siap kamu bagikan ke pelanggan.' },
  { t: 'Foto produk', d: 'Aset visual resmi Rengganis untuk status, feed, maupun katalog pribadimu.' },
  { t: 'Konten siap posting', d: 'Materi promosi dibagikan rutin di Grup Mitra, jadi kamu tak perlu mulai dari nol.' },
  { t: 'Pendampingan admin', d: 'Admin membantu konfirmasi ketersediaan, pemrosesan pesanan, dan pengiriman.' },
];

export default function SupportSection() {
  return (
    <section className="py-16 sm:py-24" style={{ background: C.cream }}>
      <div className="max-w-5xl mx-auto px-6">
        <h2 className="font-serif leading-tight mb-3 max-w-[16ch]" style={{ color: C.forest, fontSize: 'clamp(1.9rem,4vw,3rem)' }}>
          Lebih dari Sekadar Produk untuk Dijual.
        </h2>
        <p className="text-[15px] leading-relaxed max-w-xl mb-10" style={{ color: C.muted }}>
          Selain dashboard, kamu juga dibekali bahan praktis untuk berjualan sehari-hari.
        </p>

        <div className="grid sm:grid-cols-2 gap-x-10 gap-y-8">
          {ITEMS.map((it, i) => (
            <div key={it.t} className="flex gap-4">
              <span className="font-serif text-xl shrink-0 pt-0.5" style={{ color: C.gold }}>
                {String(i + 1).padStart(2, '0')}
              </span>
              <div>
                <h3 className="font-semibold text-[15px] mb-1" style={{ color: C.forest }}>{it.t}</h3>
                <p className="text-[14px] leading-relaxed" style={{ color: C.muted }}>{it.d}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
