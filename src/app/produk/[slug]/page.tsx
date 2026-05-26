'use client';
import { Button } from '@/components/Button';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { db, Product } from '@/lib/db';

export default function ProductDetail({ params }: { params: { slug: string } }) {
  const [product, setProduct] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    const load = async () => {
      const found = await db.getProductBySlug(params.slug);
      if (found) {
        setProduct(found);
      }
    };
    load();
  }, [params.slug]);

  if (!product) {
    return (
      <main className="min-h-screen bg-ivory flex items-center justify-center">
        <p className="text-gray-500 font-light">Memuat produk...</p>
      </main>
    );
  }

  const hasDiscount = product.promoType === 'discount' && product.discountPrice && product.discountPrice < product.price;
  const isBuyGet = product.promoType === 'buy_get' && product.buyQty && product.getFreeQty;
  const effectivePrice = hasDiscount ? product.discountPrice! : product.price;

  const maxStock = product.stock !== undefined ? product.stock : 99;
  const isOutOfStock = maxStock <= 0;

  // Calculate free cups
  const freeQty = isBuyGet ? Math.floor(quantity / product.buyQty!) * product.getFreeQty! : 0;
  const totalReceived = quantity + freeQty;

  const handleOrder = () => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('rengganis_active_cart', JSON.stringify({
        product: product,
        quantity: quantity,
        freeQuantity: freeQty,
        pricePayable: effectivePrice
      }));
    }
  };

  return (
    <main className="min-h-screen bg-ivory pb-20">
      <div className="max-w-2xl mx-auto bg-white min-h-screen shadow-sm relative">
        <div className="relative w-full aspect-[3/4] bg-gray-100">
           <Image src={product.imageUrl} alt={product.name} fill className="object-cover" unoptimized />
           <div className="absolute top-4 left-4">
             <Link href="/">
               <div className="bg-white/80 backdrop-blur px-4 py-2 rounded-full text-sm font-medium text-primaryHover shadow-sm hover:bg-white transition-colors">
                 &larr; Kembali
               </div>
             </Link>
           </div>
           
           {/* Badges on detail photo */}
           {hasDiscount && (
             <span className="absolute top-4 right-4 bg-red-600 text-white font-bold text-xs px-3 py-1.5 rounded-full shadow-md">
               DISKON SPECIAL
             </span>
           )}
           {isBuyGet && (
             <span className="absolute top-4 right-4 bg-primary border border-gold/40 text-gold font-bold text-xs px-3 py-1.5 rounded-full shadow-md">
               PROMO BELI {product.buyQty} GRATIS {product.getFreeQty}
             </span>
           )}
        </div>
        <div className="p-8">
          <h1 className="text-3xl font-serif font-bold text-primaryHover mb-2">{product.name}</h1>
          
          <div className="flex items-center gap-3 mb-6">
            {hasDiscount ? (
              <>
                <span className="text-3xl text-primary font-black">
                  Rp {product.discountPrice!.toLocaleString('id-ID')}
                </span>
                <span className="text-lg text-gray-400 line-through font-light mt-1">
                  Rp {product.price.toLocaleString('id-ID')}
                </span>
              </>
            ) : (
              <p className="text-3xl text-primary font-black">
                Rp {product.price.toLocaleString('id-ID')}
              </p>
            )}
          </div>
          
          <div className="mb-6">
            <h3 className="text-lg font-medium text-foreground mb-2">Deskripsi</h3>
            <p className="text-gray-600 leading-relaxed font-light text-sm">
              {product.description}
            </p>
          </div>

          {/* Social Proof Badge */}
          <div className="mb-6 flex flex-col sm:flex-row gap-3">
            <span className="bg-[#EAF4EE] text-primary border border-primary/20 px-3.5 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm">
              ⭐ Terlaris — Sudah dipesan 500+ cup bulan ini
            </span>
            {maxStock <= 5 && maxStock > 0 && (
              <span className="bg-amber-50 text-amber-800 border border-amber-200 px-3.5 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm">
                ⚠️ Sisa Stok Harian Terbatas: {maxStock} cup!
              </span>
            )}
          </div>

          {isOutOfStock ? (
            <div className="mb-8 p-6 bg-red-50 border border-red-200 rounded-3xl text-center">
              <p className="text-red-700 font-bold text-sm">Maaf, persediaan harian untuk menu ini telah habis terjual hari ini.</p>
              <p className="text-xs text-gray-500 mt-1 font-light">Kami menyeduh segar setiap hari, silakan kunjungi kembali esok hari!</p>
            </div>
          ) : (
            <>
              {/* Qty Selector Selector & Real-time Total */}
              <div className="mb-8 p-5 bg-gray-50 border border-gray-100 rounded-3xl flex flex-col sm:flex-row justify-between items-center gap-4">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold text-gray-700">Jumlah Beli:</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={quantity <= 1}
                      onClick={() => setQuantity(q => q - 1)}
                      className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-lg border transition-all ${
                        quantity <= 1 
                          ? 'bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed' 
                          : 'bg-white border-primary text-primary hover:bg-primary hover:text-white'
                      }`}
                    >
                      −
                    </button>
                    <span className="w-8 text-center font-black text-primary text-lg">{quantity}</span>
                    <button
                      type="button"
                      disabled={quantity >= maxStock}
                      onClick={() => setQuantity(q => q + 1)}
                      className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-lg border transition-all ${
                        quantity >= maxStock 
                          ? 'bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed' 
                          : 'bg-white border-primary text-primary hover:bg-primary hover:text-white'
                      }`}
                    >
                      +
                    </button>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-xs text-gray-400 block font-light">Subtotal Bayar ({quantity} cup):</span>
                  <span className="text-2xl font-black text-primary">
                    Rp {(effectivePrice * quantity).toLocaleString('id-ID')}
                  </span>
                </div>
              </div>

              {/* Buy X Get Y Instant Notice Box */}
              {isBuyGet && freeQty > 0 && (
                <div className="mb-8 p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-3 animate-pulse">
                  <span className="text-2xl">🎁</span>
                  <div>
                    <h5 className="text-emerald-900 font-bold text-xs uppercase tracking-wider">Promo Keraton Aktif!</h5>
                    <p className="text-emerald-700 text-xs mt-0.5">
                      Kamu otomatis dapat tambahan <strong className="font-extrabold">{freeQty} cup GRATIS</strong>! Total yang akan diterima adalah <strong className="font-extrabold">{totalReceived} cup</strong>.
                    </p>
                  </div>
                </div>
              )}

              {/* Buy X Get Y Upsell Tip */}
              {isBuyGet && freeQty === 0 && quantity < product.buyQty! && (
                <div className="mb-8 p-3 bg-amber-50 border border-amber-200 rounded-2xl flex items-center gap-2 text-xs text-amber-800">
                  <span>💡</span>
                  <span>Tambah {product.buyQty! - quantity} cup lagi untuk mendapatkan **{product.getFreeQty!} cup GRATIS**!</span>
                </div>
              )}

              {/* CTA Button */}
              <div className="fixed bottom-0 left-0 right-0 p-4 bg-white border-t border-gray-100 md:relative md:bg-transparent md:border-0 md:p-0 z-40">
                <div className="max-w-2xl mx-auto flex gap-4">
                  <div className="flex-1">
                    <Link href={isOutOfStock ? '#' : '/order'} onClick={isOutOfStock ? undefined : handleOrder} className={isOutOfStock ? 'pointer-events-none' : ''}>
                      <Button fullWidth variant={isOutOfStock ? 'secondary' : 'primary'} disabled={isOutOfStock}>
                        {isOutOfStock ? 'Stok Habis' : 'Pesan Sekarang'}
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
