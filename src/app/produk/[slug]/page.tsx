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

  const handleOrder = () => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('rengganis_active_cart', JSON.stringify({
        product: product,
        quantity: quantity
      }));
    }
  };

  return (
    <main className="min-h-screen bg-ivory pb-20">
      <div className="max-w-2xl mx-auto bg-white min-h-screen shadow-sm">
        <div className="relative w-full aspect-[3/4] bg-gray-100">
           <Image src={product.imageUrl} alt={product.name} fill className="object-cover" unoptimized />
           <div className="absolute top-4 left-4">
             <Link href="/">
               <div className="bg-white/80 backdrop-blur px-4 py-2 rounded-full text-sm font-medium text-primaryHover shadow-sm hover:bg-white transition-colors">
                 &larr; Kembali
               </div>
             </Link>
           </div>
        </div>
        <div className="p-8">
          <h1 className="text-3xl font-serif font-bold text-primaryHover mb-2">{product.name}</h1>
          <p className="text-2xl text-goldHover font-medium mb-6">Rp {product.price.toLocaleString('id-ID')}</p>
          
          <div className="mb-6">
            <h3 className="text-lg font-medium text-foreground mb-2">Deskripsi</h3>
            <p className="text-gray-600 leading-relaxed font-light text-sm">
              {product.description}
            </p>
          </div>

          {/* Social Proof Badge */}
          <div className="mb-6">
            <span className="bg-[#EAF4EE] text-primary border border-primary/20 px-3.5 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm">
              ⭐ Terlaris — Sudah dipesan 500+ cup bulan ini
            </span>
          </div>

          {/* Qty Selector Selector & Real-time Total */}
          <div className="mb-8 p-4 bg-gray-50 border border-gray-100 rounded-2xl flex flex-col sm:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-3">
              <span className="text-sm font-semibold text-gray-700">Pilih Jumlah:</span>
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
                <span className="w-8 text-center font-bold text-primary">{quantity}</span>
                <button
                  type="button"
                  disabled={quantity >= 20}
                  onClick={() => setQuantity(q => q + 1)}
                  className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-lg bg-white border-primary text-primary hover:bg-primary hover:text-white border transition-all"
                >
                  +
                </button>
              </div>
            </div>
            <div className="text-right">
              <span className="text-xs text-gray-400 block font-light">Subtotal Bayar:</span>
              <span className="text-xl font-bold text-primaryHover">
                Rp {(product.price * quantity).toLocaleString('id-ID')}
              </span>
            </div>
          </div>

          <div className="fixed bottom-0 left-0 right-0 p-4 bg-white border-t border-gray-100 md:relative md:bg-transparent md:border-0 md:p-0">
            <div className="max-w-2xl mx-auto flex gap-4">
              <div className="flex-1">
                <Link href="/order" onClick={handleOrder}>
                  <Button fullWidth variant="primary">Pesan Sekarang</Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

