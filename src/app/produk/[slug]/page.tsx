'use client';
import { Button } from '@/components/Button';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { db, Product } from '@/lib/db';

export default function ProductDetail({ params }: { params: { slug: string } }) {
  const [product, setProduct] = useState<Product | null>(null);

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
        quantity: 1
      }));
    }
  };

  return (
    <main className="min-h-screen bg-ivory pb-20">
      <div className="max-w-2xl mx-auto bg-white min-h-screen shadow-sm">
        <div className="relative w-full h-72 bg-gray-100">
           <Image src={product.imageUrl} alt={product.name} fill className="object-cover" />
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
          
          <div className="mb-8">
            <h3 className="text-lg font-medium text-foreground mb-2">Deskripsi</h3>
            <p className="text-gray-600 leading-relaxed font-light">
              {product.description}
            </p>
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

