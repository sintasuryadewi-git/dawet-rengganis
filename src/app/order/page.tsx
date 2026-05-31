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

interface CartItem {
  product: Product;
  quantity: number;
  freeQuantity?: number;
  pricePayable?: number;
}

export default function OrderForm() {
  const router = useRouter();
  const [cart, setCart] = useState<CartItem[]>([]);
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

  // Payment Sheet State
  const [showPaymentSheet, setShowPaymentSheet] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Products List & Accordion Widget States
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [isProductSelectorOpen, setIsProductSelectorOpen] = useState(false);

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

    // Load active cart array
    if (typeof window !== 'undefined') {
      const storedCart = localStorage.getItem('rengganis_active_cart');
      if (storedCart) {
        try {
          const parsedCart = JSON.parse(storedCart);
          const cartArray = Array.isArray(parsedCart) ? parsedCart : [parsedCart];
          setCart(cartArray);
          
          // Auto prefill active coupon from slider banner click
          const activeCoupon = localStorage.getItem('rengganis_active_coupon');
          if (activeCoupon) {
            setCouponCode(activeCoupon);
            handleAutoApplyCoupon(activeCoupon, cartArray);
          }
        } catch (e) {
          // fallback
        }
      }
    }

    const loadProductsData = async () => {
      try {
        const products = await db.getProducts();
        setAllProducts(products.filter(p => p.isAvailable));
      } catch (err) {
        console.error('Gagal memuat daftar produk tambahan:', err);
      }
    };
    loadProductsData();
  }, []);

  const handleAutoApplyCoupon = async (code: string, currentCart: CartItem[]) => {
    if (!currentCart || currentCart.length === 0) return;
    const coupons = await db.getCoupons();
    const found = coupons.find(c => c.code.toUpperCase() === code.toUpperCase() && c.isActive);
    if (found) {
      const subtotal = currentCart.reduce((sum, item) => {
        const price = item.pricePayable ?? (item.product.discountPrice ?? item.product.price);
        return sum + (price * item.quantity);
      }, 0);

      if (!found.minPurchase || subtotal >= found.minPurchase) {
        setAppliedCoupon(found);
        setCouponSuccess(`Kupon "${found.code}" berhasil diterapkan secara otomatis!`);
        setCouponError(null);
      }
    }
  };

  const handleApplyCoupon = async () => {
    if (!cart || cart.length === 0) return;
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

    const subtotal = cart.reduce((sum, item) => {
      const price = item.pricePayable ?? (item.product.discountPrice ?? item.product.price);
      return sum + (price * item.quantity);
    }, 0);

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

  const recalculateCart = (productId: string, newQty: number) => {
    if (cart.length === 0) return;
    
    let updatedCart: CartItem[] = [];
    if (newQty <= 0) {
      updatedCart = cart.filter(item => item.product.id !== productId);
    } else {
      updatedCart = cart.map(item => {
        if (item.product.id === productId) {
          const prod = item.product;
          const isBuyGet = prod.promoType === 'buy_get' && prod.buyQty && prod.getFreeQty;
          const freeQty = isBuyGet ? Math.floor(newQty / prod.buyQty!) * prod.getFreeQty! : 0;
          const itemPrice = item.pricePayable || (prod.promoType === 'discount' && prod.discountPrice ? prod.discountPrice : prod.price);
          
          return {
            ...item,
            quantity: newQty,
            freeQuantity: freeQty,
            pricePayable: itemPrice
          };
        }
        return item;
      });
    }

    setCart(updatedCart);
    
    if (updatedCart.length > 0) {
      localStorage.setItem('rengganis_active_cart', JSON.stringify(updatedCart));
    } else {
      localStorage.removeItem('rengganis_active_cart');
    }
    window.dispatchEvent(new Event('rengganis_cart_updated'));

    // Revalidate coupon
    if (appliedCoupon && appliedCoupon.minPurchase) {
      const newSubtotal = updatedCart.reduce((sum, item) => {
        const price = item.pricePayable ?? (item.product.discountPrice ?? item.product.price);
        return sum + (price * item.quantity);
      }, 0);

      if (newSubtotal < appliedCoupon.minPurchase) {
        setAppliedCoupon(null);
        setCouponSuccess(null);
        setCouponError(`Kupon dinonaktifkan karena subtotal kurang dari minimal pembelian Rp ${appliedCoupon.minPurchase.toLocaleString('id-ID')}`);
      }
    }
  };

  const handleAddProductToCart = (prod: Product) => {
    const existingIndex = cart.findIndex(item => item.product.id === prod.id);
    let updatedCart: CartItem[] = [];
    
    if (existingIndex !== -1) {
      // Increment quantity
      const newQty = cart[existingIndex].quantity + 1;
      const maxStock = prod.stock !== undefined ? prod.stock : 99;
      if (newQty > maxStock) {
        alert(`Maaf, stok harian maksimal adalah ${maxStock} cup.`);
        return;
      }
      
      updatedCart = cart.map((item, idx) => {
        if (idx === existingIndex) {
          const isBuyGet = prod.promoType === 'buy_get' && prod.buyQty && prod.getFreeQty;
          const freeQty = isBuyGet ? Math.floor(newQty / prod.buyQty!) * prod.getFreeQty! : 0;
          const itemPrice = prod.promoType === 'discount' && prod.discountPrice ? prod.discountPrice : prod.price;
          return {
            ...item,
            quantity: newQty,
            freeQuantity: freeQty,
            pricePayable: itemPrice
          };
        }
        return item;
      });
    } else {
      // Add new item
      const isBuyGet = prod.promoType === 'buy_get' && prod.buyQty && prod.getFreeQty;
      const freeQty = isBuyGet ? Math.floor(1 / prod.buyQty!) * prod.getFreeQty! : 0;
      const itemPrice = prod.promoType === 'discount' && prod.discountPrice ? prod.discountPrice : prod.price;
      
      const newItem: CartItem = {
        product: prod,
        quantity: 1,
        freeQuantity: freeQty,
        pricePayable: itemPrice
      };
      updatedCart = [...cart, newItem];
    }
    
    setCart(updatedCart);
    localStorage.setItem('rengganis_active_cart', JSON.stringify(updatedCart));
    window.dispatchEvent(new Event('rengganis_cart_updated'));
    
    // Revalidate coupon
    if (appliedCoupon && appliedCoupon.minPurchase) {
      const newSubtotal = updatedCart.reduce((sum, item) => {
        const price = item.pricePayable ?? (item.product.discountPrice ?? item.product.price);
        return sum + (price * item.quantity);
      }, 0);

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

  // Validate form before submission - proof is no longer required on checkout page!
  const isFormValid = () => {
    if (!customerName.trim() || !customerPhone.trim()) return false;
    if (fulfillment === 'delivery' && (!address.trim() || !zoneId)) return false;
    return true;
  };

  const handleSubmitOrder = async () => {
    if (cart.length === 0 || isSubmitting) return;
    
    // Validate required fields
    if (!customerName.trim()) { alert('Mohon isi nama kamu.'); return; }
    if (!customerPhone.trim()) { alert('Mohon isi nomor WhatsApp.'); return; }
    const cleanPhone = customerPhone.replace(/[^0-9]/g, '');
    if (cleanPhone.length < 9) {
      alert('Mohon masukkan nomor WhatsApp yang valid (minimal 9 digit angka untuk kelancaran konfirmasi via WA).');
      return;
    }
    if (fulfillment === 'delivery' && !address.trim()) { alert('Mohon isi alamat pengiriman.'); return; }
    
    setIsSubmitting(true);

    const selectedZone = zones.find(z => z.id === zoneId);
    const shippingCost = fulfillment === 'delivery' ? (selectedZone?.cost || 0) : 0;
    
    const subtotal = cart.reduce((sum, item) => {
      const price = item.pricePayable ?? (item.product.discountPrice ?? item.product.price);
      return sum + (price * item.quantity);
    }, 0);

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

    // Check affiliate referral at checkout
    let affiliate = null;
    let channel = 'other';
    
    // 1. Check coupon code first
    if (appliedCoupon) {
      affiliate = await db.getAffiliateByCoupon(appliedCoupon.code);
      channel = 'coupon';
    }
    
    // 2. Check referral cookie if no coupon affiliate was found
    if (!affiliate) {
      const getCookie = (name: string): string | null => {
        if (typeof document === 'undefined') return null;
        const value = `; ${document.cookie}`;
        const parts = value.split(`; ${name}=`);
        if (parts.length === 2) return parts.pop()?.split(';').shift() || null;
        return null;
      };
      
      const affCode = getCookie('rengganis_aff_code');
      const affChan = getCookie('rengganis_aff_chan') || 'other';
      if (affCode) {
        affiliate = await db.getAffiliateByCode(affCode);
        channel = affChan;
      }
    }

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
        affiliateCode: affiliate?.code || undefined,
        affiliateChannel: channel || undefined,
        items: cart.map(item => {
          const itemPrice = item.pricePayable ?? (item.product.discountPrice ?? item.product.price);
          return {
            id: 'item-' + Math.random().toString(36).substr(2, 9),
            productId: item.product.id, productName: item.product.name,
            productPrice: itemPrice, quantity: item.quantity, subtotal: itemPrice * item.quantity,
            freeQuantity: item.freeQuantity || 0
          };
        })
      });

      // Record affiliate commission paid instantly if referred
      if (affiliate) {
        const totalCups = cart.reduce((sum, item) => sum + item.quantity, 0);
        const commissionAmount = totalCups * 1500;
        await db.recordAffiliateCommission(affiliate.id, createdOrder.id, commissionAmount, 'paid', channel);
      }

      localStorage.removeItem('rengganis_active_cart');
      localStorage.removeItem('rengganis_pending_order');
      localStorage.removeItem('rengganis_active_coupon');
      window.dispatchEvent(new Event('rengganis_cart_updated'));
      router.push(`/order/sukses/${createdOrder.id}`);
      return;
    }

    // QRIS/Transfer payment path — creates pending order WITHOUT receipt file now!
    const createdOrder = await db.addOrder({
      customerName, customerPhone, fulfillmentType: fulfillment,
      deliveryAddress: fulfillment === 'delivery' ? address : '',
      deliveryZone: fulfillment === 'delivery' ? selectedZone?.name : '',
      shippingCost: netShipping, subtotal, totalAmount, notes,
      couponCode: appliedCoupon?.code || '', couponDiscount: couponDisc,
      shippingDiscountAmount: shipDisc, paymentMethod, paymentStatus: 'pending',
      affiliateCode: affiliate?.code || undefined,
      affiliateChannel: channel || undefined,
      items: cart.map(item => {
        const itemPrice = item.pricePayable ?? (item.product.discountPrice ?? item.product.price);
        return {
          id: 'item-' + Math.random().toString(36).substr(2, 9),
          productId: item.product.id, productName: item.product.name,
          productPrice: itemPrice, quantity: item.quantity, subtotal: itemPrice * item.quantity,
          freeQuantity: item.freeQuantity || 0
        };
      })
    });

    // Record pending affiliate commission if referred
    if (affiliate) {
      const totalCups = cart.reduce((sum, item) => sum + item.quantity, 0);
      const commissionAmount = totalCups * 1500;
      await db.recordAffiliateCommission(affiliate.id, createdOrder.id, commissionAmount, 'pending', channel);
    }

    localStorage.removeItem('rengganis_active_cart');
    localStorage.removeItem('rengganis_pending_order');
    localStorage.removeItem('rengganis_active_coupon');
    window.dispatchEvent(new Event('rengganis_cart_updated'));
    setIsSubmitting(false);
    
    // Redirect directly to the success page which acts as the upload wizard
    router.push(`/order/sukses/${createdOrder.id}`);
  };

  if (cart.length === 0) {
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
  const subtotal = cart.reduce((sum, item) => {
    const price = item.pricePayable ?? (item.product.discountPrice ?? item.product.price);
    return sum + (price * item.quantity);
  }, 0);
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

        {/* Multi-Item Order Summary Widget */}
        <div className="mb-8 space-y-3">
          <h3 className="text-xs font-bold text-primary uppercase tracking-wider">Ringkasan Belanja ({cart.length} Menu)</h3>
          <div className="space-y-3">
            {cart.map((item) => {
              const itemPrice = item.pricePayable ?? (item.product.discountPrice ?? item.product.price);
              return (
                <div key={item.product.id} className="bg-white border border-gray-100 rounded-2xl p-3 shadow-sm flex items-center gap-4">
                  <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-gray-100 border shrink-0">
                    {item.product.imageUrl ? (
                      <Image 
                        src={item.product.imageUrl} 
                        alt={item.product.name} 
                        fill 
                        className="object-cover" 
                        unoptimized
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gray-200 text-[10px] text-gray-400">No Image</div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-primary truncate text-xs">
                      {item.product.name.replace('Dawet Rengganis ', '')}
                    </p>
                    <div className="flex flex-col gap-0.5 mt-0.5">
                      <span className="text-[10px] text-gray-400">
                        Rp {itemPrice.toLocaleString('id-ID')} × {item.quantity} cup
                      </span>
                      {item.freeQuantity && item.freeQuantity > 0 ? (
                        <span className="text-[9px] bg-emerald-50 text-emerald-800 border border-emerald-200 px-1.5 py-0.5 rounded-md font-bold inline-block w-fit">
                          🎁 Bonus: +{item.freeQuantity} Cup Gratis!
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 bg-gray-50 border border-gray-100 rounded-full p-1 shrink-0">
                    <button 
                      type="button"
                      className="w-6 h-6 rounded-full bg-white border border-gray-200 flex items-center justify-center font-bold text-xs hover:bg-gray-100 transition-colors"
                      onClick={() => recalculateCart(item.product.id, item.quantity - 1)}
                    >
                      -
                    </button>
                    <span className="font-semibold text-xs w-4 text-center text-primary">{item.quantity}</span>
                    <button 
                      type="button"
                      className="w-6 h-6 rounded-full bg-white border border-gray-200 flex items-center justify-center font-bold text-xs hover:bg-gray-100 transition-colors"
                      onClick={() => {
                        const maxStock = item.product.stock !== undefined ? item.product.stock : 99;
                        if (item.quantity < maxStock) {
                          recalculateCart(item.product.id, item.quantity + 1);
                        } else {
                          alert(`Maaf, stok harian maksimal adalah ${maxStock} cup.`);
                        }
                      }}
                    >
                      +
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* "➕ Tambah Menu Lainnya" Widget */}
        <div className="mb-8 border border-dashed border-primary/20 rounded-3xl p-4 bg-gray-50/50">
          <button
            type="button"
            onClick={() => setIsProductSelectorOpen(!isProductSelectorOpen)}
            className="w-full py-3 bg-[#EAF4EE] hover:bg-[#DDF0E4] active:scale-[0.98] text-primary hover:text-primaryHover font-bold text-xs rounded-2xl transition-all flex items-center justify-center gap-2 border border-primary/10 shadow-sm"
          >
            {isProductSelectorOpen ? '➖ Sembunyikan Menu Lainnya' : '➕ Tambah Menu Lainnya'}
          </button>
          
          {isProductSelectorOpen && (
            <div className="mt-4 space-y-3 max-h-[320px] overflow-y-auto pr-1 animate-in fade-in slide-in-from-top-4 duration-300">
              {allProducts.length === 0 ? (
                <p className="text-[11px] text-gray-400 font-light text-center py-4">Memuat daftar produk tambahan...</p>
              ) : (
                <div className="grid grid-cols-1 gap-2.5">
                  {allProducts.map((prod) => {
                    const existingItem = cart.find(item => item.product.id === prod.id);
                    const qtyInCart = existingItem ? existingItem.quantity : 0;
                    const displayPrice = prod.promoType === 'discount' && prod.discountPrice ? prod.discountPrice : prod.price;
                    const originalPrice = prod.price;
                    
                    return (
                      <div key={prod.id} className="bg-white rounded-2xl p-2.5 border border-gray-150/70 hover:border-primary/20 transition-all flex items-center gap-3 relative shadow-xs group">
                        <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-gray-50 border shrink-0">
                          {prod.imageUrl ? (
                            <Image 
                              src={prod.imageUrl} 
                              alt={prod.name} 
                              fill 
                              className="object-cover group-hover:scale-105 transition-all duration-300"
                              unoptimized
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center bg-gray-200 text-[10px] text-gray-400">No Image</div>
                          )}
                        </div>
                        
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-primary text-xs truncate">
                            {prod.name.replace('Dawet Rengganis ', '')}
                          </p>
                          <p className="text-[10px] text-gray-400 font-light truncate mt-0.5">
                            {prod.description || prod.tagline}
                          </p>
                          
                          <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                            <span className="text-xs font-mono font-bold text-primary">
                              Rp {displayPrice.toLocaleString('id-ID')}
                            </span>
                            {prod.promoType === 'discount' && prod.discountPrice && (
                              <span className="text-[9px] font-mono text-gray-400 line-through">
                                Rp {originalPrice.toLocaleString('id-ID')}
                              </span>
                            )}
                            {prod.promoType === 'buy_get' && prod.buyQty && prod.getFreeQty && (
                              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                                Beli {prod.buyQty} Gratis {prod.getFreeQty}
                              </span>
                            )}
                          </div>
                        </div>
                        
                        <div className="shrink-0 flex items-center gap-1.5">
                          {qtyInCart > 0 && (
                            <span className="text-[10px] bg-primary/10 text-primary border border-primary/20 px-2 py-0.5 rounded-full font-bold">
                              {qtyInCart} cup
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => handleAddProductToCart(prod)}
                            className="h-8 px-3 bg-[#04342C] hover:bg-[#03251F] active:scale-95 text-[#F3C477] font-bold text-xs rounded-xl transition-all shadow-sm flex items-center gap-1"
                          >
                            <span>+</span> Tambah
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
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

          {/* Checkout Pricing Summary */}
          <div className="bg-gray-50 rounded-2xl p-5 border border-gray-100 space-y-2 mb-6">
            <div className="flex justify-between items-center text-xs text-gray-500 font-light">
              <span>Subtotal Pesanan:</span>
              <span className="font-semibold text-gray-700">
                Rp {subtotal.toLocaleString('id-ID')}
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
                  <span>{paymentMethod === 'wallet' ? '💳' : '🛍️'}</span>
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
