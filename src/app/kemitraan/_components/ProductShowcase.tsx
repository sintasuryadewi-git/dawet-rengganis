import { C, rp } from './theme';

/**
 * SECTION 3 — Product Showcase.
 * HANYA menampilkan produk nyata dari database yang punya foto asli.
 * Tidak pernah mengarang varian atau memakai foto stok sebagai produk.
 */
export type ShowcaseProduct = {
  id: string;
  name: string;
  tagline: string | null;
  description: string | null;
  price: number;
  imageUrl: string;
};

export default function ProductShowcase({ products }: { products: ShowcaseProduct[] }) {
  if (products.length === 0) return null;

  const [lead, ...rest] = products;

  return (
    <section className="py-16 sm:py-20" style={{ background: C.cream }}>
      <div className="max-w-6xl mx-auto px-6">
        <div className="max-w-2xl mb-10">
          <p className="text-[11px] tracking-[0.3em] uppercase mb-3" style={{ color: C.gold }}>Produk</p>
          <h2 className="font-serif text-[1.8rem] leading-tight sm:text-4xl mb-3" style={{ color: C.forest }}>
            Kenalan dengan Dawet Rengganis. Produk yang Akan Kamu Kenalkan kepada Pelanggan.
          </h2>
          <p className="text-[15px] leading-relaxed" style={{ color: C.brown }}>
            Minuman tradisional dengan sentuhan modern yang cocok dinikmati dalam berbagai suasana.
          </p>
        </div>

        {/* Produk utama — foto besar */}
        <div className="grid lg:grid-cols-2 gap-5 mb-5">
          <div className="relative rounded-[1.75rem] overflow-hidden" style={{ minHeight: 320 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={lead.imageUrl} alt={`Dawet Rengganis varian ${lead.name}`} className="w-full h-full min-h-[320px] object-cover" loading="lazy" />
          </div>
          <div className="rounded-[1.75rem] p-8 flex flex-col justify-center" style={{ background: C.ivory, border: `1px solid ${C.taupe}44` }}>
            <h3 className="font-serif text-3xl mb-2" style={{ color: C.forest }}>{lead.name}</h3>
            {lead.tagline && <p className="text-sm mb-3" style={{ color: C.gold }}>{lead.tagline}</p>}
            {lead.description && (
              <p className="text-sm leading-relaxed mb-5" style={{ color: C.brown }}>{lead.description}</p>
            )}
            <p className="font-serif text-2xl font-bold" style={{ color: C.green }}>{rp(lead.price)}</p>
            <p className="text-[11px] mt-1" style={{ color: C.taupe }}>Harga jual pelanggan</p>
          </div>
        </div>

        {/* Varian lain */}
        {rest.length > 0 && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {rest.map((p) => (
              <article key={p.id} className="rounded-[1.5rem] overflow-hidden" style={{ background: C.ivory, border: `1px solid ${C.taupe}44` }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.imageUrl} alt={`Dawet Rengganis varian ${p.name}`} className="w-full h-44 object-cover" loading="lazy" />
                <div className="p-4">
                  <h3 className="font-bold text-[15px] mb-0.5" style={{ color: C.forest }}>{p.name}</h3>
                  {p.tagline && <p className="text-[12px] mb-2" style={{ color: C.taupe }}>{p.tagline}</p>}
                  <p className="font-semibold text-sm" style={{ color: C.green }}>{rp(p.price)}</p>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
