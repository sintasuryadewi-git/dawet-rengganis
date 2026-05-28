import React from 'react';
import Image from 'next/image';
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
    <div className="bg-white rounded-2xl p-3 sm:p-4 border border-gray-100 shadow-sm hover:shadow-md transition-all duration-300 flex gap-4 relative overflow-hidden group">
      {/* Promo Badge */}
      {hasDiscount && (
        <span className="absolute top-2 left-2 z-20 bg-red-600 text-white font-bold text-[8px] sm:text-[9px] px-2 py-0.5 rounded-full shadow-sm">
          {discountPercent}% OFF
        </span>
      )}
      {isBuyGet && (
        <span className="absolute top-2 left-2 z-20 bg-primary text-gold font-bold text-[8px] sm:text-[9px] px-2 py-0.5 rounded-full shadow-sm border border-gold/30">
          Beli {buyQty} Gratis {getFreeQty}
        </span>
      )}

      {/* Product Image on Left (Fixed square ratio) */}
      <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-xl sm:rounded-2xl overflow-hidden bg-gray-50 shrink-0">
        {isOutOfStock && (
          <div className="absolute inset-0 bg-black/40 z-10 flex items-center justify-center backdrop-blur-[1px]">
            <span className="bg-red-600 text-white font-bold text-[8px] sm:text-[9px] px-1.5 py-0.5 rounded shadow">
              HABIS
            </span>
          </div>
        )}
        <Link href={isOutOfStock ? '#' : `/produk/${slug}`} className={isOutOfStock ? 'pointer-events-none' : ''}>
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
      </div>

      {/* Product Info & Actions on Right */}
      <div className="flex flex-col justify-between flex-grow min-w-0">
        <div>
          <div className="flex justify-between items-start gap-2">
            <Link href={isOutOfStock ? '#' : `/produk/${slug}`} className={`min-w-0 ${isOutOfStock ? 'pointer-events-none' : ''}`}>
              <h3 className="font-serif text-sm sm:text-base font-bold text-primaryHover group-hover:text-primary transition-colors truncate">
                {displayName}
              </h3>
            </Link>
            {stock <= 5 && stock > 0 && (
              <span className="bg-amber-500 text-white font-medium text-[8px] sm:text-[9px] px-1.5 py-0.5 rounded-full shrink-0">
                Sisa {stock}!
              </span>
            )}
          </div>
          {tagline && (
            <p className="text-[10px] sm:text-xs text-gray-500 mt-0.5 sm:mt-1 line-clamp-2 font-light leading-relaxed">
              {tagline}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 mt-3">
          {/* Price */}
          <div className="flex flex-col">
            {hasDiscount ? (
              <>
                <span className="text-gray-400 line-through text-[9px] sm:text-[10px] font-light leading-none mb-1">
                  Rp {price.toLocaleString('id-ID')}
                </span>
                <span className="text-primary font-extrabold text-sm sm:text-base leading-none">
                  Rp {discountPrice!.toLocaleString('id-ID')}
                </span>
              </>
            ) : (
              <span className="text-primary font-bold text-sm sm:text-base leading-none">
                Rp {price.toLocaleString('id-ID')}
              </span>
            )}
          </div>

          {/* Action Button */}
          <div className="w-20 sm:w-24 shrink-0">
            {isOutOfStock ? (
              <button disabled className="w-full h-8 sm:h-9 text-[10px] sm:text-xs font-bold bg-gray-100 text-gray-400 rounded-xl cursor-not-allowed">
                Habis
              </button>
            ) : activeQuantity > 0 && onUpdateQuantity ? (
              <div className="flex items-center justify-between border border-primary rounded-xl h-8 sm:h-9 px-1.5 bg-white">
                <button
                  type="button"
                  onClick={() => onUpdateQuantity(activeQuantity - 1)}
                  className="w-5 h-5 flex items-center justify-center font-bold text-sm text-primary hover:bg-primary/5 active:bg-primary/10 rounded-full"
                >
                  −
                </button>
                <span className="font-bold text-primary text-[11px] sm:text-xs">{activeQuantity}</span>
                <button
                  type="button"
                  onClick={() => onUpdateQuantity(activeQuantity + 1)}
                  className="w-5 h-5 flex items-center justify-center font-bold text-sm text-primary hover:bg-primary/5 active:bg-primary/10 rounded-full"
                >
                  +
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onUpdateQuantity && onUpdateQuantity(1)}
                className="w-full h-8 sm:h-9 font-bold text-[10px] sm:text-xs border border-primary text-primary hover:bg-primary hover:text-white rounded-xl transition-all duration-200 bg-white shadow-sm"
              >
                + Tambah
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
