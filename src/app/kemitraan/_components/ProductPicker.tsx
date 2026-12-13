'use client';

import { useMemo, useState } from 'react';
import { C, rp } from './theme';
import { track } from './track';

export type GalleryProduct = {
  id: string; name: string; tagline: string | null;
  description: string | null; price: number; imageUrl: string;
};

/** Pisahkan "Nama (Ukuran)" jadi rasa + ukuran, supaya 8 varian jadi 4 rasa x 2 ukuran. */
function pecah(name: string) {
  const m = name.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
  const rasa = (m ? m[1] : name).replace(/^Dawet Rengganis\s*/i, '').trim() || name;
  return { rasa, ukuran: m ? m[2].trim() : 'Reguler' };
}

/**
 * SECTION 02 — Pemilih produk.
 * Sebelumnya 8 tombol berderet seperti dropdown. Kini: pilih RASA lalu UKURAN.
 * Foto dibatasi lebar wajar agar tetap tajam (asli 480x600).
 */
export default function ProductPicker({ products }: { products: GalleryProduct[] }) {
  const items = useMemo(() => products.map((p) => ({ ...p, ...pecah(p.name) })), [products]);
  const rasaList = useMemo(() => Array.from(new Set(items.map((i) => i.rasa))), [items]);
  const [rasa, setRasa] = useState(rasaList[0] ?? '');
  const ukuranList = useMemo(
    () => items.filter((i) => i.rasa === rasa).map((i) => i.ukuran),
    [items, rasa]
  );
  const [ukuran, setUkuran] = useState(ukuranList[0] ?? '');

  const aktif = items.find((i) => i.rasa === rasa && i.ukuran === ukuran)
    ?? items.find((i) => i.rasa === rasa) ?? items[0];
  if (!aktif) return null;

  const chip = 'px-4 py-2.5 rounded-full text-[13px] font-semibold transition-colors border';

  return (
    <section className="py-16 sm:py-24" style={{ background: C.cream }}>
      <div className="max-w-6xl mx-auto px-6">
        <div className="max-w-xl mb-10">
          <p className="text-[11px] tracking-[0.3em] uppercase mb-3" style={{ color: C.green }}>Produk</p>
          <h2 className="font-serif leading-tight" style={{ color: C.forest, fontSize: 'clamp(1.9rem,4vw,3rem)' }}>
            Produk yang Menarik untuk Dikenalkan.
          </h2>
        </div>

        <div className="grid lg:grid-cols-[auto_1fr] gap-10 lg:gap-14 items-start lg:items-center">
          <figure className="w-full max-w-[420px] mx-auto lg:mx-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img key={aktif.id} src={aktif.imageUrl} alt={`Dawet Rengganis rasa ${aktif.rasa} ukuran ${aktif.ukuran}`}
              width={480} height={600} loading="lazy"
              className="w-full aspect-[4/5] object-cover rounded-[1.75rem]" />
          </figure>

          <div className="lg:pt-2">
            <p className="text-[11px] tracking-[0.25em] uppercase mb-3" style={{ color: C.muted }}>Pilih rasa</p>
            <div className="flex flex-wrap gap-2.5 mb-7">
              {rasaList.map((r) => (
                <button key={r} onClick={() => { setRasa(r); track('partnership_product_variant', { rasa: r }); }}
                  aria-pressed={r === rasa} className={chip}
                  style={r === rasa
                    ? { background: C.forest, color: C.ivory, borderColor: C.forest }
                    : { background: C.ivory, color: C.brown, borderColor: `${C.taupe}66` }}>
                  {r}
                </button>
              ))}
            </div>

            <p className="text-[11px] tracking-[0.25em] uppercase mb-3" style={{ color: C.muted }}>Ukuran</p>
            <div className="flex flex-wrap gap-2.5 mb-8">
              {ukuranList.map((u) => (
                <button key={u} onClick={() => setUkuran(u)} aria-pressed={u === ukuran} className={chip}
                  style={u === ukuran
                    ? { background: C.gold, color: '#3A2D12', borderColor: C.gold }
                    : { background: C.ivory, color: C.brown, borderColor: `${C.taupe}66` }}>
                  {u}
                </button>
              ))}
            </div>

            <div className="pt-7" style={{ borderTop: `1px solid ${C.taupe}55` }}>
              <h3 className="font-serif text-3xl mb-1" style={{ color: C.forest }}>{aktif.rasa}</h3>
              <p className="text-sm mb-4" style={{ color: C.muted }}>{aktif.ukuran}</p>
              {aktif.description && (
                <p className="text-[15px] leading-relaxed max-w-md mb-5" style={{ color: C.brown }}>{aktif.description}</p>
              )}
              <p className="font-serif text-3xl font-bold" style={{ color: C.green }}>{rp(aktif.price)}</p>
              <p className="text-[12px] mt-1" style={{ color: C.muted }}>Harga jual ke pelanggan</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
