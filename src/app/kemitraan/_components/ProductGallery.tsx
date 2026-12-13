'use client';

import { useState } from 'react';
import { C, rp } from './theme';
import { track } from './track';

export type GalleryProduct = {
  id: string;
  name: string;
  tagline: string | null;
  description: string | null;
  price: number;
  imageUrl: string;
};

/**
 * SECTION 02 — Product showcase interaktif.
 * Desktop: foto besar + pemilih varian. Mobile: galeri geser (snap scroll).
 * Hanya menampilkan produk nyata yang punya foto.
 */
export default function ProductGallery({ products }: { products: GalleryProduct[] }) {
  const [active, setActive] = useState(0);
  if (products.length === 0) return null;
  const p = products[Math.min(active, products.length - 1)];

  return (
    <section className="py-16 sm:py-24" style={{ background: C.ivory }}>
      <div className="max-w-6xl mx-auto px-6">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <h2 className="font-serif leading-tight max-w-[14ch]" style={{ color: C.forest, fontSize: 'clamp(1.9rem,4vw,3rem)' }}>
            Produk yang Menarik untuk Dikenalkan.
          </h2>
          <p className="text-sm max-w-xs" style={{ color: C.taupe }}>
            {products.length} varian aktif, siap kamu tawarkan hari ini.
          </p>
        </div>

        {/* Desktop: panel besar + selector */}
        <div className="hidden md:grid md:grid-cols-[1.15fr_0.85fr] gap-6 items-stretch">
          <div className="relative overflow-hidden rounded-[2rem]" style={{ background: C.cream }}>
            {products.map((item, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={item.id}
                src={item.imageUrl}
                alt={`Dawet Rengganis varian ${item.name}`}
                className="absolute inset-0 w-full h-full object-cover transition-opacity duration-500"
                style={{ opacity: i === active ? 1 : 0 }}
                loading={i === 0 ? 'eager' : 'lazy'}
                aria-hidden={i !== active}
              />
            ))}
            <div className="relative aspect-[4/5] max-h-[560px]" />
          </div>

          <div className="flex flex-col justify-between">
            <div>
              <p className="text-[11px] tracking-[0.3em] uppercase mb-3" style={{ color: C.gold }}>Varian</p>
              <div className="space-y-2 mb-7">
                {products.map((item, i) => (
                  <button
                    key={item.id}
                    onClick={() => { setActive(i); track('partnership_product_variant', { variant: item.name }); }}
                    aria-pressed={i === active}
                    className="w-full text-left rounded-2xl px-5 py-4 transition-all duration-200"
                    style={i === active
                      ? { background: C.forest, color: C.ivory }
                      : { background: C.cream, color: C.brown, border: `1px solid ${C.taupe}44` }}
                  >
                    <span className="block text-[15px] font-semibold">{item.name}</span>
                    <span className="block text-xs mt-0.5" style={{ color: i === active ? '#F7F3E999' : C.taupe }}>
                      {rp(item.price)}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl p-6" style={{ background: C.cream, border: `1px solid ${C.taupe}44` }}>
              <h3 className="font-serif text-2xl mb-1" style={{ color: C.forest }}>{p.name}</h3>
              {p.tagline && <p className="text-xs mb-2" style={{ color: C.gold }}>{p.tagline}</p>}
              {p.description && (
                <p className="text-sm leading-relaxed line-clamp-3" style={{ color: C.brown }}>{p.description}</p>
              )}
            </div>
          </div>
        </div>

        {/* Mobile: galeri geser */}
        <div className="md:hidden -mx-6 px-6">
          <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory pb-3" style={{ scrollbarWidth: 'none' }}>
            {products.map((item) => (
              <article key={item.id} className="snap-center shrink-0 w-[78vw] max-w-[320px]">
                <div className="rounded-[1.5rem] overflow-hidden mb-3" style={{ background: C.cream }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item.imageUrl} alt={`Dawet Rengganis varian ${item.name}`}
                    className="w-full aspect-[4/5] object-cover" loading="lazy" />
                </div>
                <h3 className="font-semibold text-[15px]" style={{ color: C.forest }}>{item.name}</h3>
                <p className="text-sm" style={{ color: C.green }}>{rp(item.price)}</p>
              </article>
            ))}
          </div>
          <p className="text-[11px] mt-1" style={{ color: C.taupe }}>Geser untuk melihat varian lain →</p>
        </div>
      </div>
    </section>
  );
}
