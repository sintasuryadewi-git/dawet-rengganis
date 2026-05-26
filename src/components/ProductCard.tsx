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
}

export const ProductCard: React.FC<ProductCardProps> = ({ id, name, price, imageUrl, slug, tagline }) => {
  const displayName = name.startsWith('Dawet Rengganis ') 
    ? name.replace('Dawet Rengganis ', '') 
    : name;

  return (
    <div className="bg-ivory rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow border border-gray-100 flex flex-col">
      <div className="relative w-full aspect-[2/3] bg-gray-100">
        {imageUrl ? (
          <Image src={imageUrl} alt={name} fill className="object-cover" unoptimized />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gray-200 text-gray-400">
            No Image
          </div>
        )}
      </div>
      <div className="p-5 flex flex-col flex-grow">
        <h3 className="font-serif text-xl font-semibold mb-1 text-primaryHover">{displayName}</h3>
        {tagline && (
          <p className="text-xs text-gray-500 italic mb-3 line-clamp-1 font-light">
            {tagline}
          </p>
        )}
        <p className="text-primary font-bold mb-4">Rp {price.toLocaleString('id-ID')}</p>
        <div className="mt-auto">
          <Link href={`/produk/${slug}`}>
            <Button fullWidth variant="primary">Pesan Sekarang</Button>
          </Link>
        </div>
      </div>
    </div>
  );
};
