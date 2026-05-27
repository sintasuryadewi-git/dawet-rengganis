'use client';
import { ProductCard } from '@/components/ProductCard';
import { useEffect, useState, useRef } from 'react';
import { db, Product, Member, BrandingSettings, PromoBanner } from '@/lib/db';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';

interface CartItem {
  product: Product;
  quantity: number;
  freeQuantity?: number;
  pricePayable?: number;
}

export default function Home() {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [member, setMember] = useState<Member | null>(null);
  const [branding, setBranding] = useState<BrandingSettings>({
    logoText: 'Dawet Rengganis',
    logoLetter: 'R',
    address: 'Jl Bratang Gede No.30, Surabaya',
    hours: '08.00 - 21.00'
  });
  const [promoBanners, setPromoBanners] = useState<PromoBanner[]>([]);
  
  // Toast & Coupon states
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Slider State
  const [activeSlide, setActiveSlide] = useState(0);
  const slideTimer = useRef<NodeJS.Timeout | null>(null);

  // Event Tabs State
  const [activeTab, setActiveTab] = useState<'wedding' | 'corporate' | 'rider'>('wedding');

  // Floating Cart Bar State (Array of CartItem)
  const [activeCart, setActiveCart] = useState<CartItem[]>([]);
  const [cartVisible, setCartVisible] = useState(false);

  useEffect(() => {
    const loadCart = () => {
      try {
        const raw = localStorage.getItem('rengganis_active_cart');
        if (raw) {
          const parsed = JSON.parse(raw);
          const cartArray = Array.isArray(parsed) ? parsed : [parsed];
          setActiveCart(cartArray);
          
          if (cartArray.length > 0) {
            setTimeout(() => setCartVisible(true), 50);
          } else {
            setCartVisible(false);
          }
        } else {
          setCartVisible(false);
          setTimeout(() => setActiveCart([]), 300);
        }
      } catch {
        setActiveCart([]);
        setCartVisible(false);
      }
    };

    loadCart();

    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'rengganis_active_cart') {
        loadCart();
      }
    };

    window.addEventListener('storage', handleStorage);

    const handleCustomStorage = () => loadCart();
    window.addEventListener('rengganis_cart_updated', handleCustomStorage);

    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('rengganis_cart_updated', handleCustomStorage);
    };
  }, []);

  useEffect(() => {
    const load = async () => {
      // Direct load to guarantee instantaneous performance
      const [allProducts, allBanners] = await Promise.all([
        db.getProducts(),
        db.getPromoBanners()
      ]);
      setProducts(allProducts);
      setPromoBanners(allBanners);
      setMember(db.getCurrentMember());
      const brand = db.getBranding();
      if (brand) setBranding(brand);
    };
    load();

    const handleProductsSynced = (e: Event) => {
      const customEvent = e as CustomEvent<Product[]>;
      if (customEvent.detail) {
        setProducts(customEvent.detail);
      }
    };
    
    if (typeof window !== 'undefined') {
      window.addEventListener('rengganis_products_synced', handleProductsSynced);
    }
    
    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('rengganis_products_synced', handleProductsSynced);
      }
    };
  }, []);

  useEffect(() => {
    if (promoBanners.length > 0) {
      startSlideTimer();
    }
    return () => stopSlideTimer();
  }, [promoBanners]);

  const startSlideTimer = () => {
    stopSlideTimer();
    if (promoBanners.length === 0) return;
    slideTimer.current = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % promoBanners.length);
    }, 5000);
  };

  const stopSlideTimer = () => {
    if (slideTimer.current) clearInterval(slideTimer.current);
  };

  const handleNextSlide = () => {
    startSlideTimer();
    if (promoBanners.length === 0) return;
    setActiveSlide((prev) => (prev + 1) % promoBanners.length);
  };

  const handlePrevSlide = () => {
    startSlideTimer();
    if (promoBanners.length === 0) return;
    setActiveSlide((prev) => (prev - 1 + promoBanners.length) % promoBanners.length);
  };

  const handleLogout = () => {
    db.setCurrentMember(null);
    setMember(null);
  };

  const handleBannerClick = (couponCode?: string) => {
    if (!couponCode) return;
    localStorage.setItem('rengganis_active_coupon', couponCode);
    setToastMessage(`🎉 Kupon "${couponCode}" berhasil diklaim secara otomatis! Diskon akan langsung terpotong saat kamu checkout.`);
    
    setTimeout(() => {
      const el = document.getElementById('katalog-menu');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }, 800);

    setTimeout(() => {
      setToastMessage(null);
    }, 5000);
  };

  const getWhatsAppLink = () => {
    const phone = '6285231954540';
    let text = '';
    
    if (activeTab === 'wedding') {
      text = 'Halo Admin Rengganis, saya ingin bertanya dan melakukan booking Paket Wedding/Akad/Lamaran/Siraman untuk acara saya.';
    } else if (activeTab === 'corporate') {
      text = 'Halo Admin Rengganis, saya tertarik untuk memesan Paket Dawet Rengganis untuk acara Korporat/Institusi perusahaan kami.';
    } else if (activeTab === 'rider') {
      text = 'Halo Admin Rengganis, saya ingin membooking Rider Rengganis (Mobile Booth) untuk menyajikan dawet langsung di lokasi event kami.';
    }
    
    return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
  };

  const totalQuantity = activeCart.reduce((sum, item) => sum + item.quantity, 0);
  const totalAmount = activeCart.reduce((sum, item) => {
    const price = item.pricePayable ?? (item.product.discountPrice ?? item.product.price);
    return sum + (price * item.quantity);
  }, 0);

  return (
    <main className="min-h-screen pb-24 bg-ivory">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 w-[90%] max-w-md bg-primary border-2 border-gold text-white px-6 py-4 rounded-2xl shadow-2xl flex items-center justify-between gap-4 animate-bounce">
          <div className="text-sm font-medium">{toastMessage}</div>
          <button onClick={() => setToastMessage(null)} className="text-gold font-bold text-xs uppercase hover:underline shrink-0">
            OK
          </button>
        </div>
      )}

      {/* TALL IMMERSIVE GREEN CANVAS (Rengganis Batik Accented Header Layout) */}
      <section className="bg-primary text-ivory pt-6 pb-28 px-6 rounded-b-[2.5rem] shadow-xl relative overflow-hidden">
        {/* Real Batik artwork accent embedded on top of green background */}
        <div className="absolute top-0 left-0 right-0 h-3 bg-repeat-x opacity-90 z-20 bg-[url('https://ilzsersccqjprdegvalw.supabase.co/storage/v1/object/public/nota-struk/batik.jpg')]"></div>
        <div className="absolute inset-0 opacity-[0.06] bg-[url('https://www.transparenttextures.com/patterns/batik-subtle.png')] pointer-events-none"></div>
        <div className="absolute -top-12 -right-12 w-64 h-64 rounded-full bg-gold/10 blur-3xl pointer-events-none"></div>
        <div className="absolute -bottom-16 -left-16 w-80 h-80 rounded-full bg-primaryHover/20 blur-3xl pointer-events-none"></div>

        <div className="max-w-6xl mx-auto relative z-10 pt-4">
          {/* Top Info Bar Embedded Inside Green Header */}
          <div className="flex flex-col md:flex-row justify-between items-center gap-2 text-[10px] sm:text-xs opacity-80 border-b border-white/10 pb-4 mb-4 font-light">
            <span className="flex items-center gap-1">
              📍 <strong className="font-semibold text-gold">Outlet:</strong> {branding.address}
            </span>
            <span className="flex items-center gap-1">
              🕒 <strong className="font-semibold text-gold">Buka:</strong> {branding.hours} WIB
            </span>
          </div>

          {/* Navigation Bar Embedded Inside Green Header */}
          <div className="flex justify-between items-center py-2 mb-8">
            <Link href="/">
              <div className="flex items-center gap-3 cursor-pointer">
                {branding.logoImageUrl ? (
                  <div className="w-9 h-9 rounded-full overflow-hidden relative shadow-md border border-white/20 shrink-0">
                    <Image src={branding.logoImageUrl} alt="Logo" fill className="object-cover" unoptimized />
                  </div>
                ) : (
                  <div className="w-9 h-9 rounded-full bg-white flex items-center justify-center text-primary font-black font-serif shadow-md shrink-0">
                    {branding.logoLetter}
                  </div>
                )}
                <span className="font-serif font-black text-xl sm:text-2xl text-gold tracking-wide">
                  {branding.logoText}
                </span>
              </div>
            </Link>
            
            <div className="flex items-center gap-3 text-xs sm:text-sm font-semibold">
              {member ? (
                <>
                  <span className="text-white/90 hidden sm:inline">Rahayu, <strong className="text-gold font-bold">{member.name}</strong></span>
                  <Link href="/riwayat-order">
                    <span className="text-gold hover:text-white transition-colors cursor-pointer bg-white/10 px-3 py-1.5 rounded-lg">Riwayat & Saldo</span>
                  </Link>
                  <button onClick={handleLogout} className="text-red-300 hover:text-red-400 font-bold bg-red-950/20 px-3 py-1.5 rounded-lg border border-red-900/30">
                    Keluar
                  </button>
                </>
              ) : (
                <>
                  <Link href="/membership/login">
                    <span className="text-white/80 hover:text-white transition-colors cursor-pointer px-2">Masuk</span>
                  </Link>
                  <Link href="/membership/daftar">
                    <span className="bg-gold text-primary px-4 py-2 rounded-xl hover:bg-goldHover shadow-lg shadow-gold/20 hover:scale-105 transition-all cursor-pointer">
                      Daftar Member
                    </span>
                  </Link>
                </>
              )}
            </div>
          </div>

          {/* Hero Branding Info - COPYWRITING REVISED */}
          <div className="text-center sm:text-left max-w-2xl py-2">
            <span className="bg-gold/20 text-gold border border-gold/30 px-3.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider mb-4 inline-block">
              Dawet No.1 Asli Surabaya
            </span>
            <h1 className="text-3xl sm:text-5xl font-serif font-black mb-3 mt-1 leading-tight tracking-wide text-white">
              Warisan Tradisi dalam<br className="hidden sm:inline" /> Sentuhan Modern
            </h1>
            <p className="text-sm sm:text-base font-light opacity-90 leading-relaxed max-w-xl">
              Dawet Rengganis memadukan cendol daun pandan dengan gula aren berkualitas untuk menghadirkan pengalaman menikmati dawet yang manis dan menenangkan.
            </p>
          </div>
        </div>
      </section>

      {/* FLOATING PROMINENT BANNER SLIDER (Gojek Style overlapping with -mt-20) - STYLISH SLIDER UPGRADE */}
      <section className="max-w-6xl mx-auto px-6 -mt-20 relative z-20 mb-16">
        {promoBanners.length > 0 ? (
          <div className="relative w-full h-56 sm:h-72 md:h-80 rounded-[2.5rem] overflow-hidden shadow-2xl group border-4 border-white">
            {/* Banner Images */}
            {promoBanners.map((banner, index) => (
              <div 
                key={banner.id}
                onClick={() => handleBannerClick(banner.couponCode)}
                className={`absolute inset-0 transition-opacity duration-700 ease-in-out cursor-pointer ${
                  activeSlide === index ? 'opacity-100 z-10' : 'opacity-0 z-0'
                }`}
              >
                <Image 
                  src={banner.imageUrl} 
                  alt={banner.title} 
                  fill 
                  className="object-cover brightness-[0.35] group-hover:scale-[1.02] transition-transform duration-700"
                  priority={index === 0}
                  unoptimized
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/30 to-transparent"></div>
                
                {/* Text Info */}
                <div className="absolute bottom-8 left-6 right-6 md:left-14 md:right-14 z-20 text-white">
                  <span className="bg-gold text-primary font-black text-[9px] sm:text-[10px] px-3.5 py-1.5 rounded-lg uppercase tracking-widest mb-3 inline-block shadow-sm">
                    {banner.tag}
                  </span>
                  <h3 className="text-xl sm:text-3xl md:text-4xl font-serif font-bold mb-2 leading-tight">{banner.title}</h3>
                  <p className="text-xs sm:text-sm text-gray-200 font-light max-w-xl line-clamp-2 leading-relaxed">
                    {banner.subtitle}
                  </p>
                  {banner.couponCode && (
                    <div className="mt-4 flex items-center gap-2">
                      <span className="text-[10px] font-bold text-gold uppercase bg-gold/10 px-2.5 py-1 rounded-md border border-gold/30">
                        Kode: {banner.couponCode}
                      </span>
                      <span className="text-[10px] text-gray-300 font-medium group-hover:underline">
                        Klik untuk klaim kupon otomatis &rarr;
                      </span>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {/* Nav Controls */}
            <button 
              onClick={(e) => { e.stopPropagation(); handlePrevSlide(); }}
              className="absolute left-4 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/30 hover:bg-black/60 text-white flex items-center justify-center z-30 transition-all scale-0 group-hover:scale-100"
            >
              &larr;
            </button>
            <button 
              onClick={(e) => { e.stopPropagation(); handleNextSlide(); }}
              className="absolute right-4 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/30 hover:bg-black/60 text-white flex items-center justify-center z-30 transition-all scale-0 group-hover:scale-100"
            >
              &rarr;
            </button>

            {/* Indicators */}
            <div className="absolute bottom-4 right-6 z-30 flex gap-2">
              {promoBanners.map((_, index) => (
                <button
                  key={index}
                  onClick={(e) => { e.stopPropagation(); setActiveSlide(index); }}
                  className={`h-2 rounded-full transition-all ${
                    activeSlide === index ? 'bg-gold w-6' : 'bg-white/40 w-2'
                  }`}
                />
              ))}
            </div>
          </div>
        ) : (
          <div className="w-full h-56 sm:h-72 md:h-80 rounded-[2.5rem] bg-gray-100 animate-pulse flex items-center justify-center">
            <span className="text-gray-400 text-sm font-light">Memuat banner promo...</span>
          </div>
        )}
      </section>

      {/* Main Grid: Catalog Menu & Event Booking */}
      <section className="max-w-6xl mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 items-start">
          
          {/* Catalog Menu (Takes 2 Columns on LG) */}
          <div className="lg:col-span-2" id="katalog-menu">
            <div className="mb-8 relative pl-4 border-l-4 border-primary">
              <h2 className="text-3xl font-serif font-bold text-primaryHover">Menu Favorit Rengganis</h2>
              <p className="text-sm text-gray-500 font-light mt-1">Sajian dawet segar dengan bahan premium, dibuat segar setiap hari.</p>
            </div>
            
            <div className="grid grid-cols-2 gap-3 sm:gap-4 md:gap-6">
              {products.filter(p => p.isAvailable).map((product) => {
                const foundItem = activeCart.find(item => item.product.id === product.id);
                const activeQty = foundItem ? foundItem.quantity : 0;
                
                const handleUpdateQty = (newQty: number) => {
                  let updatedCart: CartItem[] = [];
                  
                  if (newQty <= 0) {
                    updatedCart = activeCart.filter(item => item.product.id !== product.id);
                  } else {
                    const hasDiscount = product.promoType === 'discount' && product.discountPrice && product.discountPrice < product.price;
                    const isBuyGet = product.promoType === 'buy_get' && product.buyQty && product.getFreeQty;
                    const effectivePrice = hasDiscount ? product.discountPrice! : product.price;
                    const freeQty = isBuyGet ? Math.floor(newQty / product.buyQty!) * product.getFreeQty! : 0;

                    const exists = activeCart.find(item => item.product.id === product.id);
                    if (exists) {
                      updatedCart = activeCart.map(item => 
                        item.product.id === product.id 
                          ? { ...item, quantity: newQty, freeQuantity: freeQty, pricePayable: effectivePrice }
                          : item
                      );
                    } else {
                      updatedCart = [
                        ...activeCart,
                        {
                          product,
                          quantity: newQty,
                          freeQuantity: freeQty,
                          pricePayable: effectivePrice
                        }
                      ];
                    }
                  }

                  if (updatedCart.length > 0) {
                    localStorage.setItem('rengganis_active_cart', JSON.stringify(updatedCart));
                  } else {
                    localStorage.removeItem('rengganis_active_cart');
                  }
                  window.dispatchEvent(new Event('rengganis_cart_updated'));
                };

                return (
                  <ProductCard 
                    key={product.id} 
                    {...product} 
                    activeQuantity={activeQty}
                    onUpdateQuantity={handleUpdateQty}
                  />
                );
              })}
            </div>
          </div>

          {/* Event Booking Module (Takes 1 Column on LG) */}
          <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-lg sticky top-24 relative overflow-hidden">
            {/* Elegant Batik Top stripe */}
            <div className="absolute top-0 left-0 right-0 h-2 bg-repeat-x opacity-95 bg-[url('https://ilzsersccqjprdegvalw.supabase.co/storage/v1/object/public/nota-struk/batik.jpg')]"></div>
            
            <div className="pt-2">
              <span className="text-[10px] font-bold text-goldHover uppercase tracking-wider bg-gold/10 px-3 py-1 rounded-full mb-3 inline-block">
                Event & Booking khusus
              </span>
              <h3 className="text-2xl font-serif font-bold text-primaryHover mb-1">Paket Acara Rengganis</h3>
              <p className="text-xs text-gray-500 font-light mb-6">Nikmati kesegaran otentik dawet kami langsung di acara penting Anda.</p>
            </div>

            {/* Tab Toggles */}
            <div className="flex bg-gray-50 p-1.5 rounded-2xl mb-6 border border-gray-100 text-xs font-semibold">
              <button 
                onClick={() => setActiveTab('wedding')}
                className={`flex-1 py-2.5 rounded-xl transition-all ${
                  activeTab === 'wedding' ? 'bg-primary text-ivory shadow-sm' : 'text-gray-500 hover:text-primary'
                }`}
              >
                Wedding
              </button>
              <button 
                onClick={() => setActiveTab('corporate')}
                className={`flex-1 py-2.5 rounded-xl transition-all ${
                  activeTab === 'corporate' ? 'bg-primary text-ivory shadow-sm' : 'text-gray-500 hover:text-primary'
                }`}
              >
                Corporate
              </button>
              <button 
                onClick={() => setActiveTab('rider')}
                className={`flex-1 py-2.5 rounded-xl transition-all ${
                  activeTab === 'rider' ? 'bg-primary text-ivory shadow-sm' : 'text-gray-500 hover:text-primary'
                }`}
              >
                Rider Rengganis
              </button>
            </div>

            {/* Active Tab Content */}
            <div className="space-y-4 min-h-[160px]">
              {activeTab === 'wedding' && (
                <div className="animate-in fade-in duration-300">
                  <h4 className="font-serif font-bold text-primary text-lg">Paket Pernikahan & Siraman</h4>
                  <p className="text-xs text-gray-600 font-light mt-2 leading-relaxed">
                    Sajikan kemewahan rasa dawet keraton dalam hari bahagia Anda (Wedding, Akad, Lamaran, atau Siraman). Dilengkapi dengan booth kayu ukir Nusantara bertema hospitality premium.
                  </p>
                  <ul className="text-[11px] text-gray-500 space-y-1 mt-3 font-medium">
                    <li>✓ Kapasitas saji mulai dari 100 - 1000 cup</li>
                    <li>✓ Pramusaji berkostum adat Nusantara</li>
                    <li>✓ Pilihan full menu varian rasa bebas</li>
                  </ul>
                </div>
              )}

              {activeTab === 'corporate' && (
                <div className="animate-in fade-in duration-300">
                  <h4 className="font-serif font-bold text-primary text-lg">Paket Gathering & Institusi</h4>
                  <p className="text-xs text-gray-600 font-light mt-2 leading-relaxed">
                    Pilihan tepat untuk menyegarkan suasana rapat direksi, corporate gathering, peresmian gedung, arisan institusi, maupun perayaan hari besar kantor.
                  </p>
                  <ul className="text-[11px] text-gray-500 space-y-1 mt-3 font-medium">
                    <li>✓ Kemasan steril anti-tumpah berlogo eksklusif</li>
                    <li>✓ Layanan antar cepat box es khusus</li>
                    <li>✓ Diskon volume pesanan korporat khusus</li>
                  </ul>
                </div>
              )}

              {activeTab === 'rider' && (
                <div className="animate-in fade-in duration-300">
                  <h4 className="font-serif font-bold text-primary text-lg">Booking Rider Keliling</h4>
                  <p className="text-xs text-gray-600 font-light mt-2 leading-relaxed">
                    Hadirkan sepeda mobile booth Rengganis keliling langsung ke halaman rumah, sekolah, reuni akbar, bazar sekolah, maupun event komunitas luar ruangan Anda.
                  </p>
                  <ul className="text-[11px] text-gray-500 space-y-1 mt-3 font-medium">
                    <li>✓ Sepeda booth ikonik bernuansa tradisional</li>
                    <li>✓ Piring saji gerabah klasik or cup ramah lingkungan</li>
                    <li>✓ Melayani langsung di tempat secara eksklusif</li>
                  </ul>
                </div>
              )}
            </div>

            {/* WA Button Link */}
            <div className="mt-8">
              <a href={getWhatsAppLink()} target="_blank" rel="noopener noreferrer">
                <button className="w-full py-3 bg-[#25D366] hover:bg-[#20ba5a] text-white rounded-xl text-sm font-semibold transition-colors flex items-center justify-center gap-2 shadow-sm shadow-[#25d366]/20">
                  <span>💬</span> Hubungi WA Admin Rengganis
                </button>
              </a>
              <p className="text-center text-[10px] text-gray-400 mt-2">
                Nomor Resmi: <strong>6285231954540</strong>
              </p>
            </div>

          </div>

        </div>
      </section>

      {/* Optimized Nusantara-Themed Sales Footer */}
      <footer className="bg-primary text-ivory mt-20 pt-16 pb-8 px-6 rounded-t-[2.5rem] relative overflow-hidden shadow-2xl">
        {/* Batik line accent at bottom footer */}
        <div className="absolute top-0 left-0 right-0 h-2 bg-repeat-x opacity-95 bg-[url('https://ilzsersccqjprdegvalw.supabase.co/storage/v1/object/public/nota-struk/batik.jpg')]"></div>
        <div className="absolute inset-0 opacity-5 bg-[url('https://www.transparenttextures.com/patterns/batik-subtle.png')] pointer-events-none"></div>
        
        <div className="max-w-6xl mx-auto relative z-10 pt-4">
          {/* Trust Badges Bar */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pb-12 mb-12 border-b border-white/10 text-center md:text-left">
            <div className="flex flex-col sm:flex-row items-center gap-4 bg-white/5 backdrop-blur p-5 rounded-2xl border border-white/5 hover:border-gold/25 transition-all duration-300">
              <span className="text-4xl shrink-0">🌴</span>
              <div>
                <h4 className="font-serif font-bold text-gold text-base md:text-lg">100% Gula Aren Murni</h4>
                <p className="text-xs md:text-sm text-white/90 font-normal mt-1 leading-relaxed">Tanpa pemanis buatan, manis legit alami kualitas premium keraton.</p>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row items-center gap-4 bg-white/5 backdrop-blur p-5 rounded-2xl border border-white/5 hover:border-gold/25 transition-all duration-300">
              <span className="text-4xl shrink-0">🍃</span>
              <div>
                <h4 className="font-serif font-bold text-gold text-base md:text-lg">Pandan Suji Alami</h4>
                <p className="text-xs md:text-sm text-white/90 font-normal mt-1 leading-relaxed">Warna hijau alami dan aroma harum khas daun suji asli perasan segar.</p>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row items-center gap-4 bg-white/5 backdrop-blur p-5 rounded-2xl border border-white/5 hover:border-gold/25 transition-all duration-300">
              <span className="text-4xl shrink-0">🕌</span>
              <div>
                <h4 className="font-serif font-bold text-gold text-base md:text-lg">Resep Turun Temurun</h4>
                <p className="text-xs md:text-sm text-white/90 font-normal mt-1 leading-relaxed">Warisan cita rasa otentik Nusantara dengan standar higienis modern.</p>
              </div>
            </div>
          </div>

          {/* Main Footer Content */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mb-12">
            {/* Column 1: Brand Info */}
            <div className="md:col-span-2 space-y-5">
              <div className="flex items-center gap-3">
                {branding.logoImageUrl ? (
                  <div className="w-12 h-12 rounded-full overflow-hidden relative shadow bg-white shrink-0 border border-white/20">
                    <Image 
                      src={branding.logoImageUrl} 
                      alt="Logo" 
                      fill 
                      className="object-cover"
                      unoptimized
                    />
                  </div>
                ) : (
                  <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center text-primary font-bold font-serif shadow text-xl shrink-0">
                    {branding.logoLetter}
                  </div>
                )}
                <span className="font-serif font-bold text-2xl md:text-3xl text-white tracking-wide">
                  {branding.logoText}
                </span>
              </div>
              <p className="text-sm text-white/90 font-normal leading-relaxed max-w-md">
                Dawet Rengganis menghadirkan kemewahan cita rasa minuman tradisional keraton Nusantara ke dalam gaya hidup urban modern. Setiap tetesnya adalah komitmen kesegaran murni terbaik.
              </p>
              <div className="pt-2">
                <span className="text-xs font-bold text-gold uppercase tracking-wider bg-gold/10 px-4 py-2 rounded-full border border-gold/30">
                  Outlet Resmi Surabaya
                </span>
              </div>
            </div>

            {/* Column 2: Quick Order Navigation */}
            <div>
              <h4 className="font-serif font-bold text-gold text-base md:text-lg mb-5">Pesan & Layanan</h4>
              <ul className="space-y-3.5 text-sm text-white/90 font-normal">
                <li>
                  <Link href="/#menu-section">
                    <span className="hover:text-gold transition-colors cursor-pointer flex items-center gap-2">🥤 Catalog Menu</span>
                  </Link>
                </li>
                <li>
                  <Link href="/membership/daftar">
                    <span className="hover:text-gold transition-colors cursor-pointer flex items-center gap-2">👥 Daftar Member</span>
                  </Link>
                </li>
                <li>
                  <a href={getWhatsAppLink()} target="_blank" rel="noopener noreferrer" className="hover:text-gold transition-colors flex items-center gap-2">
                    🎉 Paket Wedding & Event
                  </a>
                </li>
                <li>
                  <a href="https://wa.me/6285231954540" target="_blank" rel="noopener noreferrer" className="hover:text-gold transition-colors flex items-center gap-2">
                    🛵 Delivery Instant
                  </a>
                </li>
              </ul>
            </div>

            {/* Column 3: Contact & Hours */}
            <div>
              <h4 className="font-serif font-bold text-gold text-base md:text-lg mb-5">Kontak & Hubungi</h4>
              <ul className="space-y-4 text-sm text-white/90 font-normal">
                <li className="flex items-start gap-2.5">
                  <span className="text-base">📍</span>
                  <span className="leading-relaxed">{branding.address}</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <span className="text-base">🕒</span>
                  <span>Setiap Hari: {branding.hours} WIB</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <span className="text-base">💬</span>
                  <a href="https://wa.me/6285231954540" target="_blank" rel="noopener noreferrer" className="hover:text-gold transition-colors font-semibold text-white border-b border-white/20 pb-0.5">
                    0852-3195-4540
                  </a>
                </li>
              </ul>
            </div>
          </div>

          {/* Social Proof & Bottom Bar */}
          <div className="pt-8 border-t border-white/10 flex flex-col sm:flex-row justify-between items-center gap-4 text-xs md:text-sm text-white/80 font-normal">
            <p>&copy; {new Date().getFullYear()} {branding.logoText}. Hak Cipta Dilindungi Undang-Undang.</p>
            <div className="flex gap-5">
              <a href="#" className="text-white/90 hover:text-gold transition-colors">Instagram</a>
              <a href="#" className="text-white/90 hover:text-gold transition-colors">TikTok</a>
              <a href="#" className="text-white/90 hover:text-gold transition-colors">WhatsApp</a>
            </div>
          </div>
        </div>
      </footer>

      {/* Floating Cart Bar (Multi-Item summary) */}
      {totalQuantity > 0 && (
        <div
          className={`fixed bottom-0 left-0 right-0 z-40 transition-all duration-300 ease-out ${
            cartVisible ? 'translate-y-0 opacity-100' : 'translate-y-full opacity-0'
          }`}
        >
          {/* Subtle top shadow line */}
          <div className="h-px bg-gradient-to-r from-transparent via-gold/40 to-transparent" />
          <div className="bg-gradient-to-r from-emerald-800 via-emerald-700 to-emerald-800 shadow-[0_-4px_20px_rgba(0,0,0,0.25)]">
            <div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-3">
              {/* Dismiss Button */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  localStorage.removeItem('rengganis_active_cart');
                  setCartVisible(false);
                  setTimeout(() => setActiveCart([]), 300);
                  window.dispatchEvent(new Event('rengganis_cart_updated'));
                }}
                className="shrink-0 w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 text-white/70 hover:text-white flex items-center justify-center text-sm font-medium transition-all"
                aria-label="Tutup keranjang"
              >
                ×
              </button>

              {/* Cart Info - Clickable area */}
              <button
                onClick={() => router.push('/order')}
                className="flex-1 flex items-center justify-between gap-3 min-w-0"
              >
                {/* Left: Product Info */}
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="shrink-0 bg-gold text-primary text-[11px] font-black px-2 py-0.5 rounded-md shadow-sm">
                    {totalQuantity}x
                  </span>
                  <span className="text-white font-semibold text-sm truncate">
                    {activeCart.length} Menu Terpilih
                  </span>
                </div>

                {/* Right: Price + CTA */}
                <div className="shrink-0 flex items-center gap-3">
                  <span className="text-gold font-bold text-sm hidden sm:inline">
                    Rp {totalAmount.toLocaleString('id-ID')}
                  </span>
                  <span className="bg-gold hover:bg-goldHover text-primary font-bold text-xs sm:text-sm px-4 py-2 rounded-xl shadow-lg shadow-gold/30 transition-all animate-pulse flex items-center gap-1.5">
                    Pesan & Antar Sekarang 🛍
                  </span>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
