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
}

export const ProductCard: React.FC<ProductCardProps> = ({ id, name, price, imageUrl, slug }) => {
  return (
    <div className="bg-ivory rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow border border-gray-100 flex flex-col">
      <div className="relative w-full h-48 bg-gray-100">
        {imageUrl ? (
          <Image src={imageUrl} alt={name} fill className="object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gray-200 text-gray-400">
            No Image
          </div>
        )}
      </div>
      <div className="p-5 flex flex-col flex-grow">
        <h3 className="font-serif text-xl font-semibold mb-2">{name}</h3>
        <p className="text-primary font-medium mb-4">Rp {price.toLocaleString('id-ID')}</p>
        <div className="mt-auto">
          <Link href={`/produk/${slug}`}>
            <Button fullWidth variant="outline">Pesan Sekarang</Button>
          </Link>
        </div>
      </div>
    </div>
  );
};
