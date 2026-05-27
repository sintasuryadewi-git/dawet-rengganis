'use client';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { db, Product, ShippingZone, Member, ShippingDiscountConfig } from '@/lib/db';
import Link from 'next/link';
import Image from 'next/image';
import PaymentSheet from '@/components/PaymentSheet';

export interface Coupon {
  id: string;
  code: string;
  discountType: 'percentage' | 'flat';
  discountValue: number;
  minPurchase?: number;
  isActive: boolean;
  description: string;
}

export default function OrderForm() {
  const router = useRouter();
  const [cart, setCart] = useState<{ 
    product: Product; 
    quantity: number;
    freeQuantity?: number;
    pricePayable?: number;
  } | null>(null);
  const [zones, setZones] = useState<ShippingZone[]>([]);
  
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [fulfillment, setFulfillment] = useState<'pickup' | 'delivery'>('delivery');
  const [zoneId, setZoneId] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');

  // Coupon Engine States
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [couponSuccess, setCouponSuccess] = useState<string | null>(null);

  // Member Wallet & Shipping Discount States
  const [member, setMember] = useState<Member | null>(null);
  const [shippingConfig, setShippingConfig] = useState<ShippingDiscountConfig | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'qris' | 'transfer' | 'wallet'>('qris');

  // Payment Sheet & Inline Payment States
  const [showPaymentSheet, setShowPaymentSheet] = useState(false);
  const [paymentType, setPaymentType] = useState<'qris' | 'transfer'>('qris');
  const [proofFile, setProofFile] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      const activeZones = await db.getZones();
      setZones(activeZones);
      if (activeZones.length > 0) {
        setZoneId(activeZones[0].id);
      }
    };
    loadData();

    // Prefill if member is logged in
    const activeMember = db.getCurrentMember();
    if (activeMember) {
      const loadMemberDetails = async () => {
        const allMembers = await db.getMembers();
        const latest = allMembers.find(m => m.id === activeMember.id);
        if (latest) {
          setMember(latest);
          setCustomerName(latest.name);
          setCustomerPhone(latest.phone);
        } else {
          setMember(activeMember);
          setCustomerName(activeMember.name);
          setCustomerPhone(activeMember.phone);
        }
      };
      loadMemberDetails();
    }

    setShippingConfig(db.getShippingDiscountConfig());

    // Load active cart
    if (typeof window !== 'undefined') {
      const storedCart = localStorage.getItem('rengganis_active_cart');
      if (storedCart) {
        try {
          const parsedCart = JSON.parse(storedCart);
          setCart(parsedCart);
          
          // Auto prefill active coupon from slider banner click
          const activeCoupon = localStorage.getItem('rengganis_active_coupon');
          if (activeCoupon) {
            setCouponCode(activeCoupon);
            handleAutoApplyCoupon(activeCoupon, parsedCart);
          }
        } catch (e) {
          // fallback
        }
      }
    }
  }, []);

  const handleAutoApplyCoupon = async (code: string, currentCart: typeof cart) => {
    if (!currentCart) return;
    const coupons = await db.getCoupons();
    const found = coupons.find(c => c.code.toUpperCase() === code.toUpperCase() && c.isActive);
    if (found) {
      const itemPrice = currentCart.pricePayable || (currentCart.product.promoType === 'discount' && currentCart.product.discountPrice ? currentCart.product.discountPrice : currentCart.product.price);
      const subtotal = itemPrice * currentCart.quantity;
      if (!found.minPurchase || subtotal >= found.minPurchase) {
        setAppliedCoupon(found);
        setCouponSuccess(`Kupon "${found.code}" berhasil diterapkan secara otomatis!`);
        setCouponError(null);
      }
    }
  };

  const handleApplyCoupon = async () => {
    if (!cart) return;
    const code = couponCode.trim().toUpperCase();
    if (!code) {
      setCouponError('Silakan masukkan kode kupon.');
      setAppliedCoupon(null);
      setCouponSuccess(null);
      return;
    }

    const coupons = await db.getCoupons();
    const found = coupons.find(c => c.code.toUpperCase() === code && c.isActive);
    if (!found) {
      setCouponError('Kode kupon tidak valid atau telah kedaluwarsa.');
      setAppliedCoupon(null);
      setCouponSuccess(null);
      return;
    }

    const itemPrice = cart.pricePayable || (cart.product.promoType === 'discount' && cart.product.discountPrice ? cart.product.discountPrice : cart.product.price);
    const subtotal = itemPrice * cart.quantity;
    if (found.minPurchase && subtotal < found.minPurchase) {
      setCouponError(`Minimal pembelian untuk kupon ini adalah Rp ${found.minPurchase.toLocaleString('id-ID')}`);
      setAppliedCoupon(null);
      setCouponSuccess(null);
      return;
    }

    setAppliedCoupon(found);
    setCouponSuccess(`Kupon "${found.code}" berhasil diterapkan!`);
    setCouponError(null);
    localStorage.setItem('rengganis_active_coupon', found.code);
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponSuccess(null);
    setCouponError(null);
    setCouponCode('');
    localStorage.removeItem('rengganis_active_coupon');
  };

  const recalculateCart = (newQty: number) => {
    if (!cart) return;
    const prod = cart.product;
    const isBuyGet = prod.promoType === 'buy_get' && prod.buyQty && prod.getFreeQty;
    const freeQty = isBuyGet ? Math.floor(newQty / prod.buyQty!) * prod.getFreeQty! : 0;
    const itemPrice = cart.pricePayable || (prod.promoType === 'discount' && prod.discountPrice ? prod.discountPrice : prod.price);
    
    const updated = {
      ...cart,
      quantity: newQty,
      freeQuantity: freeQty,
      pricePayable: itemPrice
    };
    setCart(updated);
    localStorage.setItem('rengganis_active_cart', JSON.stringify(updated));

    // Reset applied coupon if no longer satisfies min purchase
    if (appliedCoupon && appliedCoupon.minPurchase) {
      const newSubtotal = itemPrice * newQty;
      if (newSubtotal < appliedCoupon.minPurchase) {
        setAppliedCoupon(null);
        setCouponSuccess(null);
        setCouponError(`Kupon dinonaktifkan karena subtotal kurang dari minimal pembelian Rp ${appliedCoupon.minPurchase.toLocaleString('id-ID')}`);
      }
    }
  };

  const getDeliveryEstimation = () => {
    const hour = new Date().getHours();
    if (hour >= 8 && hour < 18) {
      return 'Estimasi tiba 60–90 menit setelah order dikonfirmasi (Pengiriman via GoSend/Grab).';
    } else if (hour >= 18 && hour < 19) {
      return 'Cut-off delivery jam 19.00. Order sekarang untuk pengiriman hari ini!';
    } else {
      return 'Delivery tersedia mulai jam 08.00. Order sekarang untuk pengiriman besok pagi.';
    }
  };

  const handleCopyAccount = () => {
    navigator.clipboard.writeText('123456789');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setProofFile(e.target.files[0].name);
    }
  };

  // Validate form before submission
  const isFormValid = () => {
    if (!customerName.trim() || !customerPhone.trim()) return false;
    if (fulfillment === 'delivery' && (!address.trim() || !zoneId)) return false;
    if (paymentMethod !== 'wallet' && !proofFile) return false;
    return true;
  };

  const handleSubmitOrder = async () => {
    if (!cart || isSubmitting) return;
    
    // Validate required fields
    if (!customerName.trim()) { alert('Mohon isi nama kamu.'); return; }
    if (!customerPhone.trim()) { alert('Mohon isi nomor WhatsApp.'); return; }
    if (fulfillment === 'delivery' && !address.trim()) { alert('Mohon isi alamat pengiriman.'); return; }
    
    setIsSubmitting(true);

    const selectedZone = zones.find(z => z.id === zoneId);
    const shippingCost = fulfillment === 'delivery' ? (selectedZone?.cost || 0) : 0;
    const itemPrice = cart.pricePayable || (cart.product.promoType === 'discount' && cart.product.discountPrice ? cart.product.discountPrice : cart.product.price);
    const subtotal = itemPrice * cart.quantity;

    let couponDisc = 0;
    if (appliedCoupon) {
      couponDisc = appliedCoupon.discountType === 'percentage' ? (subtotal * appliedCoupon.discountValue) / 100 : appliedCoupon.discountValue;
    }

    let shipDisc = 0;
    if (fulfillment === 'delivery' && selectedZone && member && shippingConfig && shippingConfig.type !== 'none') {
      if (subtotal >= (shippingConfig.minPurchase || 0)) {
        shipDisc = shippingConfig.type === 'percentage' ? (shippingCost * shippingConfig.value) / 100 : Math.min(shippingCost, shippingConfig.value);
      }
    }

    const netShipping = Math.max(0, shippingCost - shipDisc);
    const totalAmount = Math.max(0, subtotal - couponDisc + netShipping);

    // Wallet payment path
    if (paymentMethod === 'wallet') {
      if (!member) { alert('Anda harus login sebagai member untuk membayar dengan Saldo Wallet.'); setIsSubmitting(false); return; }
      const balance = member.balance || 0;
      if (balance < totalAmount) {
        alert(`Saldo Wallet kurang (Saldo: Rp ${balance.toLocaleString('id-ID')}, Tagihan: Rp ${totalAmount.toLocaleString('id-ID')}). Silakan top-up terlebih dahulu.`);
        setIsSubmitting(false);
        return;
      }

      await db.updateMemberBalance(member.id, -totalAmount, `Pembelian pesanan`, 'purchase');

      const createdOrder = await db.addOrder({
        customerName, customerPhone, fulfillmentType: fulfillment,
        deliveryAddress: fulfillment === 'delivery' ? address : '',
        deliveryZone: fulfillment === 'delivery' ? selectedZone?.name : '',
        shippingCost: netShipping, subtotal, totalAmount, notes,
        couponCode: appliedCoupon?.code || '', couponDiscount: couponDisc,
        shippingDiscountAmount: shipDisc, paymentMethod: 'wallet', paymentStatus: 'paid',
        items: [{
          id: 'item-' + Math.random().toString(36).substr(2, 9),
          productId: cart.product.id, productName: cart.product.name,
          productPrice: itemPrice, quantity: cart.quantity, subtotal,
          freeQuantity: cart.freeQuantity || 0
        }]
      });

      localStorage.removeItem('rengganis_active_cart');
      localStorage.removeItem('rengganis_pending_order');
      localStorage.removeItem('rengganis_active_coupon');
      window.dispatchEvent(new Event('rengganis_cart_updated'));
      router.push(`/order/sukses/${createdOrder.id}`);
      return;
    }

    // QRIS/Transfer payment path — proof is required
    if (!proofFile) {
      alert('Silakan unggah bukti pembayaran terlebih dahulu.');
      setIsSubmitting(false);
      return;
    }

    const createdOrder = await db.addOrder({
      customerName, customerPhone, fulfillmentType: fulfillment,
      deliveryAddress: fulfillment === 'delivery' ? address : '',
      deliveryZone: fulfillment === 'delivery' ? selectedZone?.name : '',
      shippingCost: netShipping, subtotal, totalAmount,
      notes: `${notes || ''} [Struk: ${proofFile}]`,
      couponCode: appliedCoupon?.code || '', couponDiscount: couponDisc,
      shippingDiscountAmount: shipDisc, paymentMethod: 'qris', paymentStatus: 'pending',
      items: [{
        id: 'item-' + Math.random().toString(36).substr(2, 9),
        productId: cart.product.id, productName: cart.product.name,
        productPrice: itemPrice, quantity: cart.quantity, subtotal,
        freeQuantity: cart.freeQuantity || 0
      }]
    });

    localStorage.removeItem('rengganis_active_cart');
    localStorage.removeItem('rengganis_pending_order');
    localStorage.removeItem('rengganis_active_coupon');
    window.dispatchEvent(new Event('rengganis_cart_updated'));
    setIsSubmitting(false);
    router.push(`/order/sukses/${createdOrder.id}`);
  };

  if (!cart) {
    return (
      <main className="min-h-screen bg-ivory py-20 px-6 text-center">
        <div className="max-w-md mx-auto bg-white rounded-3xl p-8 shadow-sm border border-gray-100">
          <p className="text-gray-500 mb-6 font-light">Kamu belum memilih produk untuk dipesan.</p>
          <Link href="/">
            <Button variant="primary">Lihat Menu</Button>
          </Link>
        </div>
      </main>
    );
  }

  const selectedZone = zones.find(z => z.id === zoneId);

  const itemPrice = cart.pricePayable || (cart.product.promoType === 'discount' && cart.product.discountPrice ? cart.product.discountPrice : cart.product.price);
  const subtotal = itemPrice * cart.quantity;
  const shippingCost = fulfillment === 'delivery' ? (selectedZone?.cost || 0) : 0;

  let couponDiscount = 0;
  if (appliedCoupon) {
    if (appliedCoupon.discountType === 'percentage') {
      couponDiscount = (subtotal * appliedCoupon.discountValue) / 100;
    } else {
      couponDiscount = appliedCoupon.discountValue;
    }
  }

  let shippingDiscount = 0;
  if (fulfillment === 'delivery' && selectedZone && member && shippingConfig && shippingConfig.type !== 'none') {
    if (subtotal >= (shippingConfig.minPurchase || 0)) {
      if (shippingConfig.type === 'percentage') {
        shippingDiscount = (shippingCost * shippingConfig.value) / 100;
      } else if (shippingConfig.type === 'flat') {
        shippingDiscount = Math.min(shippingCost, shippingConfig.value);
      }
    }
  }

  const netShippingCost = Math.max(0, shippingCost - shippingDiscount);
  const finalTotalAmount = Math.max(0, subtotal - couponDiscount + netShippingCost);

  return (
    <main className="min-h-screen bg-ivory py-6 px-4 pb-32">
      <div className="max-w-xl mx-auto bg-white rounded-3xl shadow-sm p-6 sm:p-8 border border-gray-100">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-serif font-bold text-primaryHover">Detail Pemesanan</h1>
          <Link href="/">
            <span className="text-sm text-gray-500 hover:text-primary transition-colors cursor-pointer">&larr; Beranda</span>
          </Link>
        </div>

        {/* Sticky Mini Order Summary Widget */}
        <div className="sticky top-2 z-30 bg-white border border-gray-100 rounded-2xl p-4 shadow-sm flex items-center gap-4 mb-8">
          <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-gray-100 border shrink-0">
            {cart.product.imageUrl ? (
              <Image 
                src={cart.product.imageUrl} 
                alt={cart.product.name} 
                fill 
                className="object-cover" 
                unoptimized
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gray-200 text-[10px] text-gray-400">No Image</div>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-primary truncate text-sm">
              {cart.product.name.replace('Dawet Rengganis ', '')}
            </p>
            <div className="flex flex-col gap-0.5 mt-0.5">
              <span className="text-xs text-gray-400">
                Rp {(cart.pricePayable || cart.product.price).toLocaleString('id-ID')} × {cart.quantity} cup
              </span>
              {cart.freeQuantity && cart.freeQuantity > 0 ? (
                <span className="text-[10px] bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-md font-bold inline-block w-fit">
                  🎁 Dapat Bonus: +{cart.freeQuantity} Cup Gratis!
                </span>
              ) : null}
            </div>
            <div className="text-xs font-semibold text-goldHover mt-1.5">
              Subtotal: Rp {((cart.pricePayable || cart.product.price) * cart.quantity).toLocaleString('id-ID')}
              {fulfillment === 'delivery' && selectedZone && (
                <span className="text-gray-400 font-light"> (+ Ongkir Rp {selectedZone.cost.toLocaleString('id-ID')})</span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 bg-gray-50 border border-gray-100 rounded-full p-1 shrink-0">
            <button 
              type="button"
              className="w-7 h-7 rounded-full bg-white border border-gray-200 flex items-center justify-center font-bold text-sm hover:bg-gray-100 transition-colors"
              onClick={() => {
                if (cart.quantity > 1) {
                  recalculateCart(cart.quantity - 1);
                }
              }}
            >
              -
            </button>
            <span className="font-semibold text-sm w-4 text-center text-primary">{cart.quantity}</span>
            <button 
              type="button"
              className="w-7 h-7 rounded-full bg-white border border-gray-200 flex items-center justify-center font-bold text-sm hover:bg-gray-100 transition-colors"
              onClick={() => {
                const maxStock = cart.product.stock !== undefined ? cart.product.stock : 99;
                if (cart.quantity < maxStock) {
                  recalculateCart(cart.quantity + 1);
                } else {
                  alert(`Maaf, stok harian maksimal adalah ${maxStock} cup.`);
                }
              }}
            >
              +
            </button>
          </div>
        </div>
        
        {/* Form Fields */}
        <div className="space-y-0">
          <Input 
            label="Nama kamu" 
            placeholder="Contoh: Budi Santoso" 
            required 
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
          />
          <Input 
            label="Nomor WhatsApp aktif" 
            placeholder="Contoh: 08123456789" 
            required 
            type="tel" 
            value={customerPhone}
            onChange={(e) => setCustomerPhone(e.target.value)}
          />
          
          {/* Fulfillment Toggle — Gojek-style Pill Selector */}
          <div className="mb-4">
            <label className="mb-3 block text-sm font-medium text-foreground">Mau diambil atau dikirim?</label>
            <div className="relative bg-gray-100 rounded-2xl p-1 grid grid-cols-2 gap-0">
              <div
                className={`absolute top-1 bottom-1 w-[calc(50%-4px)] bg-primary rounded-xl shadow-md transition-all duration-300 ease-out ${
                  fulfillment === 'pickup' ? 'left-[calc(50%+2px)]' : 'left-1'
                }`}
              />
              <button 
                type="button"
                onClick={() => setFulfillment('delivery')}
                className={`relative z-10 py-3 rounded-xl font-semibold text-sm transition-colors duration-200 ${
                  fulfillment === 'delivery' ? 'text-white' : 'text-gray-500'
                }`}
              >
                🛵 Delivery
              </button>
              <button 
                type="button"
                onClick={() => setFulfillment('pickup')}
                className={`relative z-10 py-3 rounded-xl font-semibold text-sm transition-colors duration-200 ${
                  fulfillment === 'pickup' ? 'text-white' : 'text-gray-500'
                }`}
              >
                🏪 Pickup
              </button>
            </div>
          </div>

          {fulfillment === 'delivery' && (
            <div className="mb-4 p-3.5 bg-[#EAF4EE] border-l-4 border-primary rounded-r-xl text-xs text-gray-600 font-light flex items-center gap-2 animate-in fade-in duration-200">
              🕐 {getDeliveryEstimation()}
            </div>
          )}
 
          {fulfillment === 'delivery' && (
            <div className="space-y-4 animate-in fade-in slide-in-from-top-4">
              <Input 
                label="Alamat pengiriman" 
                placeholder="Nama jalan, nomor rumah, RT/RW, kelurahan..." 
                required 
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
              
              <div className="flex flex-col mb-4">
                <label className="mb-2 text-sm font-medium text-foreground">Pilih area kamu</label>
                <select 
                  className="px-4 py-3 rounded-lg border bg-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent border-gray-200 text-sm"
                  value={zoneId}
                  onChange={(e) => setZoneId(e.target.value)}
                >
                  {zones.map((zone) => (
                    <option key={zone.id} value={zone.id}>
                      {zone.name}
                    </option>
                  ))}
                </select>
                {selectedZone && (
                  <div className="mt-3 p-3.5 bg-[#EAF4EE] border border-primary/10 rounded-xl flex justify-between items-center animate-in fade-in duration-200">
                    <span className="text-xs text-gray-500 font-light flex items-center gap-1">🛵 Ongkos kirim area kamu:</span>
                    <span className="font-bold text-primary text-sm">
                      Rp {selectedZone.cost.toLocaleString('id-ID')}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="flex flex-col mb-6">
            <label className="mb-2 text-sm font-medium text-foreground">Ada catatan khusus?</label>
            <textarea 
              className="px-4 py-3 rounded-lg border bg-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent border-gray-200 text-sm resize-none"
              placeholder="Contoh: Es batu dipisah, kurangi gula, dll."
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          {/* COUPON ENGINE */}
          <div className="mb-6 border-t border-b border-gray-100 py-6">
            <label className="mb-2 block text-sm font-bold text-primary">🎟️ Punya Kupon Diskon?</label>
            <div className="flex gap-2">
              <input 
                type="text" 
                placeholder="Masukkan kode kupon, misal: RENGGANIS_HEBAT" 
                value={couponCode} 
                onChange={(e) => setCouponCode(e.target.value)}
                disabled={!!appliedCoupon}
                className="flex-1 px-4 py-3 rounded-xl border bg-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent border-gray-200 text-sm uppercase font-semibold"
              />
              {appliedCoupon ? (
                <button 
                  type="button" 
                  onClick={handleRemoveCoupon} 
                  className="bg-red-600 hover:bg-red-700 text-white font-bold text-xs px-4 py-3 rounded-xl transition-all"
                >
                  Hapus
                </button>
              ) : (
                <button 
                  type="button" 
                  onClick={() => handleApplyCoupon()} 
                  className="bg-primary hover:bg-primaryHover text-white font-bold text-xs px-5 py-3 rounded-xl transition-all"
                >
                  Gunakan
                </button>
              )}
            </div>
            {couponError && (
              <p className="text-red-600 text-xs mt-2 font-medium">⚠️ {couponError}</p>
            )}
            {couponSuccess && (
              <div className="mt-3 p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex flex-col gap-1">
                <p className="text-emerald-800 text-xs font-bold">🎉 Kupon Aktif!</p>
                <p className="text-emerald-600 text-[11px] font-medium">{appliedCoupon?.description}</p>
              </div>
            )}
          </div>

          {/* PAYMENT METHOD SELECTOR — Opens Bottom Sheet */}
          <div className="mb-6">
            <label className="mb-3 block text-xs font-bold text-primary uppercase tracking-wider">Metode Pembayaran</label>
            <button
              type="button"
              onClick={() => setShowPaymentSheet(true)}
              className="w-full flex items-center justify-between p-4 rounded-2xl border-2 border-gray-100 bg-gray-50 hover:bg-gray-100 hover:border-gray-200 transition-all text-left group"
            >
              <div className="flex items-center gap-3">
                <span className="text-xl">
                  {paymentMethod === 'wallet' ? '💳' : paymentMethod === 'transfer' ? '🏦' : '📱'}
                </span>
                <div>
                  <span className="font-bold text-sm text-gray-800 block">
                    {paymentMethod === 'wallet' ? 'Rengganis Wallet' : paymentMethod === 'transfer' ? 'Transfer Manual BCA' : 'Scan QRIS BCA'}
                  </span>
                  {paymentMethod === 'wallet' && member && (
                    <span className="text-xs text-emerald-600 font-medium">Saldo: Rp {(member.balance || 0).toLocaleString('id-ID')}</span>
                  )}
                </div>
              </div>
              <span className="text-gray-400 text-sm font-bold group-hover:text-primary transition-colors">Ganti ›</span>
            </button>
          </div>

          {/* INLINE PAYMENT MODULE — Only for QRIS/Transfer */}
          {paymentMethod !== 'wallet' && (
            <div className="mb-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
              {/* Sub-toggle: QRIS vs Transfer */}
              <div className="grid grid-cols-2 gap-3 mb-5">
                <button
                  type="button"
                  onClick={() => setPaymentType('qris')}
                  className={`py-3 rounded-xl border text-xs font-bold transition-all ${
                    paymentType === 'qris'
                      ? 'bg-primary text-white border-primary shadow-sm'
                      : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  📸 Barcode QRIS BCA
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentType('transfer')}
                  className={`py-3 rounded-xl border text-xs font-bold transition-all ${
                    paymentType === 'transfer'
                      ? 'bg-primary text-white border-primary shadow-sm'
                      : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  🏦 Transfer Bank BCA
                </button>
              </div>

              {/* QRIS Module */}
              {paymentType === 'qris' && (
                <div className="text-center bg-gray-50 rounded-2xl p-6 border mb-5 animate-in fade-in duration-200">
                  <p className="text-xs text-gray-500 font-light mb-4">Scan Barcode QRIS BCA resmi Rengganis di bawah ini.</p>
                  <div className="w-48 h-48 bg-white mx-auto flex items-center justify-center border border-gray-200 mb-4 rounded-xl p-2.5 shadow-inner">
                    <svg viewBox="0 0 100 100" className="w-full h-full text-primary">
                      <path d="M5,5 h30 v30 h-30 z M13,13 h14 v14 h-14 z" fill="currentColor"/>
                      <path d="M65,5 h30 v30 h-30 z M73,13 h14 v14 h-14 z" fill="currentColor"/>
                      <path d="M5,65 h30 v30 h-30 z M13,73 h14 v14 h-14 z" fill="currentColor"/>
                      <path d="M45,5 h10 v10 h-10 z M55,15 h5 v5 h-5 z M45,25 h15 v5 h-15 z M45,45 h5 v5 h-5 z M55,45 h10 v5 h-10 z M65,45 h5 v5 h-5 z" fill="currentColor"/>
                      <path d="M55,55 h5 v10 h-5 z M65,55 h10 v5 h-10 z M75,65 h20 v10 h-20 z M55,75 h15 v15 h-15 z M75,85 h10 v5 h-10 z" fill="currentColor"/>
                      <rect x="38" y="38" width="24" height="24" rx="4" fill="white" stroke="#e0e0e0" strokeWidth="1" />
                      <text x="50" y="52" fontSize="7" fontWeight="bold" fontFamily="serif" textAnchor="middle" fill="#144d2d">BCA</text>
                    </svg>
                  </div>
                  <span className="text-[10px] text-gray-400 font-semibold block uppercase tracking-wider">Total Tagihan</span>
                  <p className="font-serif font-black text-2xl text-goldHover mt-0.5">Rp {finalTotalAmount.toLocaleString('id-ID')}</p>
                </div>
              )}

              {/* Transfer Module */}
              {paymentType === 'transfer' && (
                <div className="bg-gray-50 rounded-2xl p-6 border mb-5 animate-in fade-in duration-200">
                  <p className="text-xs text-gray-500 font-light mb-5 text-center">Transfer ke rekening bank di bawah ini.</p>
                  <div className="bg-white rounded-xl p-4 border border-gray-100 flex justify-between items-center mb-5">
                    <div>
                      <span className="text-[9px] text-gray-400 uppercase tracking-wider block font-bold">Bank Penerima</span>
                      <span className="font-bold text-sm text-primary">BCA (Bank Central Asia)</span>
                      <span className="text-[9px] text-gray-400 uppercase tracking-wider block font-bold mt-2">Nomor Rekening</span>
                      <span className="font-mono font-bold text-lg text-primaryHover">1234-567-89</span>
                      <span className="text-[9px] text-gray-400 uppercase tracking-wider block font-bold mt-2">Nama Pemilik</span>
                      <span className="font-semibold text-xs text-gray-700">Rengganis Dawet Surabaya</span>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyAccount}
                      className="bg-gold/10 hover:bg-gold/25 border border-gold/30 text-primaryHover text-xs font-bold py-2 px-4 rounded-xl transition-all"
                    >
                      {copied ? 'Tersalin! ✓' : 'Salin'}
                    </button>
                  </div>
                  <div className="text-center">
                    <span className="text-[10px] text-gray-400 font-semibold block uppercase tracking-wider">Total Transfer Pas</span>
                    <p className="font-serif font-black text-2xl text-goldHover mt-0.5">Rp {finalTotalAmount.toLocaleString('id-ID')}</p>
                  </div>
                </div>
              )}

              {/* Proof Uploader */}
              <div className="border-t border-gray-100 pt-5">
                <label className="block text-xs font-bold text-primary uppercase tracking-wider mb-2">
                  📸 Upload Bukti Pembayaran
                </label>
                <p className="text-[10px] text-gray-500 font-light mb-3">
                  Screenshot pembayaran sukses QRIS / struk transfer bank sebagai bukti transaksi.
                </p>
                <div className="relative border-2 border-dashed border-gray-300 rounded-2xl p-5 text-center hover:bg-gray-50 transition-colors">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <div className="space-y-1">
                    <span className="text-2xl block">{proofFile ? '✅' : '📁'}</span>
                    <span className={`text-xs font-bold block ${proofFile ? 'text-emerald-700' : 'text-primary'}`}>
                      {proofFile ? proofFile : 'Klik untuk Pilih File Bukti Transaksi'}
                    </span>
                    <span className="text-[10px] text-gray-400 font-light block">Format gambar JPG, PNG, atau GIF</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Checkout Pricing Summary */}
          <div className="bg-gray-50 rounded-2xl p-5 border border-gray-100 space-y-2 mb-6">
            <div className="flex justify-between items-center text-xs text-gray-500 font-light">
              <span>Subtotal Pesanan:</span>
              <span className="font-semibold text-gray-700">
                Rp {(subtotal).toLocaleString('id-ID')}
              </span>
            </div>
            {appliedCoupon && (
              <div className="flex justify-between items-center text-xs text-emerald-600 font-medium">
                <span>Diskon Kupon ({appliedCoupon.code}):</span>
                <span>
                  - Rp {couponDiscount.toLocaleString('id-ID')}
                </span>
              </div>
            )}
            {fulfillment === 'delivery' && selectedZone && (
              <>
                <div className="flex justify-between items-center text-xs text-gray-500 font-light">
                  <span>Biaya Pengiriman:</span>
                  <span className="font-semibold text-gray-700">
                    Rp {shippingCost.toLocaleString('id-ID')}
                  </span>
                </div>
                {shippingDiscount > 0 && (
                  <div className="flex justify-between items-center text-xs text-emerald-600 font-medium">
                    <span>Diskon Ongkir Khusus Member:</span>
                    <span>
                      - Rp {shippingDiscount.toLocaleString('id-ID')}
                    </span>
                  </div>
                )}
              </>
            )}
            <div className="border-t border-gray-200 my-2 pt-2 flex justify-between items-center text-sm font-bold text-primary">
              <span>Total Bayar:</span>
              <span className="text-lg">
                Rp {finalTotalAmount.toLocaleString('id-ID')}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Payment Sheet Bottom Drawer */}
      <PaymentSheet
        isOpen={showPaymentSheet}
        onClose={() => setShowPaymentSheet(false)}
        onSelect={(method) => {
          if (method === 'wallet') {
            if (!member) {
              alert('Silakan login sebagai member terlebih dahulu untuk menggunakan Wallet.');
              return;
            }
            const balance = member.balance || 0;
            if (balance < finalTotalAmount) {
              alert(`Saldo Wallet kurang (Saldo: Rp ${balance.toLocaleString('id-ID')}, Tagihan: Rp ${finalTotalAmount.toLocaleString('id-ID')}). Silakan top-up terlebih dahulu.`);
              return;
            }
            setPaymentMethod('wallet');
          } else {
            setPaymentMethod(method);
            if (method === 'transfer') setPaymentType('transfer');
            else setPaymentType('qris');
          }
        }}
        memberBalance={member ? (member.balance || 0) : null}
        totalAmount={finalTotalAmount}
      />

      {/* Sticky Footer Action Button — Gojek-style */}
      <div className="fixed bottom-0 left-0 right-0 z-40">
        <div className="h-px bg-gradient-to-r from-transparent via-gray-300 to-transparent" />
        <div className="bg-white border-t border-gray-100 shadow-[0_-4px_20px_rgba(0,0,0,0.08)]">
          <div className="max-w-xl mx-auto px-4 py-3 flex items-center gap-3">
            {/* Price column */}
            <div className="flex-1 min-w-0">
              <span className="text-[10px] text-gray-400 font-medium uppercase tracking-wider block">Total Bayar</span>
              <span className="font-bold text-lg text-primary">Rp {finalTotalAmount.toLocaleString('id-ID')}</span>
            </div>
            {/* CTA Button */}
            <button
              onClick={handleSubmitOrder}
              disabled={isSubmitting || !isFormValid()}
              className={`shrink-0 px-6 py-3.5 rounded-2xl font-bold text-sm transition-all shadow-lg flex items-center gap-2 ${
                isSubmitting || !isFormValid()
                  ? 'bg-gray-300 text-gray-500 cursor-not-allowed shadow-none'
                  : 'bg-gradient-to-r from-emerald-700 to-emerald-600 hover:from-emerald-800 hover:to-emerald-700 text-white shadow-emerald-700/30 active:scale-[0.97]'
              }`}
            >
              {isSubmitting ? (
                'Memproses...'
              ) : (
                <>
                  <span>{paymentMethod === 'wallet' ? '💳' : '📱'}</span>
                  Pesan Sekarang
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
