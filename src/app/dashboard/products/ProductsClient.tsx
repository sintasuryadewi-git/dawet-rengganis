'use client';
import { AdminLayout } from '@/components/AdminLayout';
import { useEffect, useState } from 'react';
import { db, Product } from '@/lib/db';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import Image from 'next/image';

const compressImage = (file: File, maxWidth = 1200, maxHeight = 1200, quality = 0.85): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new window.Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);
        
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.onerror = (err) => reject(err);
    };
    reader.onerror = (err) => reject(err);
  });
};

export default function ProductsClient() {
  const [products, setProducts] = useState<Product[]>([]);
  
  // Form State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [tagline, setTagline] = useState('');
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [isAvailable, setIsAvailable] = useState(true);
  
  // New Promo & Stock States
  const [promoType, setPromoType] = useState<'none' | 'discount' | 'buy_get'>('none');
  const [discountPrice, setDiscountPrice] = useState('');
  const [buyQty, setBuyQty] = useState('');
  const [getFreeQty, setGetFreeQty] = useState('');
  const [stock, setStock] = useState('50');

  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    setProducts(await db.getProducts());
  };

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      if (!name || !price || !description || !imageUrl) {
        setError('Semua kolom data produk wajib diisi.');
        setIsSubmitting(false);
        return;
      }

      const priceNum = parseInt(price);
      if (isNaN(priceNum) || priceNum <= 0) {
        setError('Harga produk harus berupa angka positif.');
        setIsSubmitting(false);
        return;
      }

      let discountPriceNum: number | undefined = undefined;
      if (promoType === 'discount') {
        discountPriceNum = parseInt(discountPrice);
        if (isNaN(discountPriceNum) || discountPriceNum <= 0 || discountPriceNum >= priceNum) {
          setError('Harga diskon harus berupa angka positif yang lebih murah dari harga normal.');
          setIsSubmitting(false);
          return;
        }
      }

      let buyQtyNum: number | undefined = undefined;
      let getFreeQtyNum: number | undefined = undefined;
      if (promoType === 'buy_get') {
        buyQtyNum = parseInt(buyQty);
        getFreeQtyNum = parseInt(getFreeQty);
        if (isNaN(buyQtyNum) || buyQtyNum <= 0 || isNaN(getFreeQtyNum) || getFreeQtyNum <= 0) {
          setError('Jumlah pembelian dan jumlah gratis harus berupa angka positif.');
          setIsSubmitting(false);
          return;
        }
      }

      const stockNum = parseInt(stock);
      if (isNaN(stockNum) || stockNum < 0) {
        setError('Stok harian produk harus berupa angka non-negatif.');
        setIsSubmitting(false);
        return;
      }

      const slug = name.toLowerCase()
        .replace(/[^a-z0-9 ]/g, '')
        .replace(/\s+/g, '-');

      const updatedProduct: Product = {
        id: editingId || 'p-' + Math.random().toString(36).substr(2, 9),
        name,
        tagline: tagline || undefined,
        price: priceNum,
        description,
        imageUrl,
        isAvailable,
        slug,
        promoType,
        discountPrice: discountPriceNum,
        buyQty: buyQtyNum,
        getFreeQty: getFreeQtyNum,
        stock: stockNum
      };

      await db.updateProduct(updatedProduct);
      await loadProducts();
      resetForm();
      showToast(editingId ? 'Produk berhasil diubah!' : 'Produk baru berhasil ditambahkan!');
    } catch (err: any) {
      console.error('[Product Save Error]', err);
      setError(err?.message || 'Terjadi kesalahan sistem saat menyimpan produk. Silakan coba lagi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = (product: Product) => {
    setEditingId(product.id);
    setName(product.name);
    setTagline(product.tagline || '');
    setPrice(product.price.toString());
    setDescription(product.description);
    setImageUrl(product.imageUrl);
    setIsAvailable(product.isAvailable);
    setPromoType(product.promoType || 'none');
    setDiscountPrice(product.discountPrice?.toString() || '');
    setBuyQty(product.buyQty?.toString() || '');
    setGetFreeQty(product.getFreeQty?.toString() || '');
    setStock(product.stock?.toString() || '50');
  };

  const handleDelete = async (id: string) => {
    if (confirm('Apakah Anda yakin ingin menghapus produk ini dari katalog?')) {
      await db.deleteProduct(id);
      await loadProducts();
      showToast('Produk berhasil dihapus dari katalog.');
      if (editingId === id) resetForm();
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setTagline('');
    setPrice('');
    setDescription('');
    setImageUrl('');
    setIsAvailable(true);
    setPromoType('none');
    setDiscountPrice('');
    setBuyQty('');
    setGetFreeQty('');
    setStock('50');
    setError('');
  };

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  return (
    <AdminLayout title="Kelola Katalog Menu">
      {/* Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-primary text-ivory border border-gold px-6 py-3 rounded-2xl shadow-xl text-sm font-medium">
          ✨ {toast}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Products List (Left Side, taking 2 cols) */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-3xl p-6.5 border border-gray-150 shadow-sm">
            <h3 className="text-xl font-serif font-black text-[#04342C] mb-5">Varian Menu Saat Ini</h3>
            
            <div className="divide-y divide-gray-150">
              {products.map((product) => (
                <div key={product.id} className="py-5 first:pt-0 last:pb-0 flex flex-col sm:flex-row items-start sm:items-center gap-5">
                  <div className="relative w-24 h-24 rounded-2xl overflow-hidden bg-gray-100 border shrink-0">
                    <Image src={product.imageUrl} alt={product.name} fill className="object-cover" unoptimized />
                  </div>

                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-bold text-primary text-base sm:text-lg">{product.name}</h4>
                      <span className={`px-2.5 py-0.5 rounded text-xs font-bold uppercase ${
                        product.isAvailable ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}>
                        {product.isAvailable ? 'Tersedia' : 'Habis'}
                      </span>
                      {product.promoType === 'discount' && product.discountPrice && (
                        <span className="bg-red-100 text-red-800 px-2.5 py-0.5 rounded text-xs font-bold uppercase">
                          Diskon Toko
                        </span>
                      )}
                      {product.promoType === 'buy_get' && (
                        <span className="bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded text-xs font-bold uppercase">
                          Beli {product.buyQty} Gratis {product.getFreeQty}
                        </span>
                      )}
                    </div>
                    {product.tagline && (
                      <p className="text-xs text-primaryHover/80 italic mt-1 font-semibold">{product.tagline}</p>
                    )}
                    <p className="text-sm text-gray-600 font-normal mt-1.5 line-clamp-2">{product.description}</p>
                    <div className="flex items-center gap-4 mt-2.5 flex-wrap text-sm">
                      {product.promoType === 'discount' && product.discountPrice ? (
                        <p className="font-bold text-base text-goldHover">
                          Rp {product.discountPrice.toLocaleString('id-ID')}{' '}
                          <span className="text-gray-400 line-through text-xs font-light ml-1.5">
                            Rp {product.price.toLocaleString('id-ID')}
                          </span>
                        </p>
                      ) : (
                        <p className="font-bold text-base text-goldHover">Rp {product.price.toLocaleString('id-ID')}</p>
                      )}
                      <span className="text-gray-400">|</span>
                      <span className="text-gray-600 font-semibold">
                        Stok Harian: <strong className="text-primary font-bold">{product.stock !== undefined ? product.stock : 50} cup</strong>
                      </span>
                    </div>
                  </div>

                  <div className="flex gap-2 w-full sm:w-auto shrink-0 self-end sm:self-center">
                    <button
                      onClick={() => handleEdit(product)}
                      className="flex-1 sm:flex-none px-3.5 py-1.5 bg-gray-50 hover:bg-gold/15 text-primary text-sm rounded-xl font-bold border border-gray-250 transition-all shadow-sm"
                    >
                      ✏️ Edit
                    </button>
                    <button
                      onClick={() => handleDelete(product.id)}
                      className="flex-1 sm:flex-none px-3.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 text-sm rounded-xl font-bold border border-red-150 transition-all shadow-sm"
                    >
                      🗑️ Hapus
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Add/Edit Form (Right Side, taking 1 col) */}
        <div>
          <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm sticky top-24">
            <h3 className="text-lg font-serif font-bold text-primaryHover mb-4">
              {editingId ? 'Edit Varian Menu' : 'Tambah Menu Baru'}
            </h3>

            {error && (
              <div className="bg-red-50 text-red-700 text-xs p-3 rounded-xl mb-4 border border-red-100">
                ⚠️ {error}
              </div>
            )}

             <form onSubmit={handleSave} className="space-y-4">
              <Input
                label="Nama Produk"
                placeholder="Contoh: Dawet Rengganis Alpukat"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
              />

              <Input
                label="Tagline Produk"
                placeholder="Contoh: Aroma pandan suji harum memikat."
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
              />

              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="Harga Satuan (Rp)"
                  placeholder="Contoh: 18000"
                  required
                  type="number"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                />

                <Input
                  label="Stok Harian (Cup)"
                  placeholder="Contoh: 50"
                  required
                  type="number"
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                />
              </div>

              {/* Promo Rules Selection */}
              <div className="flex flex-col mb-4 bg-gray-50 p-4 rounded-2xl border border-gray-150 space-y-3">
                <label className="text-xs font-bold text-primary uppercase tracking-wider">Aturan Promosi Menu</label>
                
                <select
                  value={promoType}
                  onChange={(e) => setPromoType(e.target.value as any)}
                  className="w-full px-3 py-2.5 rounded-lg border bg-white focus:outline-none focus:ring-2 focus:ring-primary border-gray-200 text-xs font-medium"
                >
                  <option value="none">Tidak Ada Promo (Harga Normal)</option>
                  <option value="discount">Diskon Toko (Family Pack Style)</option>
                  <option value="buy_get">Beli X Gratis Y (Buy 2 Get 1 Style)</option>
                </select>

                {promoType === 'discount' && (
                  <div className="animate-in slide-in-from-top-2 duration-200">
                    <Input
                      label="Harga Promo Baru (Rp)"
                      placeholder="Contoh: 15000"
                      required
                      type="number"
                      value={discountPrice}
                      onChange={(e) => setDiscountPrice(e.target.value)}
                    />
                  </div>
                )}

                {promoType === 'buy_get' && (
                  <div className="grid grid-cols-2 gap-2 animate-in slide-in-from-top-2 duration-200">
                    <Input
                      label="Setiap Beli (Qty)"
                      placeholder="Misal: 2"
                      required
                      type="number"
                      value={buyQty}
                      onChange={(e) => setBuyQty(e.target.value)}
                    />
                    <Input
                      label="Gratis (Qty)"
                      placeholder="Misal: 1"
                      required
                      type="number"
                      value={getFreeQty}
                      onChange={(e) => setGetFreeQty(e.target.value)}
                    />
                  </div>
                )}
              </div>

              <div className="flex flex-col mb-4">
                <label className="mb-2 text-sm font-medium text-foreground">Deskripsi Menu</label>
                <textarea
                  className="px-4 py-3 rounded-lg border bg-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent border-gray-200 text-xs resize-none"
                  placeholder="Detail rasa, aroma, topping, dll..."
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-foreground">Foto/Gambar Produk</label>
                <div className="flex gap-3 items-center">
                  <div className="flex-1">
                    <Input
                      placeholder="https://images.unsplash.com/... atau pilih file"
                      required
                      value={imageUrl}
                      onChange={(e) => setImageUrl(e.target.value)}
                    />
                  </div>
                  <div className="relative">
                    <input
                      type="file"
                      id="product-upload"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          try {
                            const compressed = await compressImage(file, 1600, 1600, 0.82);
                            setImageUrl(compressed);
                          } catch (err) {
                            console.error('Gagal mengompresi gambar', err);
                          }
                        }
                      }}
                    />
                    <label
                      htmlFor="product-upload"
                      className="bg-primary text-white hover:bg-primaryHover text-xs font-semibold px-4 py-3.5 rounded-xl cursor-pointer transition-all block text-center shadow-sm shrink-0 whitespace-nowrap"
                    >
                      Pilih File
                    </label>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 py-2">
                <input
                  type="checkbox"
                  id="availability_toggle"
                  checked={isAvailable}
                  onChange={(e) => setIsAvailable(e.target.checked)}
                  className="w-4 h-4 text-primary bg-gray-100 border-gray-300 rounded focus:ring-primary focus:ring-2"
                />
                <label htmlFor="availability_toggle" className="text-xs font-semibold text-gray-700 cursor-pointer">
                  Tersedia untuk Dipesan Pelanggan
                </label>
              </div>

               <div className="flex gap-2 pt-2">
                {editingId && (
                  <Button type="button" variant="outline" className="w-1/3" onClick={resetForm} disabled={isSubmitting}>
                    Batal
                  </Button>
                )}
                <Button type="submit" variant="primary" className={editingId ? 'w-2/3' : 'w-full'} disabled={isSubmitting}>
                  {isSubmitting ? 'Menyimpan...' : (editingId ? 'Simpan' : 'Tambahkan')}
                </Button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
