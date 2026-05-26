import React from 'react';
import Image from 'next/image';
import { Button } from './Button';
import Link from 'next/link';

interface ProductCardProps {
  id: string;
  name: string;
  price: number;
  imageUrl: string;
  slug: string;
  tagline?: string;
  discountPrice?: number;
  promoType?: 'none' | 'discount' | 'buy_get';
  buyQty?: number;
  getFreeQty?: number;
  stock?: number;
}

export const ProductCard: React.FC<ProductCardProps> = ({ 
  id, 
  name, 
  price, 
  imageUrl, 
  slug, 
  tagline,
  discountPrice,
  promoType,
  buyQty,
  getFreeQty,
  stock = 99
}) => {
  const displayName = name.startsWith('Dawet Rengganis ') 
    ? name.replace('Dawet Rengganis ', '') 
    : name;

  const isOutOfStock = stock <= 0;
  const hasDiscount = promoType === 'discount' && discountPrice && discountPrice < price;
  const isBuyGet = promoType === 'buy_get' && buyQty && getFreeQty;

  // Calculate discount percentage
  const discountPercent = hasDiscount ? Math.round(((price - discountPrice!) / price) * 100) : 0;

  return (
    <div className="bg-white rounded-3xl overflow-hidden shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 border border-gray-100 flex flex-col relative group">
      {/* Promo Badge */}
      {hasDiscount && (
        <span className="absolute top-4 left-4 z-20 bg-red-600 text-white font-bold text-xs px-3 py-1 rounded-full shadow-md">
          Diskon {discountPercent}%
        </span>
      )}
      {isBuyGet && (
        <span className="absolute top-4 left-4 z-20 bg-primary text-gold font-bold text-xs px-3 py-1 rounded-full shadow-md border border-gold/30">
          Beli {buyQty} Gratis {getFreeQty}
        </span>
      )}

      {/* Stock warning */}
      {stock <= 5 && stock > 0 && (
        <span className="absolute top-4 right-4 z-20 bg-amber-500 text-white font-medium text-[10px] px-2 py-0.5 rounded-full shadow-sm">
          Sisa {stock} Cup!
        </span>
      )}

      {isOutOfStock && (
        <div className="absolute inset-0 bg-black/50 z-30 flex items-center justify-center backdrop-blur-[2px]">
          <span className="bg-red-600 text-white font-bold text-sm px-4 py-2 rounded-xl shadow-lg transform rotate-[-5deg]">
            STOK HABIS HARI INI
          </span>
        </div>
      )}

      {/* Product Image */}
      <div className="relative w-full aspect-[4/5] bg-gray-50 overflow-hidden">
        {imageUrl ? (
          <Image 
            src={imageUrl} 
            alt={name} 
            fill 
            className="object-cover group-hover:scale-105 transition-transform duration-500" 
            unoptimized 
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gray-200 text-gray-400">
            No Image
          </div>
        )}
      </div>

      {/* Product Info */}
      <div className="p-5 flex flex-col flex-grow bg-white">
        <h3 className="font-serif text-lg font-bold mb-1 text-primaryHover group-hover:text-primary transition-colors line-clamp-1">{displayName}</h3>
        {tagline && (
          <p className="text-xs text-gray-500 mb-3 line-clamp-2 font-light">
            {tagline}
          </p>
        )}
        
        {/* Pricing Area */}
        <div className="mb-4 flex items-center gap-2">
          {hasDiscount ? (
            <>
              <span className="text-primary font-extrabold text-lg">
                Rp {discountPrice!.toLocaleString('id-ID')}
              </span>
              <span className="text-gray-400 line-through text-xs font-light">
                Rp {price.toLocaleString('id-ID')}
              </span>
            </>
          ) : (
            <span className="text-primary font-bold text-lg">
              Rp {price.toLocaleString('id-ID')}
            </span>
          )}
        </div>

        {/* CTA Button */}
        <div className="mt-auto">
          <Link href={isOutOfStock ? '#' : `/produk/${slug}`} className={isOutOfStock ? 'pointer-events-none' : ''}>
            <Button 
              fullWidth 
              variant={isOutOfStock ? 'secondary' : 'primary'} 
              disabled={isOutOfStock}
            >
              {isOutOfStock ? 'Stok Habis' : 'Pesan Sekarang'}
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
};
