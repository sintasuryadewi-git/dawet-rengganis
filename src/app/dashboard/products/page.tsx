'use client';
import { AdminLayout } from '@/components/AdminLayout';
import { useEffect, useState } from 'react';
import { db, Product } from '@/lib/db';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import Image from 'next/image';

const compressImage = (file: File, maxWidth = 800, maxHeight = 800, quality = 0.7): Promise<string> => {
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

export default function ManageProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  
  // Form State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [isAvailable, setIsAvailable] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    setProducts(await db.getProducts());
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name || !price || !description || !imageUrl) {
      setError('Semua kolom data produk wajib diisi.');
      return;
    }

    const priceNum = parseInt(price);
    if (isNaN(priceNum) || priceNum <= 0) {
      setError('Harga produk harus berupa angka positif.');
      return;
    }

    const slug = name.toLowerCase()
      .replace(/[^a-z0-9 ]/g, '')
      .replace(/\s+/g, '-');

    const updatedProduct: Product = {
      id: editingId || 'p-' + Math.random().toString(36).substr(2, 9),
      name,
      price: priceNum,
      description,
      imageUrl,
      isAvailable,
      slug
    };

    await db.updateProduct(updatedProduct);
    await loadProducts();
    resetForm();
    showToast(editingId ? 'Produk berhasil diubah!' : 'Produk baru berhasil ditambahkan!');
  };

  const handleEdit = (product: Product) => {
    setEditingId(product.id);
    setName(product.name);
    setPrice(product.price.toString());
    setDescription(product.description);
    setImageUrl(product.imageUrl);
    setIsAvailable(product.isAvailable);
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
    setPrice('');
    setDescription('');
    setImageUrl('');
    setIsAvailable(true);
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
          <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm">
            <h3 className="text-lg font-serif font-bold text-primaryHover mb-4">Varian Menu Saat Ini</h3>
            
            <div className="divide-y divide-gray-100">
              {products.map((product) => (
                <div key={product.id} className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row items-start sm:items-center gap-4">
                  <div className="relative w-20 h-20 rounded-2xl overflow-hidden bg-gray-100 border shrink-0">
                    <Image src={product.imageUrl} alt={product.name} fill className="object-cover" />
                  </div>

                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h4 className="font-semibold text-primary">{product.name}</h4>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        product.isAvailable ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}>
                        {product.isAvailable ? 'Tersedia' : 'Habis'}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 font-light mt-1 line-clamp-2">{product.description}</p>
                    <p className="font-bold text-sm text-goldHover mt-1.5">Rp {product.price.toLocaleString('id-ID')}</p>
                  </div>

                  <div className="flex gap-2 w-full sm:w-auto shrink-0 self-end sm:self-center">
                    <button
                      onClick={() => handleEdit(product)}
                      className="flex-1 sm:flex-none px-3.5 py-1.5 bg-gray-50 hover:bg-gold/15 text-primary text-xs rounded-xl font-medium border border-gray-200"
                    >
                      ✏️ Edit
                    </button>
                    <button
                      onClick={() => handleDelete(product.id)}
                      className="flex-1 sm:flex-none px-3.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 text-xs rounded-xl font-medium border border-red-100"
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
                label="Harga Satuan (Rp)"
                placeholder="Contoh: 18000"
                required
                type="number"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
              />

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
                            const compressed = await compressImage(file, 800, 800, 0.7);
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
                  <Button type="button" variant="outline" className="w-1/3" onClick={resetForm}>
                    Batal
                  </Button>
                )}
                <Button type="submit" variant="primary" className={editingId ? 'w-2/3' : 'w-full'}>
                  {editingId ? 'Simpan' : 'Tambahkan'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
