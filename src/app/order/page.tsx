'use client';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { db, supabase, Product, ShippingZone, Member, ShippingDiscountConfig } from '@/lib/db';
import Link from 'next/link';
import Image from 'next/image';
import PaymentSheet from '@/components/PaymentSheet';
import { calculateDistance, calculateDeliveryCost } from '@/lib/haversine';
import { COVERAGE_CITIES } from '@/lib/coverageAreas';
import dynamic from 'next/dynamic';

const DeliveryMap = dynamic(() => import('@/components/DeliveryMap'), { ssr: false });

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
  
  // Distance-based Delivery States
  const [deliveryConfig, setDeliveryConfig] = useState<any>(null);
  const [selectedCity, setSelectedCity] = useState<string>('');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('');
  const [selectedVillage, setSelectedVillage] = useState<string>('');
  const [villages, setVillages] = useState<any[]>([]);
  const [loadingVillages, setLoadingVillages] = useState(false);
  const [customerLat, setCustomerLat] = useState<number | null>(null);
  const [customerLng, setCustomerLng] = useState<number | null>(null);
  const [deliveryDistanceKm, setDeliveryDistanceKm] = useState<number | null>(null);
  const [apiFailed, setApiFailed] = useState<boolean>(false);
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

  // Effortless Member Sign-Up States
  const [memberCheckStatus, setMemberCheckStatus] = useState<'idle' | 'checking' | 'found' | 'not_found'>('idle');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('rengganis123');
  const [agreeToSignup, setAgreeToSignup] = useState(true);
  const [signupError, setSignupError] = useState<string | null>(null);
  const phoneCheckTimer = useRef<NodeJS.Timeout | null>(null);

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
      const config = await db.getDeliveryConfig();
      setDeliveryConfig(config);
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
          setMemberCheckStatus('found');
        } else {
          setMember(activeMember);
          setCustomerName(activeMember.name);
          setCustomerPhone(activeMember.phone);
          setMemberCheckStatus('found');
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

    // Cleanup debounce timer
    return () => {
      if (phoneCheckTimer.current) clearTimeout(phoneCheckTimer.current);
    };
  }, []);

  // Fetch villages when district changes
  useEffect(() => {
    if (!selectedDistrict) {
      setVillages([]);
      setSelectedVillage('');
      return;
    }
    const fetchVillages = async () => {
      setLoadingVillages(true);
      setApiFailed(false);
      try {
        const res = await fetch(`https://www.emsifa.com/api-wilayah-indonesia/api/villages/${selectedDistrict}.json`);
        if (res.ok) {
          const data = await res.json();
          const formatted = data.map((v: any) => ({
            id: v.id,
            name: v.name.replace(/\w\S*/g, (txt: string) => txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase())
          }));
          setVillages(formatted);
          if (formatted.length > 0) {
            setSelectedVillage(formatted[0].name);
          }
        } else {
          setApiFailed(true);
          setSelectedVillage('');
        }
      } catch (err) {
        console.error('Error fetching villages:', err);
        setApiFailed(true);
        setSelectedVillage('');
      } finally {
        setLoadingVillages(false);
      }
    };
    fetchVillages();
  }, [selectedDistrict]);

  // Auto-focus map when village is selected
  useEffect(() => {
    if (selectedCity && selectedDistrict && selectedVillage && selectedCity !== 'other') {
      const cityName = COVERAGE_CITIES.find(c => c.id === selectedCity)?.name || '';
      const districtObj = COVERAGE_CITIES.find(c => c.id === selectedCity)?.districts.find(d => d.id === selectedDistrict);
      const districtName = districtObj?.name || '';
      
      const query = `${selectedVillage}, ${districtName}, ${cityName}, Jawa Timur, Indonesia`;
      
      const timer = setTimeout(async () => {
        try {
          const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1`;
          const res = await fetch(url, {
            headers: {
              'User-Agent': 'DawetRengganisApp/1.0'
            }
          });
          const data = await res.json();
          if (data && data.length > 0) {
            const lat = parseFloat(data[0].lat);
            const lng = parseFloat(data[0].lon);
            setCustomerLat(lat);
            setCustomerLng(lng);
          }
        } catch (err) {
          console.error('Error auto-geocoding village:', err);
        }
      }, 500); // 500ms debounce to prevent hitting rate limits during selection transitions

      return () => clearTimeout(timer);
    }
  }, [selectedCity, selectedDistrict, selectedVillage]);

  // Recalculate distance when customer coordinates change
  useEffect(() => {
    if (customerLat !== null && customerLng !== null && deliveryConfig) {
      const distance = calculateDistance(deliveryConfig.storeLat, deliveryConfig.storeLng, customerLat, customerLng);
      setDeliveryDistanceKm(distance);
    } else {
      setDeliveryDistanceKm(null);
    }
  }, [customerLat, customerLng, deliveryConfig]);

  // Debounced phone number member auto-check
  const handlePhoneChange = useCallback((value: string) => {
    setCustomerPhone(value);
    
    // Clear previous timer
    if (phoneCheckTimer.current) clearTimeout(phoneCheckTimer.current);
    
    const cleanPhone = value.replace(/[^0-9]/g, '');
    if (cleanPhone.length < 9) {
      setMemberCheckStatus('idle');
      return;
    }

    setMemberCheckStatus('checking');
    phoneCheckTimer.current = setTimeout(async () => {
      try {
        const members = await db.getMembers();
        const found = members.find(m => m.phone === value || m.phone === cleanPhone);
        if (found) {
          setMember(found);
          db.setCurrentMember(found);
          setCustomerName(found.name);
          setMemberCheckStatus('found');
          setSignupError(null);
        } else {
          // Only reset member if it was auto-detected (not pre-logged in)
          if (memberCheckStatus !== 'found' || !member) {
            setMemberCheckStatus('not_found');
          }
        }
      } catch (err) {
        console.error('[Member Check Error]', err);
        setMemberCheckStatus('not_found');
      }
    }, 800);
  }, [member, memberCheckStatus]);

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
  // Validate form before submission - must be member or agree to sign up
  const isFormValid = () => {
    if (!customerName.trim() || !customerPhone.trim()) return false;
    
    if (fulfillment === 'delivery') {
      const isCoveredCity = ['3578', '3515', '3525'].includes(selectedCity);
      if (!isCoveredCity) return false;
      if (!selectedDistrict || !selectedVillage || !address.trim()) return false;
      if (customerLat === null || customerLng === null || deliveryDistanceKm === null) return false;
      if (deliveryConfig && deliveryConfig.maxDistanceKm > 0 && deliveryDistanceKm > deliveryConfig.maxDistanceKm) return false;
    }

    // Must be a member or willing to sign up with valid email
    if (!member && (!agreeToSignup || !signupEmail.trim())) return false;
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
    if (fulfillment === 'delivery') {
      if (!selectedCity) { alert('Mohon pilih Kota/Kabupaten pengiriman.'); return; }
      const isCoveredCity = ['3578', '3515', '3525'].includes(selectedCity);
      if (!isCoveredCity) {
        alert('Maaf, pengiriman otomatis saat ini hanya melayani area Surabaya, Sidoarjo, dan Gresik.');
        return;
      }
      if (!selectedDistrict) { alert('Mohon pilih Kecamatan pengiriman.'); return; }
      if (!selectedVillage) { alert('Mohon pilih Kelurahan pengiriman.'); return; }
      if (!address.trim()) { alert('Mohon isi alamat pengiriman lengkap.'); return; }
      if (customerLat === null || customerLng === null || deliveryDistanceKm === null) {
        alert('Mohon tandai koordinat alamat Anda di peta dengan benar.');
        return;
      }
      if (deliveryConfig && deliveryConfig.maxDistanceKm > 0 && deliveryDistanceKm > deliveryConfig.maxDistanceKm) {
        alert(`Maaf, jarak pengiriman Anda (${deliveryDistanceKm.toFixed(1)} km) melebihi batas jangkauan maksimal kedai (${deliveryConfig.maxDistanceKm} km). Silakan pesan manual melalui WhatsApp.`);
        return;
      }
    }
    
    setIsSubmitting(true);
    setSignupError(null);

    // ── Effortless Auto Sign-Up: Create member account if user is not a member ──
    let activeMember = member;
    if (!activeMember && agreeToSignup && signupEmail.trim()) {
      try {
        // 1. Check uniqueness
        const existingMembers = await db.getMembers();
        const alreadyExists = existingMembers.find(m => m.phone === customerPhone || m.email === signupEmail);
        if (alreadyExists) {
          // Phone already registered but wasn't auto-detected — just login
          activeMember = alreadyExists;
          db.setCurrentMember(alreadyExists);
          setMember(alreadyExists);
          setMemberCheckStatus('found');
        } else {
          // 2. Supabase Auth sign-up
          const { data: authData, error: signupErr } = await supabase.auth.signUp({
            email: signupEmail,
            password: signupPassword,
          });

          if (signupErr) {
            setSignupError(signupErr.message);
            setIsSubmitting(false);
            return;
          }

          if (!authData.user) {
            setSignupError('Pendaftaran gagal. Silakan coba kembali.');
            setIsSubmitting(false);
            return;
          }

          // 3. Write to Supabase members table
          const { error: dbError } = await supabase
            .from('members')
            .insert({
              id: authData.user.id,
              name: customerName,
              phone: customerPhone,
              email: signupEmail,
              balance: 0
            });

          if (dbError) {
            setSignupError(dbError.message);
            setIsSubmitting(false);
            return;
          }

          // 4. Create local member object
          const newMember = {
            id: authData.user.id,
            name: customerName,
            phone: customerPhone,
            email: signupEmail,
            balance: 0,
            createdAt: new Date().toISOString()
          };

          // Save to localStorage fallback
          const updatedMembers = [...existingMembers, newMember];
          if (typeof window !== 'undefined') {
            localStorage.setItem('rengganis_members', JSON.stringify(updatedMembers));
          }
          
          db.setCurrentMember(newMember);
          activeMember = newMember as Member;
          setMember(newMember as Member);
          setMemberCheckStatus('found');
        }
      } catch (err: any) {
        setSignupError(err?.message || 'Gagal mendaftar member. Silakan coba lagi.');
        setIsSubmitting(false);
        return;
      }
    }

    // If still not a member and didn't agree to sign up, block
    if (!activeMember) {
      alert('Untuk melakukan pemesanan, kamu perlu terdaftar sebagai member Rengganis. Silakan centang persetujuan dan isi email.');
      setIsSubmitting(false);
      return;
    }
    const cityObj = COVERAGE_CITIES.find(c => c.id === selectedCity);
    const cityName = cityObj ? cityObj.name : '';
    const distObj = cityObj?.districts.find(d => d.id === selectedDistrict);
    const districtName = distObj ? distObj.name : '';
    const deliveryZoneText = fulfillment === 'delivery' ? `${cityName} - ${districtName} - ${selectedVillage}` : '';

    const shippingCost = fulfillment === 'delivery' && deliveryDistanceKm !== null && deliveryConfig
      ? calculateDeliveryCost(deliveryDistanceKm, deliveryConfig.costPerKm, deliveryConfig.minDeliveryCost)
      : 0;
    
    const subtotal = cart.reduce((sum, item) => {
      const price = item.pricePayable ?? (item.product.discountPrice ?? item.product.price);
      return sum + (price * item.quantity);
    }, 0);

    let couponDisc = 0;
    if (appliedCoupon) {
      couponDisc = appliedCoupon.discountType === 'percentage' ? (subtotal * appliedCoupon.discountValue) / 100 : appliedCoupon.discountValue;
    }

    let shipDisc = 0;
    if (fulfillment === 'delivery' && activeMember && shippingConfig && shippingConfig.type !== 'none') {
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
      if (!activeMember) { alert('Anda harus login sebagai member untuk membayar dengan Saldo Wallet.'); setIsSubmitting(false); return; }
      const balance = activeMember.balance || 0;
      if (balance < totalAmount) {
        alert(`Saldo Wallet kurang (Saldo: Rp ${balance.toLocaleString('id-ID')}, Tagihan: Rp ${totalAmount.toLocaleString('id-ID')}). Silakan top-up terlebih dahulu.`);
        setIsSubmitting(false);
        return;
      }

      await db.updateMemberBalance(activeMember.id, -totalAmount, `Pembelian pesanan`, 'purchase');
      const createdOrder = await db.addOrder({
        customerName, customerPhone, fulfillmentType: fulfillment,
        deliveryAddress: fulfillment === 'delivery' ? address : '',
        deliveryZone: deliveryZoneText,
        shippingCost: netShipping, subtotal, totalAmount, notes,
        couponCode: appliedCoupon?.code || '', couponDiscount: couponDisc,
        shippingDiscountAmount: shipDisc, paymentMethod: 'wallet', paymentStatus: 'paid',
        affiliateCode: affiliate?.code || undefined,
        affiliateChannel: channel || undefined,
        deliveryLat: fulfillment === 'delivery' && customerLat !== null ? customerLat : undefined,
        deliveryLng: fulfillment === 'delivery' && customerLng !== null ? customerLng : undefined,
        deliveryDistanceKm: fulfillment === 'delivery' && deliveryDistanceKm !== null ? deliveryDistanceKm : undefined,
        deliveryCity: fulfillment === 'delivery' ? cityName : undefined,
        deliveryDistrict: fulfillment === 'delivery' ? districtName : undefined,
        deliveryVillage: fulfillment === 'delivery' ? selectedVillage : undefined,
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

      // Record affiliate commission as pending initially
      if (affiliate) {
        const totalCups = cart.reduce((sum, item) => sum + item.quantity, 0);
        const commissionAmount = totalCups * 1500;
        await db.recordAffiliateCommission(affiliate.id, createdOrder.id, commissionAmount, 'pending', channel);
      }

      // Trigger new order push notification to Admin
      try {
        await fetch('/api/push/notify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'new_order',
            orderDetails: {
              id: createdOrder.id,
              orderNumber: createdOrder.orderNumber,
              customerName: customerName,
              totalAmount: totalAmount
            }
          })
        });
      } catch (err) {
        console.error('[Push Alert Admin Error]', err);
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
      deliveryZone: deliveryZoneText,
      shippingCost: netShipping, subtotal, totalAmount, notes,
      couponCode: appliedCoupon?.code || '', couponDiscount: couponDisc,
      shippingDiscountAmount: shipDisc, paymentMethod, paymentStatus: 'pending',
      affiliateCode: affiliate?.code || undefined,
      affiliateChannel: channel || undefined,
      deliveryLat: fulfillment === 'delivery' && customerLat !== null ? customerLat : undefined,
      deliveryLng: fulfillment === 'delivery' && customerLng !== null ? customerLng : undefined,
      deliveryDistanceKm: fulfillment === 'delivery' && deliveryDistanceKm !== null ? deliveryDistanceKm : undefined,
      deliveryCity: fulfillment === 'delivery' ? cityName : undefined,
      deliveryDistrict: fulfillment === 'delivery' ? districtName : undefined,
      deliveryVillage: fulfillment === 'delivery' ? selectedVillage : undefined,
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

    // Trigger new order push notification to Admin
    try {
      await fetch('/api/push/notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'new_order',
          orderDetails: {
            id: createdOrder.id,
            orderNumber: createdOrder.orderNumber,
            customerName: customerName,
            totalAmount: totalAmount
          }
        })
      });
    } catch (err) {
      console.error('[Push Alert Admin Error]', err);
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
  const subtotal = cart.reduce((sum, item) => {
    const price = item.pricePayable ?? (item.product.discountPrice ?? item.product.price);
    return sum + (price * item.quantity);
  }, 0);

  const isCoveredCity = ['3578', '3515', '3525'].includes(selectedCity);
  const shippingCost = fulfillment === 'delivery' && deliveryDistanceKm !== null && deliveryConfig && isCoveredCity
    ? calculateDeliveryCost(deliveryDistanceKm, deliveryConfig.costPerKm, deliveryConfig.minDeliveryCost)
    : 0;

  let couponDiscount = 0;
  if (appliedCoupon) {
    if (appliedCoupon.discountType === 'percentage') {
      couponDiscount = (subtotal * appliedCoupon.discountValue) / 100;
    } else {
      couponDiscount = appliedCoupon.discountValue;
    }
  }

  let shippingDiscount = 0;
  if (fulfillment === 'delivery' && member && shippingConfig && shippingConfig.type !== 'none') {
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

  const getWhatsAppManualOrderLink = () => {
    const cityObj = COVERAGE_CITIES.find(c => c.id === selectedCity);
    const cityName = cityObj ? cityObj.name : 'Lainnya';
    const distObj = cityObj?.districts.find(d => d.id === selectedDistrict);
    const districtName = distObj ? distObj.name : '';
    
    const waNum = deliveryConfig?.whatsappNumber || '6285231954540';
    const text = `Halo Admin Rengganis, saya ingin melakukan pemesanan manual karena alamat pengiriman saya di luar jangkauan pengiriman otomatis.

Detail Alamat:
- Nama: ${customerName}
- Telepon: ${customerPhone}
- Kota/Kab: ${cityName}
- Kecamatan: ${districtName}
- Kelurahan: ${selectedVillage}
- Alamat Lengkap: ${address}`;

    return `https://wa.me/${waNum}?text=${encodeURIComponent(text)}`;
  };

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
            onChange={(e) => handlePhoneChange(e.target.value)}
          />

          {/* Member Auto-Detection Status */}
          {memberCheckStatus === 'checking' && (
            <div className="mb-4 p-3 bg-gray-50 border border-gray-100 rounded-2xl flex items-center gap-2 animate-pulse">
              <span className="text-sm">🔍</span>
              <span className="text-xs text-gray-500 font-medium">Mengecek data member...</span>
            </div>
          )}

          {/* ✅ Member Found — Welcome Back */}
          {memberCheckStatus === 'found' && member && (
            <div className="mb-4 p-4 bg-emerald-50 border border-emerald-200 rounded-2xl animate-in fade-in slide-in-from-top-2 duration-300">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-lg">🎉</span>
                <span className="text-sm font-bold text-emerald-800">Selamat datang kembali, {member.name}!</span>
              </div>
              <p className="text-xs text-emerald-600 font-light">
                Kamu sudah terdaftar sebagai member Rengganis. Data profil otomatis terisi.
              </p>
              {member.balance !== undefined && member.balance > 0 && (
                <p className="text-xs text-emerald-700 font-semibold mt-1.5">
                  💳 Saldo Wallet: Rp {member.balance.toLocaleString('id-ID')}
                </p>
              )}
            </div>
          )}

          {/* 🆕 Not a Member — Inline Effortless Sign-Up Panel */}
          {memberCheckStatus === 'not_found' && !member && (
            <div className="mb-4 bg-gradient-to-br from-[#EAF4EE] to-[#F0F9F4] border-2 border-primary/20 rounded-2xl p-5 animate-in fade-in slide-in-from-top-4 duration-300 relative overflow-hidden">
              {/* Decorative accent */}
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary via-gold to-primary"></div>
              
              <div className="flex items-start gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                  <span className="text-lg">🥤</span>
                </div>
                <div>
                  <h4 className="text-sm font-bold text-[#04342C]">Daftar Member Gratis — Pantau Status Pesananmu!</h4>
                  <p className="text-xs text-gray-500 font-light mt-0.5 leading-relaxed">
                    Untuk melakukan pemesanan, kamu perlu mendaftar sebagai member Rengganis. Hanya butuh 1 langkah tambahan — isi email di bawah ini.
                  </p>
                </div>
              </div>

              {signupError && (
                <div className="bg-red-50 text-red-700 text-xs p-3 rounded-xl mb-3 border border-red-100 font-medium">
                  ⚠️ {signupError}
                </div>
              )}

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Alamat Email <span className="text-red-500">*</span></label>
                  <input
                    type="email"
                    placeholder="contoh@email.com"
                    value={signupEmail}
                    onChange={(e) => setSignupEmail(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-sm font-medium"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    Kata Sandi 
                    <span className="text-gray-400 font-normal ml-1">(default: rengganis123, bisa diubah nanti)</span>
                  </label>
                  <input
                    type="password"
                    placeholder="Minimal 6 karakter"
                    value={signupPassword}
                    onChange={(e) => setSignupPassword(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-sm font-medium"
                  />
                </div>
                <label className="flex items-start gap-2.5 cursor-pointer select-none pt-1">
                  <input
                    type="checkbox"
                    checked={agreeToSignup}
                    onChange={(e) => setAgreeToSignup(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary"
                  />
                  <span className="text-xs text-gray-600 leading-relaxed">
                    Saya setuju menjadi <strong className="text-[#04342C]">Member Rengganis</strong> dan mendapatkan akses untuk melacak status pesanan, promo eksklusif, serta loyalty stempel.
                  </span>
                </label>
              </div>

              {/* Benefits mini-list */}
              <div className="mt-4 pt-3 border-t border-primary/10 grid grid-cols-3 gap-2 text-center">
                <div className="p-2 rounded-xl bg-white/60">
                  <span className="text-base block mb-0.5">📦</span>
                  <span className="text-[10px] text-gray-500 font-medium block">Lacak Order</span>
                </div>
                <div className="p-2 rounded-xl bg-white/60">
                  <span className="text-base block mb-0.5">🎁</span>
                  <span className="text-[10px] text-gray-500 font-medium block">Promo Eksklusif</span>
                </div>
                <div className="p-2 rounded-xl bg-white/60">
                  <span className="text-base block mb-0.5">⭐</span>
                  <span className="text-[10px] text-gray-500 font-medium block">Loyalty Stempel</span>
                </div>
              </div>
            </div>
          )}
          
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
            <div className="mb-6 p-3.5 bg-[#EAF4EE] border-l-4 border-primary rounded-r-xl text-xs text-gray-600 font-light flex items-center gap-2 animate-in fade-in duration-200">
              🕐 {getDeliveryEstimation()}
            </div>
          )}
            {fulfillment === 'delivery' && (
            <div className="space-y-6 mb-8 animate-in fade-in slide-in-from-top-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="flex flex-col">
                  <label className="mb-2 text-sm font-medium text-foreground">Kota / Kabupaten</label>
                  <select 
                    className="px-4 py-3 rounded-lg border bg-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent border-gray-200 text-sm"
                    value={selectedCity}
                    onChange={(e) => {
                      setSelectedCity(e.target.value);
                      setSelectedDistrict('');
                      setSelectedVillage('');
                      setVillages([]);
                      setCustomerLat(null);
                      setCustomerLng(null);
                    }}
                    required
                  >
                    <option value="">Pilih Kota/Kab...</option>
                    <option value="3578">Kota Surabaya</option>
                    <option value="3515">Kabupaten Sidoarjo</option>
                    <option value="3525">Kabupaten Gresik</option>
                    <option value="other">Kota Lainnya (Luar Wilayah)</option>
                  </select>
                </div>

                <div className="flex flex-col">
                  <label className="mb-2 text-sm font-medium text-foreground">Kecamatan</label>
                  <select 
                    className="px-4 py-3 rounded-lg border bg-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent border-gray-200 text-sm disabled:bg-gray-50 disabled:text-gray-400"
                    value={selectedDistrict}
                    onChange={(e) => {
                      setSelectedDistrict(e.target.value);
                      setSelectedVillage('');
                      setCustomerLat(null);
                      setCustomerLng(null);
                    }}
                    disabled={!selectedCity || selectedCity === 'other'}
                    required
                  >
                    <option value="">Pilih Kecamatan...</option>
                    {selectedCity && selectedCity !== 'other' && COVERAGE_CITIES.find(c => c.id === selectedCity)?.districts.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col">
                  <label className="mb-2 text-sm font-medium text-foreground">
                    Kelurahan {loadingVillages && <span className="animate-pulse text-xs text-primary font-normal">(...)</span>}
                  </label>
                  {apiFailed || (!loadingVillages && selectedDistrict && villages.length === 0) ? (
                    <input
                      type="text"
                      placeholder="Ketik Kelurahan Anda..."
                      className="px-4 py-3 rounded-lg border bg-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent border-gray-200 text-sm"
                      value={selectedVillage}
                      onChange={(e) => setSelectedVillage(e.target.value)}
                      required
                    />
                  ) : (
                    <select 
                      className="px-4 py-3 rounded-lg border bg-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent border-gray-200 text-sm disabled:bg-gray-50 disabled:text-gray-400"
                      value={selectedVillage}
                      onChange={(e) => setSelectedVillage(e.target.value)}
                      disabled={!selectedDistrict || loadingVillages}
                      required
                    >
                      <option value="">Pilih Kelurahan...</option>
                      {villages.map((v) => (
                        <option key={v.id} value={v.name}>
                          {v.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              {selectedCity === 'other' ? (
                <div className="p-5 bg-amber-50 border border-amber-250 rounded-2xl flex flex-col items-center text-center gap-3 animate-in fade-in duration-200">
                  <span className="text-2xl">⚠️</span>
                  <div>
                    <h4 className="font-bold text-amber-900 text-sm">Alamat Anda di Luar Jangkauan</h4>
                    <p className="text-xs text-amber-700 font-light mt-1 max-w-sm">
                      Maaf, pengiriman otomatis saat ini hanya melayani area **Surabaya, Sidoarjo, dan Gresik**. Anda dapat memesan secara manual dengan menghubungi admin kami via WhatsApp.
                    </p>
                  </div>
                  <a
                    href={getWhatsAppManualOrderLink()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-2 bg-[#25D366] hover:bg-[#20ba5a] text-white font-bold text-xs px-5 py-2.5 rounded-xl transition-all shadow-md"
                  >
                    💬 Order Manual via WhatsApp
                  </a>
                </div>
              ) : (
                selectedCity && selectedDistrict && selectedVillage && (
                  <div className="space-y-4 animate-in fade-in duration-200">
                    <Input 
                      label="Alamat lengkap pengiriman" 
                      placeholder="Nama jalan, nomor rumah, RT/RW, detail blok/apartemen..." 
                      required 
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                    />

                    {/* Interactive Delivery Map */}
                    {deliveryConfig && (
                      <div className="space-y-3">
                        <label className="text-sm font-medium text-foreground block">Tandai Lokasi Anda di Peta</label>
                        <DeliveryMap 
                          storeLat={deliveryConfig.storeLat}
                          storeLng={deliveryConfig.storeLng}
                          customerLat={customerLat}
                          customerLng={customerLng}
                          onChange={(lat, lng) => {
                            setCustomerLat(lat);
                            setCustomerLng(lng);
                          }}
                          cityName={COVERAGE_CITIES.find(c => c.id === selectedCity)?.name}
                          districtName={COVERAGE_CITIES.find(c => c.id === selectedCity)?.districts.find(d => d.id === selectedDistrict)?.name}
                          villageName={selectedVillage}
                          defaultSearchQuery={
                            selectedVillage
                              ? `${selectedVillage}, ${
                                  COVERAGE_CITIES.find(c => c.id === selectedCity)?.districts.find(
                                    d => d.id === selectedDistrict
                                  )?.name || ''
                                }, ${COVERAGE_CITIES.find(c => c.id === selectedCity)?.name || ''}`
                              : ''
                          }
                        />

                        {/* Map Guidance Alert */}
                        <div className="p-3.5 bg-amber-50/75 border border-amber-200/40 rounded-2xl text-[11px] text-amber-800 font-light leading-relaxed flex items-start gap-2 animate-in fade-in duration-200">
                          <span className="text-sm mt-0.5">💡</span>
                          <div>
                            <strong>Petunjuk Pencarian Lokasi:</strong> Jika perumahan atau alamat Anda tidak ditemukan (karena data perumahan baru mungkin belum tercatat di peta OpenStreetMap), Anda cukup mencari menggunakan nama <strong>Kelurahan</strong> Anda (seperti <em>"{selectedVillage}"</em>), lalu geser pin merah 📍 di peta secara manual untuk menunjuk ke rumah Anda.
                          </div>
                        </div>

                        {/* Live Distance and Shipping Cost Badge */}
                        {deliveryDistanceKm !== null && (
                          <div className="p-4 bg-[#EAF4EE] border border-primary/10 rounded-2xl flex flex-col sm:flex-row justify-between sm:items-center gap-3 animate-in fade-in duration-200">
                            <div>
                              <p className="text-xs text-gray-500 font-light">Estimasi Jarak Pengiriman:</p>
                              <p className="font-extrabold text-primary text-base mt-0.5">
                                📍 {deliveryDistanceKm.toFixed(1)} km dari kedai
                              </p>
                            </div>
                            
                            <div className="sm:text-right">
                              <p className="text-xs text-gray-500 font-light">Ongkos Kirim:</p>
                              <p className="font-extrabold text-[#D4AF37] text-base mt-0.5">
                                Rp {shippingCost.toLocaleString('id-ID')}
                              </p>
                            </div>
                          </div>
                        )}

                        {/* Distance Exceeds Limit Warning */}
                        {deliveryDistanceKm !== null && deliveryConfig.maxDistanceKm > 0 && deliveryDistanceKm > deliveryConfig.maxDistanceKm && (
                          <div className="p-4 bg-red-50 border border-red-200 rounded-2xl flex flex-col items-center text-center gap-2 animate-in fade-in duration-200">
                            <span className="text-xl">🚨</span>
                            <div>
                              <h4 className="font-bold text-red-900 text-xs">Jarak Terlalu Jauh</h4>
                              <p className="text-[10px] text-red-700 font-light mt-0.5 max-w-sm">
                                Alamat Anda berjarak **{deliveryDistanceKm.toFixed(1)} km**, melebihi jangkauan maksimal pengiriman otomatis kami yaitu **{deliveryConfig.maxDistanceKm} km**. Silakan pesan manual melalui WhatsApp admin.
                              </p>
                            </div>
                            <a
                              href={getWhatsAppManualOrderLink()}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-1 inline-flex items-center gap-2 bg-[#25D366] hover:bg-[#20ba5a] text-white font-bold text-[10px] px-4 py-2 rounded-lg transition-all shadow-sm"
                            >
                              💬 Hubungi WhatsApp Admin
                            </a>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )
              )}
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
            {fulfillment === 'delivery' && (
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
