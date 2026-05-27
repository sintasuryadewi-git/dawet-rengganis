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
  activeQuantity?: number;
  onUpdateQuantity?: (quantity: number) => void;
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
  stock = 99,
  activeQuantity = 0,
  onUpdateQuantity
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
    <div className="bg-white rounded-2xl md:rounded-3xl overflow-hidden shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 border border-gray-100 flex flex-col relative group">
      {/* Promo Badge */}
      {hasDiscount && (
        <span className="absolute top-2 left-2 md:top-4 md:left-4 z-20 bg-red-600 text-white font-bold text-[9px] md:text-xs px-2 py-0.5 md:px-3 md:py-1 rounded-full shadow-md">
          {discountPercent}% OFF
        </span>
      )}
      {isBuyGet && (
        <span className="absolute top-2 left-2 md:top-4 md:left-4 z-20 bg-primary text-gold font-bold text-[9px] md:text-xs px-2 py-0.5 md:px-3 md:py-1 rounded-full shadow-md border border-gold/30">
          Beli {buyQty} Gratis {getFreeQty}
        </span>
      )}

      {/* Stock warning */}
      {stock <= 5 && stock > 0 && (
        <span className="absolute top-2 right-2 md:top-4 md:right-4 z-20 bg-amber-500 text-white font-medium text-[8px] md:text-[10px] px-1.5 py-0.5 rounded-full shadow-sm">
          Sisa {stock}!
        </span>
      )}

      {isOutOfStock && (
        <div className="absolute inset-0 bg-black/50 z-30 flex items-center justify-center backdrop-blur-[2px]">
          <span className="bg-red-600 text-white font-bold text-[10px] sm:text-xs md:text-sm px-2.5 py-1.5 md:px-4 md:py-2 rounded-xl shadow-lg transform rotate-[-5deg]">
            STOK HABIS
          </span>
        </div>
      )}

      {/* Product Image */}
      <Link href={isOutOfStock ? '#' : `/produk/${slug}`} className={`relative w-full aspect-[4/5] bg-gray-50 overflow-hidden block ${isOutOfStock ? 'pointer-events-none' : ''}`}>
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
      </Link>

      {/* Product Info */}
      <div className="p-3 md:p-5 flex flex-col flex-grow bg-white">
        <Link href={isOutOfStock ? '#' : `/produk/${slug}`} className={isOutOfStock ? 'pointer-events-none' : ''}>
          <h3 className="font-serif text-sm md:text-lg font-bold mb-0.5 md:mb-1 text-primaryHover group-hover:text-primary transition-colors line-clamp-1">{displayName}</h3>
        </Link>
        {tagline && (
          <p className="text-[10px] md:text-xs text-gray-500 mb-2 md:mb-3 line-clamp-1 md:line-clamp-2 font-light">
            {tagline}
          </p>
        )}
        
        {/* Pricing Area */}
        <div className="mb-3 md:mb-4 flex flex-wrap items-center gap-1 md:gap-2">
          {hasDiscount ? (
            <>
              <span className="text-primary font-extrabold text-sm md:text-lg">
                Rp {discountPrice!.toLocaleString('id-ID')}
              </span>
              <span className="text-gray-400 line-through text-[10px] md:text-xs font-light">
                Rp {price.toLocaleString('id-ID')}
              </span>
            </>
          ) : (
            <span className="text-primary font-bold text-sm md:text-lg">
              Rp {price.toLocaleString('id-ID')}
            </span>
          )}
        </div>

        {/* CTA Button / Gojek-style counter */}
        <div className="mt-auto">
          {isOutOfStock ? (
            <Button fullWidth variant="secondary" disabled size="sm">
              Stok Habis
            </Button>
          ) : activeQuantity > 0 && onUpdateQuantity ? (
            /* Gojek-style green border quantity counter */
            <div className="flex items-center justify-between border-2 border-primary rounded-xl overflow-hidden h-9 md:h-10 px-2 bg-white">
              <button
                type="button"
                onClick={() => onUpdateQuantity(activeQuantity - 1)}
                className="w-7 h-7 flex items-center justify-center font-extrabold text-lg text-primary hover:bg-primary/5 active:bg-primary/10 rounded-full transition-all"
              >
                −
              </button>
              <span className="font-bold text-primary text-sm md:text-base">{activeQuantity}</span>
              <button
                type="button"
                onClick={() => onUpdateQuantity(activeQuantity + 1)}
                className="w-7 h-7 flex items-center justify-center font-extrabold text-lg text-primary hover:bg-primary/5 active:bg-primary/10 rounded-full transition-all"
              >
                +
              </button>
            </div>
          ) : (
            /* Gojek style Green/White border button */
            <button
              type="button"
              onClick={() => onUpdateQuantity && onUpdateQuantity(1)}
              className="w-full h-9 md:h-10 font-bold text-xs md:text-sm border-2 border-primary text-primary bg-white hover:bg-primary hover:text-white rounded-xl transition-all duration-200 uppercase tracking-wider"
            >
              Tambah
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
