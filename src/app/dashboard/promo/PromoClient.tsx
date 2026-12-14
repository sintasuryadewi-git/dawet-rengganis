'use client';
import { AdminLayout } from '@/components/AdminLayout';
import { useEffect, useState } from 'react';
import { db, Coupon } from '@/lib/db';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';

export default function PromoClient() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState<'add' | 'edit'>('add');
  
  // Coupon Form state
  const [couponId, setCouponId] = useState('');
  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<'percentage' | 'flat'>('percentage');
  const [discountValue, setDiscountValue] = useState(10);
  const [minPurchase, setMinPurchase] = useState(0);
  const [isActive, setIsActive] = useState(true);
  const [description, setDescription] = useState('');

  // Shipping Discount Config state
  const [shipDiscountType, setShipDiscountType] = useState<'percentage' | 'flat' | 'none'>('none');
  const [shipDiscountValue, setShipDiscountValue] = useState(0);
  const [shipMinPurchase, setShipMinPurchase] = useState(0);
  const [shipToast, setShipToast] = useState('');

  const loadCoupons = async () => {
    const list = await db.getCoupons();
    setCoupons(list);
  };

  useEffect(() => {
    loadCoupons();
    const config = db.getShippingDiscountConfig();
    setShipDiscountType(config.type);
    setShipDiscountValue(config.value);
    setShipMinPurchase(config.minPurchase || 0);
  }, []);

  const handleOpenAdd = () => {
    setModalMode('add');
    setCouponId('');
    setCode('');
    setDiscountType('percentage');
    setDiscountValue(10);
    setMinPurchase(0);
    setIsActive(true);
    setDescription('');
    setShowModal(true);
  };

  const handleOpenEdit = (c: Coupon) => {
    setModalMode('edit');
    setCouponId(c.id);
    setCode(c.code);
    setDiscountType(c.discountType);
    setDiscountValue(c.discountValue);
    setMinPurchase(c.minPurchase || 0);
    setIsActive(c.isActive);
    setDescription(c.description);
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code) return;

    const newCoupon: Coupon = {
      id: couponId || 'c-' + Math.random().toString(36).substr(2, 9),
      code: code.trim().toUpperCase(),
      discountType,
      discountValue: Number(discountValue),
      minPurchase: minPurchase ? Number(minPurchase) : undefined,
      isActive,
      description: description || `${discountType === 'percentage' ? `Diskon ${discountValue}%` : `Potongan Rp ${discountValue.toLocaleString('id-ID')}`} minimal pembelian Rp ${(minPurchase || 0).toLocaleString('id-ID')}`
    };

    await db.updateCoupon(newCoupon);
    await loadCoupons();
    setShowModal(false);
  };

  const handleDelete = async (id: string) => {
    if (confirm('Apakah Anda yakin ingin menghapus kupon ini?')) {
      await db.deleteCoupon(id);
      await loadCoupons();
    }
  };

  const handleSaveShippingDiscount = (e: React.FormEvent) => {
    e.preventDefault();
    db.saveShippingDiscountConfig({
      type: shipDiscountType,
      value: shipDiscountValue,
      minPurchase: shipMinPurchase
    });
    setShipToast('Pengaturan diskon ongkir berhasil disimpan!');
    setTimeout(() => setShipToast(''), 3000);
  };

  const handleToggleActive = async (c: Coupon) => {
    const updated = { ...c, isActive: !c.isActive };
    await db.updateCoupon(updated);
    await loadCoupons();
  };

  return (
    <AdminLayout title="Manajemen Kupon & Promosi">
      <div className="mb-6 flex justify-between items-center">
        <div>
          <p className="text-sm text-gray-500 font-light">Buat kupon belanja & diskon promosi toko cerdas untuk meningkatkan penjualan Dawet Rengganis.</p>
        </div>
        <Button onClick={handleOpenAdd} variant="primary">
          ➕ Buat Kupon Baru
        </Button>
      </div>

      {/* Coupons Table */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#04342C] text-white text-sm font-bold uppercase tracking-wider">
              <th className="px-6 py-4 rounded-l-xl">Kode Kupon</th>
              <th className="px-6 py-4">Tipe Diskon</th>
              <th className="px-6 py-4">Nilai Potongan</th>
              <th className="px-6 py-4">Min. Pembelian</th>
              <th className="px-6 py-4">Deskripsi Promo</th>
              <th className="px-6 py-4 text-center">Status</th>
              <th className="px-6 py-4 text-center rounded-r-xl">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 text-sm">
            {coupons.map((c) => (
              <tr key={c.id} className="hover:bg-gray-50 transition-colors text-sm">
                <td className="px-6 py-4 font-mono font-bold text-primary text-base">{c.code}</td>
                <td className="px-6 py-4 capitalize font-semibold">{c.discountType === 'percentage' ? 'Persentase (%)' : 'Potongan Tetap (Rp)'}</td>
                <td className="px-6 py-4 font-bold text-primaryHover text-base">
                  {c.discountType === 'percentage' ? `${c.discountValue}%` : `Rp ${c.discountValue.toLocaleString('id-ID')}`}
                </td>
                <td className="px-6 py-4 font-semibold text-gray-600">
                  {c.minPurchase ? `Rp ${c.minPurchase.toLocaleString('id-ID')}` : 'Tidak Ada'}
                </td>
                <td className="px-6 py-4 text-sm font-light text-gray-500 max-w-xs truncate">{c.description}</td>
                <td className="px-6 py-4 text-center">
                  <button 
                    onClick={() => handleToggleActive(c)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                      c.isActive 
                        ? 'bg-green-100 text-green-800 border border-green-200' 
                        : 'bg-red-100 text-red-800 border border-red-200'
                    }`}
                  >
                    {c.isActive ? 'Aktif' : 'Nonaktif'}
                  </button>
                </td>
                <td className="px-6 py-4 text-center space-x-2">
                  <button 
                    onClick={() => handleOpenEdit(c)}
                    className="text-xs bg-gray-150 hover:bg-gold/20 hover:text-primary font-bold px-3 py-2 rounded-lg transition-all"
                  >
                    Edit
                  </button>
                  <button 
                    onClick={() => handleDelete(c.id)}
                    className="text-xs bg-red-50 hover:bg-red-600 hover:text-white text-red-700 font-bold px-3 py-2 rounded-lg transition-all"
                  >
                    Hapus
                  </button>
                </td>
              </tr>
            ))}
            {coupons.length === 0 && (
              <tr>
                <td colSpan={7} className="px-6 py-12 text-center text-gray-400 font-light text-xs">
                  Belum ada kode promo aktif saat ini.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Shipping Discount Settings Card */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 sm:p-8 mt-8 max-w-2xl">
        <h3 className="text-lg font-serif font-bold text-primary mb-2 flex items-center gap-2">
          🛵 Pengaturan Diskon Ongkir Khusus Member
        </h3>
        <p className="text-xs text-gray-500 font-light mb-6">
          Tentukan potongan ongkos kirim khusus bagi pelanggan yang menggunakan saldo Rengganis Membership Wallet mereka.
        </p>

        <form onSubmit={handleSaveShippingDiscount} className="space-y-4">
          <div className="flex flex-col">
            <label className="mb-2 text-sm font-semibold text-gray-700">Tipe Diskon Ongkir</label>
            <div className="grid grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => setShipDiscountType('none')}
                className={`py-2 px-3 rounded-xl border text-xs font-semibold transition-all ${
                  shipDiscountType === 'none' ? 'bg-primary text-ivory border-primary' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                }`}
              >
                Tanpa Diskon
              </button>
              <button
                type="button"
                onClick={() => setShipDiscountType('flat')}
                className={`py-2 px-3 rounded-xl border text-xs font-semibold transition-all ${
                  shipDiscountType === 'flat' ? 'bg-primary text-ivory border-primary' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                }`}
              >
                Potongan Tetap (Rp)
              </button>
              <button
                type="button"
                onClick={() => setShipDiscountType('percentage')}
                className={`py-2 px-3 rounded-xl border text-xs font-semibold transition-all ${
                  shipDiscountType === 'percentage' ? 'bg-primary text-ivory border-primary' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                }`}
              >
                Persentase (%)
              </button>
            </div>
          </div>

          {shipDiscountType !== 'none' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 animate-in fade-in duration-200">
              <Input
                label={shipDiscountType === 'percentage' ? 'Persentase Diskon Ongkir (%)' : 'Potongan Biaya Ongkir (Rp)'}
                type="number"
                required
                value={shipDiscountValue.toString()}
                onChange={(e) => setShipDiscountValue(Number(e.target.value))}
              />
              <Input
                label="Minimal Pembelian Belanja (Rp)"
                type="number"
                required
                value={shipMinPurchase.toString()}
                onChange={(e) => setShipMinPurchase(Number(e.target.value))}
              />
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            {shipToast ? (
              <span className="text-xs text-green-600 font-bold animate-pulse">✓ {shipToast}</span>
            ) : (
              <span></span>
            )}
            <Button variant="primary" type="submit" className="py-2.5 px-6 rounded-xl text-xs font-bold shrink-0">
              💾 Simpan Pengaturan
            </Button>
          </div>
        </form>
      </div>

      {/* Add/Edit Coupon Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-[2rem] max-w-md w-full p-8 shadow-2xl border border-gray-100 animate-in zoom-in-95 duration-200">
            <h3 className="text-xl font-serif font-bold text-primaryHover mb-6">
              {modalMode === 'add' ? '➕ Buat Kupon Baru' : '✏️ Edit Kupon'}
            </h3>
            
            <form onSubmit={handleSave} className="space-y-4">
              <Input 
                label="Kode Kupon" 
                placeholder="Contoh: PROMO_SELASA" 
                required 
                value={code} 
                onChange={(e) => setCode(e.target.value.toUpperCase())}
              />
              
              <div className="flex flex-col mb-4">
                <label className="mb-2 text-sm font-semibold text-gray-700">Tipe Diskon</label>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => setDiscountType('percentage')}
                    className={`py-2 rounded-xl border text-xs font-semibold ${
                      discountType === 'percentage' ? 'bg-primary text-ivory border-primary' : 'bg-white text-gray-600 border-gray-200'
                    }`}
                  >
                    Persentase (%)
                  </button>
                  <button
                    type="button"
                    onClick={() => setDiscountType('flat')}
                    className={`py-2 rounded-xl border text-xs font-semibold ${
                      discountType === 'flat' ? 'bg-primary text-ivory border-primary' : 'bg-white text-gray-600 border-gray-200'
                    }`}
                  >
                    Potongan Tetap (Rp)
                  </button>
                </div>
              </div>

              <Input 
                label={discountType === 'percentage' ? "Nilai Diskon (%)" : "Potongan Harga (Rp)"}
                type="number"
                required 
                value={discountValue.toString()} 
                onChange={(e) => setDiscountValue(Number(e.target.value))}
              />

              <Input 
                label="Minimal Pembelian (Rp)" 
                type="number"
                value={minPurchase.toString()} 
                onChange={(e) => setMinPurchase(Number(e.target.value))}
              />

              <div className="flex flex-col mb-4">
                <label className="mb-2 text-sm font-semibold text-gray-700">Deskripsi / Penjelasan Promo</label>
                <textarea 
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Contoh: Diskon 10% khusus hari Selasa"
                  className="px-4 py-3 rounded-lg border bg-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent border-gray-200 text-sm resize-none"
                  rows={2}
                />
              </div>

              <div className="flex items-center gap-3 py-2">
                <input 
                  type="checkbox" 
                  id="isActive" 
                  checked={isActive} 
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-4 h-4 text-primary bg-gray-100 border-gray-300 rounded focus:ring-primary focus:ring-2"
                />
                <label htmlFor="isActive" className="text-sm font-semibold text-gray-700">Aktifkan Kupon Belanja</label>
              </div>

              <div className="flex gap-4 pt-4 border-t border-gray-100 mt-6">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 py-3 border border-gray-200 hover:bg-gray-50 font-bold text-sm text-gray-600 rounded-xl transition-all"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 bg-primary hover:bg-primaryHover font-bold text-sm text-white rounded-xl transition-all"
                >
                  Simpan Kupon
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
