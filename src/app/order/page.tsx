'use client';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { db, Product, ShippingZone } from '@/lib/db';
import Link from 'next/link';
import Image from 'next/image';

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
  const [paymentMethod, setPaymentMethod] = useState<'qris' | 'wallet'>('qris');

  useEffect(() => {
    // Load dynamic products/zones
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
      // Fetch latest balance/data from database list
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

  const handleNext = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!cart) {
      alert('Keranjang belanja kosong! Silakan pilih produk terlebih dahulu.');
      router.push('/');
      return;
    }

    const selectedZone = zones.find(z => z.id === zoneId);
    const shippingCost = fulfillment === 'delivery' ? (selectedZone?.cost || 0) : 0;
    
    const itemPrice = cart.pricePayable || (cart.product.promoType === 'discount' && cart.product.discountPrice ? cart.product.discountPrice : cart.product.price);
    const subtotal = itemPrice * cart.quantity;

    // Calculate coupon discount
    let couponDiscount = 0;
    if (appliedCoupon) {
      if (appliedCoupon.discountType === 'percentage') {
        couponDiscount = (subtotal * appliedCoupon.discountValue) / 100;
      } else {
        couponDiscount = appliedCoupon.discountValue;
      }
    }

    // Calculate Member Shipping Discount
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
    const totalAmount = Math.max(0, subtotal - couponDiscount + netShippingCost);

    // If using Wallet Payment
    if (paymentMethod === 'wallet') {
      if (!member) {
        alert('Anda harus login sebagai member untuk membayar dengan Saldo Wallet.');
        return;
      }
      const balance = member.balance || 0;
      if (balance < totalAmount) {
        alert(`Saldo Rengganis Wallet Anda tidak mencukupi.\nTagihan: Rp ${totalAmount.toLocaleString('id-ID')}\nSaldo Anda: Rp ${balance.toLocaleString('id-ID')}\nSilakan top-up saldo terlebih dahulu atau ganti metode pembayaran.`);
        return;
      }

      // Deduct balance in database and session
      await db.updateMemberBalance(member.id, -totalAmount);

      // Create paid order directly
      const createdOrder = await db.addOrder({
        customerName,
        customerPhone,
        fulfillmentType: fulfillment,
        deliveryAddress: fulfillment === 'delivery' ? address : '',
        deliveryZone: fulfillment === 'delivery' ? selectedZone?.name : '',
        shippingCost: netShippingCost,
        subtotal,
        totalAmount,
        notes,
        couponCode: appliedCoupon?.code || '',
        couponDiscount,
        shippingDiscountAmount: shippingDiscount,
        paymentMethod: 'wallet',
        paymentStatus: 'paid',
        items: [
          {
            id: 'item-' + Math.random().toString(36).substr(2, 9),
            productId: cart.product.id,
            productName: cart.product.name,
            productPrice: itemPrice,
            quantity: cart.quantity,
            subtotal: subtotal,
            freeQuantity: cart.freeQuantity || 0
          }
        ]
      });

      // Clear cart
      localStorage.removeItem('rengganis_active_cart');
      localStorage.removeItem('rengganis_pending_order');

      // Redirect directly to success
      router.push(`/order/sukses/${createdOrder.id}`);
      return;
    }

    // Normal QRIS Pending Order flow
    const pendingOrder = {
      customerName,
      customerPhone,
      fulfillmentType: fulfillment,
      deliveryAddress: fulfillment === 'delivery' ? address : '',
      deliveryZone: fulfillment === 'delivery' ? selectedZone?.name : '',
      shippingCost: netShippingCost,
      subtotal,
      totalAmount,
      notes,
      couponCode: appliedCoupon?.code || '',
      couponDiscount,
      shippingDiscountAmount: shippingDiscount,
      paymentMethod: 'qris',
      items: [
        {
          id: 'item-' + Math.random().toString(36).substr(2, 9),
          productId: cart.product.id,
          productName: cart.product.name,
          productPrice: itemPrice,
          quantity: cart.quantity,
          subtotal: subtotal,
          freeQuantity: cart.freeQuantity || 0
        }
      ]
    };

    localStorage.setItem('rengganis_pending_order', JSON.stringify(pendingOrder));
    router.push('/order/summary');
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
    <main className="min-h-screen bg-ivory py-6 px-4 pb-20">
      <div className="max-w-xl mx-auto bg-white rounded-3xl shadow-sm p-6 sm:p-8 border border-gray-100">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-serif font-bold text-primaryHover">Detail Pemesanan</h1>
          <Link href="/">
            <span className="text-sm text-gray-500 hover:text-primary transition-colors cursor-pointer">&larr; Beranda</span>
          </Link>
        </div>

        {/* Sticky Mini Order Summary Widget */}
        <div className="sticky top-2 z-40 bg-white border border-gray-100 rounded-2xl p-4 shadow-sm flex items-center gap-4 mb-8">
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
        
        <form onSubmit={handleNext}>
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
          
          <div className="mb-4">
            <label className="mb-3 block text-sm font-medium text-foreground">Mau diambil atau dikirim?</label>
            <div className="grid grid-cols-2 gap-4">
              <button 
                type="button"
                onClick={() => setFulfillment('delivery')}
                className={`py-3 rounded-xl border font-medium ${fulfillment === 'delivery' ? 'bg-primary text-ivory border-primary shadow-sm shadow-primary/20' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'} transition-all`}
              >
                🛵 Dikirim (Delivery)
              </button>
              <button 
                type="button"
                onClick={() => setFulfillment('pickup')}
                className={`py-3 rounded-xl border font-medium ${fulfillment === 'pickup' ? 'bg-primary text-ivory border-primary shadow-sm shadow-primary/20' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'} transition-all`}
              >
                🏪 Diambil (Pickup)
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

          {/* ADVANCED PROMO / COUPON ENGINE SECTION */}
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

          {/* Payment Method Selector (Member Only) */}
          {member && (
            <div className="mb-6 border border-gray-100 p-4 bg-gray-50 rounded-2xl animate-in fade-in duration-200">
              <label className="mb-3 block text-xs font-bold text-primary uppercase tracking-wider">Pilih Metode Pembayaran</label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('qris')}
                  className={`py-3 rounded-xl border text-xs font-bold transition-all ${
                    paymentMethod === 'qris'
                      ? 'bg-primary text-white border-primary shadow-sm'
                      : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  📱 Scan QRIS
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const balance = member.balance || 0;
                    const price = cart.pricePayable || (cart.product.promoType === 'discount' && cart.product.discountPrice ? cart.product.discountPrice : cart.product.price);
                    const sub = price * cart.quantity;
                    const ship = fulfillment === 'delivery' ? (selectedZone?.cost || 0) : 0;
                    
                    let couponDisc = 0;
                    if (appliedCoupon) {
                      couponDisc = appliedCoupon.discountType === 'percentage' ? (sub * appliedCoupon.discountValue) / 100 : appliedCoupon.discountValue;
                    }
                    
                    let shipDisc = 0;
                    if (fulfillment === 'delivery' && selectedZone && shippingConfig && shippingConfig.type !== 'none' && sub >= (shippingConfig.minPurchase || 0)) {
                      shipDisc = shippingConfig.type === 'percentage' ? (ship * shippingConfig.value) / 100 : Math.min(ship, shippingConfig.value);
                    }
                    
                    const tot = Math.max(0, sub - couponDisc + Math.max(0, ship - shipDisc));
                    if (balance < tot) {
                      alert(`Saldo Wallet kurang (Saldo: Rp ${balance.toLocaleString('id-ID')}, Tagihan: Rp ${tot.toLocaleString('id-ID')}). Silakan top-up terlebih dahulu di riwayat order.`);
                      return;
                    }
                    setPaymentMethod('wallet');
                  }}
                  className={`py-3 rounded-xl border text-xs font-bold transition-all ${
                    paymentMethod === 'wallet'
                      ? 'bg-primary text-white border-primary shadow-sm'
                      : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  💳 Rengganis Wallet
                </button>
              </div>
              <div className="mt-3 flex justify-between items-center text-xs text-gray-500 font-medium px-1">
                <span>Saldo Wallet Anda:</span>
                <span className="font-bold text-primary">Rp {(member.balance || 0).toLocaleString('id-ID')}</span>
              </div>
            </div>
          )}

          {/* Checkout pricing summary */}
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

          <div className="mt-8">
            <Button fullWidth type="submit">
              {paymentMethod === 'wallet' ? 'Bayar Sekarang & Selesaikan Order' : 'Lanjut ke Pembayaran ➔'}
            </Button>
          </div>
        </form>
      </div>
    </main>
  );
}

