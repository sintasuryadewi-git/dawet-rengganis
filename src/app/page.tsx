'use client';
import { ProductCard } from '@/components/ProductCard';
import { ProgramDetailsModal } from '@/components/ProgramDetailsModal';
import { useEffect, useState, useRef } from 'react';
import { db, supabase, Product, Member, BrandingSettings, PromoBanner } from '@/lib/db';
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
  const [homeLoading, setHomeLoading] = useState(true);

  // Slider State
  const [activeSlide, setActiveSlide] = useState(0);
  const slideTimer = useRef<NodeJS.Timeout | null>(null);

  // Program details modal state
  const [activeProgramModal, setActiveProgramModal] = useState<'adol_dawet' | 'jualan_rumah' | 'affiliate' | null>(null);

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
      try {
        // Load local cache immediately for instant UI render (0ms response time)
        if (typeof window !== 'undefined') {
          const cachedProducts = localStorage.getItem('rengganis_products_v2');
          const cachedBanners = localStorage.getItem('rengganis_banners');
          const cachedBranding = localStorage.getItem('rengganis_branding');
          
          if (cachedProducts) {
            try {
              setProducts(JSON.parse(cachedProducts));
              setHomeLoading(false); // Disable loading spinner instantly since we have cached products!
            } catch (e) {
              setHomeLoading(true);
            }
          } else {
            setHomeLoading(true);
          }
          if (cachedBanners) {
            try {
              setPromoBanners(JSON.parse(cachedBanners));
            } catch (e) {}
          }
          if (cachedBranding) {
            try {
              setBranding(JSON.parse(cachedBranding));
            } catch (e) {}
          }
        } else {
          setHomeLoading(true);
        }

        // Fetch fresh data in background from Supabase
        const [allProducts, allBanners] = await Promise.all([
          db.getProducts(),
          db.getPromoBanners()
        ]);
        setProducts(allProducts);
        setPromoBanners(allBanners);

        // Force dynamic client-side hydration sync to overwrite any static Vercel build-time fallbacks
        if (typeof window !== 'undefined') {
          setTimeout(async () => {
            try {
              const [freshProducts, freshBanners] = await Promise.all([
                db.getProducts(),
                db.getPromoBanners()
              ]);
              setProducts(freshProducts);
              setPromoBanners(freshBanners);
            } catch (syncErr) {
              console.error('[Hydration Client Sync Error]', syncErr);
            }
          }, 300);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setHomeLoading(false);
      }
      setMember(db.getCurrentMember());
      const brand = db.getBranding();
      if (brand) setBranding(brand);
    };
    load();

    // Listen to real Supabase Auth session changes (Email & Google login)
    const { data: { subscription: authSubscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (session?.user) {
        try {
          const { data: memberData } = await supabase
            .from('members')
            .select('*')
            .eq('email', session.user.email)
            .single();

          if (memberData) {
            const currentMember = {
              id: memberData.id,
              name: memberData.name,
              phone: memberData.phone,
              email: memberData.email,
              balance: memberData.balance || 0,
              createdAt: memberData.created_at
            };
            db.setCurrentMember(currentMember);
            setMember(currentMember);
          } else {
            // Safety net: Logged in via Google Auth but no profile in 'members' table yet
            // Redirect to callback page to complete registration (enter WhatsApp number)
            router.push('/auth/callback');
          }
        } catch (err) {
          console.error('[Supabase Auth Change Sync Error]', err);
          // Redirect to complete profile if there's a missing record error
          router.push('/auth/callback');
        }
      } else {
        db.setCurrentMember(null);
        setMember(null);
      }
    });

    const handleProductsSynced = (e: Event) => {
      const customEvent = e as CustomEvent<Product[]>;
      if (customEvent.detail) {
        setProducts(customEvent.detail);
      }
    };

    const handleBrandingSynced = () => {
      const brand = db.getBranding();
      if (brand) setBranding(brand);
    };

    const handleBannersSynced = async () => {
      const banners = await db.getPromoBanners();
      setPromoBanners(banners);
    };
    
    if (typeof window !== 'undefined') {
      window.addEventListener('rengganis_products_synced', handleProductsSynced);
      window.addEventListener('rengganis_branding_synced', handleBrandingSynced);
      window.addEventListener('rengganis_banners_synced', handleBannersSynced);
    }
    
    return () => {
      authSubscription.unsubscribe();
      if (typeof window !== 'undefined') {
        window.removeEventListener('rengganis_products_synced', handleProductsSynced);
        window.removeEventListener('rengganis_branding_synced', handleBrandingSynced);
        window.removeEventListener('rengganis_banners_synced', handleBannersSynced);
      }
    };
  }, []);

  const allSlides = promoBanners;


  useEffect(() => {
    if (allSlides.length > 0) {
      startSlideTimer();
    }
    return () => stopSlideTimer();
  }, [promoBanners]);

  const startSlideTimer = () => {
    stopSlideTimer();
    if (allSlides.length === 0) return;
    slideTimer.current = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % allSlides.length);
    }, 6000);
  };

  const stopSlideTimer = () => {
    if (slideTimer.current) clearInterval(slideTimer.current);
  };

  const handleNextSlide = () => {
    startSlideTimer();
    if (allSlides.length === 0) return;
    setActiveSlide((prev) => (prev + 1) % allSlides.length);
  };

  const handlePrevSlide = () => {
    startSlideTimer();
    if (allSlides.length === 0) return;
    setActiveSlide((prev) => (prev - 1 + allSlides.length) % allSlides.length);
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

      {/* COMPACT TOP NAVIGATION BAR (Separated from banner - no overlap) */}
      <nav className="bg-primary relative overflow-hidden">
        {/* Batik accent line */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-repeat-x opacity-90 bg-[url('https://ilzsersccqjprdegvalw.supabase.co/storage/v1/object/public/nota-struk/batik.jpg')]"></div>
        <div className="absolute inset-0 opacity-[0.03] bg-[url('https://www.transparenttextures.com/patterns/batik-subtle.png')] pointer-events-none"></div>
        
        <div className={`max-w-6xl mx-auto px-4 sm:px-6 pt-3.5 relative z-10 ${member ? 'pb-3' : 'pb-2.5'}`}>
          {/* Outlet & Opening Hours Info - Scrolling Marquee horizontal */}
          <div className="w-full overflow-hidden text-[10px] sm:text-[11px] text-white/80 font-light relative pb-1 border-b border-white/10">
            <div className="animate-marquee whitespace-nowrap flex items-center gap-6">
              <span className="flex items-center gap-1 shrink-0">
                📍 <strong className="font-semibold text-gold">Outlet:</strong> {branding.address}
              </span>
              <span className="text-gold/40">•</span>
              <span className="flex items-center gap-1 shrink-0">
                🕒 <strong className="font-semibold text-gold">Jam Buka:</strong> {branding.hours || '08.00 - 21.00'} WIB
              </span>
              <span className="text-gold/40">•</span>
              <span className="flex items-center gap-1 shrink-0">
                ✨ Selamat Datang di Dawet Rengganis - Rasa Tradisional Yang Tetap Relevan
              </span>
              <span className="text-gold/40">•</span>
              <span className="flex items-center gap-1 shrink-0">
                📍 <strong className="font-semibold text-gold">Outlet:</strong> {branding.address}
              </span>
              <span className="text-gold/40">•</span>
              <span className="flex items-center gap-1 shrink-0">
                🕒 <strong className="font-semibold text-gold">Jam Buka:</strong> {branding.hours || '08.00 - 21.00'} WIB
              </span>
            </div>
          </div>

          {/* Main Nav Row: Only visible when logged in to avoid redundancy with Welcome card */}
          {member && (
            <div className="flex justify-between items-center mt-3">
              <Link href="/">
                <div className="flex items-center gap-2.5 cursor-pointer">
                  <div className="w-8 h-8 rounded-full overflow-hidden relative shadow border border-white/20 shrink-0">
                    <Image src={branding.logoImageUrl || '/icon.jpg'} alt="Logo" fill className="object-cover" unoptimized />
                  </div>
                  <span className="font-serif font-black text-base sm:text-xl text-gold tracking-wide">
                    {branding.logoText}
                  </span>
                </div>
              </Link>
              
              <div className="flex items-center gap-2 text-xs font-semibold">
                <span className="text-white/80 hidden sm:inline font-medium text-[11px]">Kak <strong className="text-gold">{member.name}</strong></span>
                <Link href="/riwayat-order">
                  <span className="text-gold hover:text-white transition-colors cursor-pointer bg-white/10 px-3 py-1.5 rounded-lg border border-white/10 text-[11px]">
                    Riwayat
                  </span>
                </Link>
                <button onClick={handleLogout} className="text-red-300 hover:text-red-200 font-bold bg-red-900/40 px-3 py-1.5 rounded-lg border border-red-900/20 text-[11px]">
                  Keluar
                </button>
              </div>
            </div>
          )}
        </div>
      </nav>

      {/* CLEAN EDGE-TO-EDGE HERO BANNER SLIDER (No overlay - pure image) */}
      <section className="relative w-full aspect-[1924/809] max-h-[520px] overflow-hidden bg-white group">
        {/* Carousel Slider Core */}
        {homeLoading ? (
          <div className="w-full h-full bg-gray-100 animate-pulse flex items-center justify-center">
            <div className="text-center">
              <div className="w-10 h-10 border-4 border-gold border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
              <span className="text-gray-400 text-xs font-serif italic">Menyiapkan racikan dawet segar... 🍃</span>
            </div>
          </div>
        ) : allSlides.length > 0 ? (
          <div className="w-full h-full relative">
            {allSlides.map((banner, index) => {
              const isMaster = String(banner.id) === 'master-hero';
              return (
                <div 
                  key={banner.id}
                  onClick={() => {
                    if (isMaster) {
                      const el = document.getElementById('katalog-menu');
                      if (el) el.scrollIntoView({ behavior: 'smooth' });
                    } else if (banner.redirectUrl) {
                      router.push(banner.redirectUrl);
                    } else {
                      handleBannerClick(banner.couponCode);
                    }
                  }}
                  className={`absolute inset-0 transition-opacity duration-700 ease-in-out cursor-pointer ${
                    activeSlide === index ? 'opacity-100 z-10' : 'opacity-0 z-0'
                  }`}
                >
                  {isMaster ? (
                    <div className="relative w-full h-full">
                      <Image 
                        src={banner.imageUrl} 
                        alt="Dawet Rengganis" 
                        fill 
                        className="object-cover"
                        priority
                        unoptimized
                      />
                    </div>
                  ) : (
                    <>
                      <Image 
                        src={banner.imageUrl} 
                        alt={banner.title} 
                        fill 
                        className="object-cover transition-transform duration-700"
                        unoptimized
                      />
                      
                      {/* Text Info - Only show if there's actual text content */}
                      {(banner.title || banner.subtitle || banner.tag || banner.couponCode) && (
                        <>
                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent"></div>
                          <div className="absolute bottom-8 sm:bottom-12 left-5 right-5 md:left-14 md:right-14 z-20 text-white">
                            {banner.tag && (
                              <span className="bg-gold text-primary font-black text-[9px] sm:text-[10px] px-3 py-1 rounded-lg uppercase tracking-widest mb-2 inline-block shadow-sm">
                                {banner.tag}
                              </span>
                            )}
                            {banner.title && (
                              <h3 className="text-lg sm:text-3xl md:text-4xl font-serif font-bold mb-1 leading-tight">{banner.title}</h3>
                            )}
                            {banner.subtitle && (
                              <p className="text-[11px] sm:text-sm text-gray-200 font-light max-w-xl line-clamp-2 leading-relaxed">
                                {banner.subtitle}
                              </p>
                            )}
                            {banner.couponCode && (
                              <div className="mt-3 flex items-center gap-2">
                                <span className="text-[10px] font-bold text-gold uppercase bg-gold/10 px-2.5 py-1 rounded-md border border-gold/30">
                                  Kode: {banner.couponCode}
                                </span>
                                <span className="text-[10px] text-gray-300 font-medium">
                                  Klik untuk klaim &rarr;
                                </span>
                              </div>
                            )}
                          </div>
                        </>
                      )}
                    </>
                  )}
                </div>
              );
            })}

            {/* Nav Controls - Desktop hover only */}
            <button 
              onClick={(e) => { e.stopPropagation(); handlePrevSlide(); }}
              className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/20 hover:bg-black/50 text-white flex items-center justify-center z-30 transition-all font-bold opacity-0 group-hover:opacity-100"
            >
              &larr;
            </button>
            <button 
              onClick={(e) => { e.stopPropagation(); handleNextSlide(); }}
              className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/20 hover:bg-black/50 text-white flex items-center justify-center z-30 transition-all font-bold opacity-0 group-hover:opacity-100"
            >
              &rarr;
            </button>

            {/* Slide Indicators - Bottom center */}
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-30 flex gap-1.5 bg-black/20 backdrop-blur-sm px-3 py-1.5 rounded-full">
              {allSlides.map((_, index) => (
                <button
                  key={index}
                  onClick={(e) => { e.stopPropagation(); setActiveSlide(index); }}
                  className={`h-1.5 rounded-full transition-all ${
                    activeSlide === index ? 'bg-gold w-5' : 'bg-white/50 w-1.5'
                  }`}
                />
              ))}
            </div>
          </div>
        ) : (
          <div className="w-full h-full bg-gray-150 animate-pulse flex items-center justify-center">
            <span className="text-gray-400 text-sm font-light">Memuat banner...</span>
          </div>
        )}
      </section>

      {/* BRAND MEMBERSHIP & LOYALTY GRID SECTION (Side-by-Side on Desktop, Stacked on Mobile) */}
      <section className="relative z-20 max-w-5xl mx-auto -mt-8 sm:-mt-12 px-4 sm:px-6 mb-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
          {member ? (
            /* Logged-In Member — Premium Green Card */
            <div className="bg-gradient-to-br from-primary via-[#1a6b38] to-primaryHover rounded-[1.75rem] p-5 sm:p-7 shadow-2xl shadow-primary/30 border border-white/10 relative overflow-hidden flex flex-col justify-between h-full min-h-[160px]">
              {/* Batik texture overlay */}
              <div className="absolute inset-0 opacity-[0.04] bg-[url('https://www.transparenttextures.com/patterns/batik-subtle.png')] pointer-events-none"></div>
              {/* Subtle glow */}
              <div className="absolute -top-20 -right-20 w-60 h-60 bg-gold/10 rounded-full blur-3xl pointer-events-none"></div>
              
              <div className="relative z-10 flex flex-col sm:flex-row items-center justify-between gap-5 h-full">
                <div className="flex items-center gap-4 text-left">
                  <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-white/15 backdrop-blur-sm flex items-center justify-center text-2xl shadow-inner border border-white/10 shrink-0">
                    🥤
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-gold uppercase tracking-wider block">✦ Member Rengganis</span>
                    <h3 className="font-serif font-black text-lg sm:text-xl text-white mt-0.5">Rahayu, Kak {member.name}!</h3>
                    <p className="text-[11px] text-white/60 font-light mt-0.5">Terima kasih atas kecintaan Anda pada tradisi kami.</p>
                  </div>
                </div>
                
                <div className="w-full sm:w-auto bg-white/10 backdrop-blur-sm border border-white/10 rounded-2xl p-4 flex items-center justify-between sm:justify-start gap-5 shrink-0">
                  <div className="text-left">
                    <span className="text-[9px] text-white/50 font-bold uppercase tracking-wider block">Rengganis Wallet</span>
                    <span className="font-serif font-black text-lg text-gold block mt-0.5">Rp {(member.balance || 0).toLocaleString('id-ID')}</span>
                  </div>
                  <Link href="/riwayat-order">
                    <span className="bg-gold hover:bg-goldHover active:scale-95 text-primary text-xs font-bold px-4 py-2.5 rounded-xl transition-all shadow-lg shadow-gold/30 shrink-0 block cursor-pointer">
                      + Top-Up 🪙
                    </span>
                  </Link>
                </div>
              </div>
            </div>
          ) : (
            /* Guest — Premium Green Welcome Card */
            <div className="bg-gradient-to-br from-primary via-[#1a6b38] to-primaryHover rounded-[1.75rem] p-5 sm:p-7 shadow-2xl shadow-primary/30 border border-white/10 relative overflow-hidden flex flex-col justify-between h-full min-h-[160px]">
              {/* Batik texture overlay */}
              <div className="absolute inset-0 opacity-[0.04] bg-[url('https://www.transparenttextures.com/patterns/batik-subtle.png')] pointer-events-none"></div>
              {/* Subtle glow */}
              <div className="absolute -top-20 -right-20 w-60 h-60 bg-gold/10 rounded-full blur-3xl pointer-events-none"></div>
              
              <div className="relative z-10 flex flex-col sm:flex-row items-center justify-between gap-5 h-full">
                <div className="flex items-center gap-4 text-left">
                  {/* Brand Logo Glassmorphism in Welcome Card */}
                  <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full overflow-hidden relative border border-white/15 shadow-inner shrink-0 flex items-center justify-center bg-white/15 backdrop-blur-sm">
                    <Image src={branding.logoImageUrl || '/icon.jpg'} alt="Logo Rengganis" fill className="object-cover" unoptimized />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-gold uppercase tracking-wider block">✦ Selamat Datang</span>
                    <h3 className="font-serif font-black text-lg sm:text-xl text-white mt-0.5">Dawet Beras Asli Suroboyo</h3>
                    <p className="text-[11px] text-white/60 font-light mt-0.5">Pesan-antar mudah & kumpulkan cashback point.</p>
                  </div>
                </div>
                
                <div className="w-full sm:w-auto flex gap-2 shrink-0">
                  <Link href="/membership/login" className="flex-1">
                    <span className="w-full bg-white/10 hover:bg-white/20 active:scale-95 text-white border border-white/20 text-xs font-bold px-5 py-3 rounded-xl transition-all backdrop-blur-sm text-center block cursor-pointer">
                      Masuk
                    </span>
                  </Link>
                  <Link href="/membership/daftar" className="flex-1">
                    <span className="w-full bg-gold hover:bg-goldHover active:scale-95 text-primary text-xs font-bold px-5 py-3 rounded-xl transition-all shadow-lg shadow-gold/30 text-center block cursor-pointer">
                      Daftar 🚀
                    </span>
                  </Link>
                </div>
              </div>
            </div>
          )}

          {/* BRAND DIGITAL LOYALTY PROMO BANNER SECTION */}
          <div className="bg-[#0B251A] rounded-[1.75rem] p-5 sm:p-7 border-2 border-gold/45 relative overflow-hidden shadow-xl shadow-emerald-950/20 flex flex-col justify-between h-full min-h-[160px]">
            {/* Batik design pattern */}
            <div className="absolute inset-0 opacity-[0.05] bg-[url('https://www.transparenttextures.com/patterns/batik-subtle.png')] pointer-events-none"></div>
            {/* Circular Gold Glows */}
            <div className="absolute top-[-40%] left-[-10%] w-60 h-60 bg-emerald-600/10 rounded-full blur-3xl pointer-events-none"></div>
            <div className="absolute bottom-[-30%] right-[-10%] w-60 h-60 bg-gold/5 rounded-full blur-3xl pointer-events-none"></div>

            <div className="relative z-10 flex flex-col sm:flex-row items-center justify-between gap-5 h-full text-center sm:text-left">
              <div className="flex flex-col sm:flex-row items-center gap-4">
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-gradient-to-br from-gold to-amber-500 text-emerald-950 flex items-center justify-center text-xl sm:text-2xl shadow-lg border border-white/20 shrink-0 font-serif font-black animate-pulse">
                  🏵️
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-gold uppercase tracking-wider block font-sans">✦ RENGGANIS DIGITAL LOYALTY ✦</span>
                  <h4 className="font-serif font-black text-sm sm:text-base text-white leading-snug">
                    Kumpulkan Stempel Rengganis!
                  </h4>
                  <p className="text-[11px] text-white/90 font-medium leading-relaxed max-w-sm">
                    Pindai QR Code di gelas atau kasir. **Setiap kelipatan 25 stempel otomatis gratis 1 Gelas Dawet Original!**
                  </p>
                </div>
              </div>
              
              <Link href="/stempel" className="w-full sm:w-auto shrink-0">
                <span className="w-full sm:w-auto py-3 px-4 bg-gradient-to-r from-gold to-amber-500 hover:from-goldHover hover:to-gold active:scale-95 text-emerald-950 font-black text-[10px] sm:text-xs uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-gold/25 flex items-center justify-center gap-2 cursor-pointer border border-gold/30">
                  📸 Pindai & Klaim
                </span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* QUICK ORDER OPTIONS SECTION (Ambil Sendiri / Kirim Kurir cards - Side by Side) */}
      <section className="max-w-5xl mx-auto px-6 mb-16">
        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          {/* Card 1: Pick Up */}
          <div 
            onClick={() => {
              const el = document.getElementById('katalog-menu');
              if (el) el.scrollIntoView({ behavior: 'smooth' });
              setToastMessage('🛍️ Mode "Ambil Sendiri" dipilih! Halaman diarahkan langsung ke menu katalog kami.');
              setTimeout(() => setToastMessage(null), 4000);
            }}
            className="bg-white rounded-2xl sm:rounded-3xl p-3 sm:p-5 border border-gold/25 hover:border-gold cursor-pointer shadow-sm hover:shadow-md transition-all hover:-translate-y-0.5 flex flex-col justify-between min-h-[140px] sm:min-h-[160px] overflow-hidden relative"
          >
            <div className="absolute right-0 bottom-0 w-16 h-16 bg-[url('https://ilzsersccqjprdegvalw.supabase.co/storage/v1/object/public/nota-struk/batik.jpg')] bg-repeat opacity-[0.03] pointer-events-none rounded-tl-full"></div>
            
            <div className="text-left relative z-10 flex flex-col h-full justify-between">
              <div>
                <span className="bg-gold/15 text-goldHover border border-gold/20 px-1.5 sm:px-2.5 py-0.5 rounded text-[8px] sm:text-[9px] font-bold uppercase tracking-wider mb-1 inline-block">
                  Pick-Up
                </span>
                <h4 className="font-serif font-black text-xs sm:text-base text-primaryHover leading-tight">Ambil Sendiri</h4>
                <p className="text-[9px] sm:text-[11px] text-gray-500 font-light mt-0.5 leading-tight">
                  Pesan dulu tanpa antre di kedai.
                </p>
              </div>
              <div className="text-xl sm:text-2xl bg-gold/10 w-8 h-8 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center shadow-inner self-end mt-2">
                🛍️
              </div>
            </div>
          </div>

          {/* Card 2: Delivery */}
          <div 
            onClick={() => {
              const el = document.getElementById('katalog-menu');
              if (el) el.scrollIntoView({ behavior: 'smooth' });
              setToastMessage('🛵 Mode "Kirim Kurir" dipilih! Silakan pilih menu Rengganis kesukaan Anda.');
              setTimeout(() => setToastMessage(null), 4000);
            }}
            className="bg-white rounded-2xl sm:rounded-3xl p-3 sm:p-5 border border-primary/25 hover:border-primary cursor-pointer shadow-sm hover:shadow-md transition-all hover:-translate-y-0.5 flex flex-col justify-between min-h-[140px] sm:min-h-[160px] overflow-hidden relative"
          >
            <div className="absolute right-0 bottom-0 w-16 h-16 bg-[url('https://ilzsersccqjprdegvalw.supabase.co/storage/v1/object/public/nota-struk/batik.jpg')] bg-repeat opacity-[0.03] pointer-events-none rounded-tl-full"></div>
            
            <div className="text-left relative z-10 flex flex-col h-full justify-between">
              <div>
                <span className="bg-primary/10 text-primary border border-primary/10 px-1.5 sm:px-2.5 py-0.5 rounded text-[8px] sm:text-[9px] font-bold uppercase tracking-wider mb-1 inline-block">
                  Delivery
                </span>
                <h4 className="font-serif font-black text-xs sm:text-base text-primaryHover leading-tight">Antar Kurir</h4>
                <p className="text-[9px] sm:text-[11px] text-gray-500 font-light mt-0.5 leading-tight">
                  Kirim lezat segar ke depan pintu Anda.
                </p>
              </div>
              <div className="text-xl sm:text-2xl bg-primary/10 w-8 h-8 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center shadow-inner self-end mt-2">
                🛵
              </div>
            </div>
          </div>
        </div>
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
            
            <div className="grid grid-cols-1 gap-4">
              {homeLoading ? (
                // Premium Shimmering Skeleton cards while Supabase loads
                Array.from({ length: 4 }).map((_, idx) => (
                  <div key={idx} className="bg-white rounded-[32px] p-5 border border-gray-100 shadow-sm flex gap-4 animate-pulse">
                    <div className="w-24 h-24 bg-gray-100 rounded-3xl shrink-0"></div>
                    <div className="flex-1 space-y-3 py-1">
                      <div className="h-4 bg-gray-100 rounded-md w-1/3"></div>
                      <div className="h-3 bg-gray-100 rounded-md w-3/4"></div>
                      <div className="h-3 bg-gray-100 rounded-md w-1/2"></div>
                      <div className="flex justify-between items-center pt-2">
                        <div className="h-5 bg-gray-100 rounded-md w-1/5"></div>
                        <div className="h-9 bg-gray-100 rounded-2xl w-28"></div>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                products.filter(p => p.isAvailable).map((product) => {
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
              })
            )}
            </div>
          </div>

          {/* Program Rengganis Sidebar (Takes 1 Column on LG) */}
          <div className="bg-[#FAF8F5] rounded-[32px] p-6 border border-gray-150 shadow-md sticky top-24 relative overflow-hidden space-y-5">
            {/* Elegant Batik Top stripe */}
            <div className="absolute top-0 left-0 right-0 h-2 bg-repeat-x opacity-95 bg-[url('https://ilzsersccqjprdegvalw.supabase.co/storage/v1/object/public/nota-struk/batik.jpg')]"></div>
            
            <div className="pt-2 flex items-center gap-2 border-b pb-3 border-gray-200/60">
              <span className="text-emerald-800 text-sm">❈</span>
              <h3 className="text-xs font-bold text-emerald-800 uppercase tracking-widest font-serif">
                PROGRAM RENGGANIS
              </h3>
            </div>

            {/* 0. Pasar Rengganis Card (Featured B2B Corporate) */}
            <div className="bg-gradient-to-br from-[#173F2B] to-[#214D35] text-white rounded-2xl p-5 border border-[#C99A45]/40 shadow-md space-y-3 hover:shadow-xl transition-all duration-200 flex flex-col justify-between relative overflow-hidden">
              <div className="absolute top-0 right-0 bg-[#C99A45] text-[#173F2B] text-[8px] font-black uppercase tracking-wider px-3 py-1 rounded-bl-xl shadow">
                Paket Spesial B2B
              </div>
              <div className="space-y-2 pt-1">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-white/10 text-[#E1BD73] rounded-xl flex items-center justify-center text-lg font-serif border border-[#C99A45]/30">
                    🏢
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white font-serif">Pasar Rengganis</h4>
                    <span className="text-[9px] font-bold text-[#E1BD73] uppercase tracking-wider bg-white/10 px-2 py-0.5 rounded-full mt-0.5 inline-block border border-[#C99A45]/20">
                      Corporate All-In Visit
                    </span>
                  </div>
                </div>
                <p className="text-xs text-[#DDD6CA] font-light leading-relaxed">
                  Live station estetik di kantor, sistem kupon rapi, 5 varian, dan 100% terima beres tanpa repot.
                </p>
              </div>
              <Link
                href="/pasar-rengganis"
                className="text-xs font-black text-[#E1BD73] hover:text-white transition-colors flex items-center gap-1.5 pt-2 self-start hover:translate-x-0.5 transition-transform"
              >
                <span>Buka digital brochure</span>
                <span className="text-xs">&rarr;</span>
              </Link>
            </div>

            {/* 1. Paket Adol Dawet Card */}
            <div className="bg-white rounded-2xl p-5 border border-gray-150/60 shadow-sm space-y-3 hover:shadow-md transition-all duration-200 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-emerald-50 text-emerald-700 rounded-xl flex items-center justify-center text-lg font-serif">
                    🏛️
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-gray-800 font-serif">Paket Adol Dawet</h4>
                    <span className="text-[9px] font-bold text-emerald-700 uppercase tracking-wider bg-emerald-50 px-2.5 py-0.5 rounded-full mt-0.5 inline-block">
                      Catering Adat & Korporat
                    </span>
                  </div>
                </div>
                <p className="text-xs text-gray-500 font-light leading-relaxed">
                  Sajikan dawet keraton di hari istimewa — akad, resepsi, siraman, unduh mantu, hingga acara instansi.
                </p>
              </div>
              <button 
                onClick={() => setActiveProgramModal('adol_dawet')}
                className="text-xs font-bold text-emerald-800 hover:text-emerald-700 transition-colors flex items-center gap-1.5 pt-2 self-start hover:translate-x-0.5 transition-transform"
              >
                <span>Lihat paket lengkap</span>
                <span className="text-xs">&rarr;</span>
              </button>
            </div>

            {/* 2. Jualan dari Rumah Card */}
            <div className="bg-white rounded-2xl p-5 border border-gray-150/60 shadow-sm space-y-3 hover:shadow-md transition-all duration-200 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-amber-50 text-amber-800 rounded-xl flex items-center justify-center text-lg font-serif">
                    🏠
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-gray-800 font-serif">Jualan dari Rumah</h4>
                    <span className="text-[9px] font-bold text-amber-800 uppercase tracking-wider bg-amber-50 px-2.5 py-0.5 rounded-full mt-0.5 inline-block">
                      Kemitraan Ibu Rumah Tangga
                    </span>
                  </div>
                </div>
                <p className="text-xs text-gray-500 font-light leading-relaxed">
                  Titipkan kulkas, raih penghasilan. Produk dari Rengganis, kamu yang melayani, kami fasilitasi banner & listing online.
                </p>
              </div>
              <button 
                onClick={() => setActiveProgramModal('jualan_rumah')}
                className="text-xs font-bold text-amber-800 hover:text-amber-700 transition-colors flex items-center gap-1.5 pt-2 self-start hover:translate-x-0.5 transition-transform"
              >
                <span>Daftar jadi mitra</span>
                <span className="text-xs">&rarr;</span>
              </button>
            </div>

            {/* 3. Rengganis Affiliate Card */}
            <div className="bg-white rounded-2xl p-5 border border-gray-150/60 shadow-sm space-y-3 hover:shadow-md transition-all duration-200 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-indigo-50 text-indigo-700 rounded-xl flex items-center justify-center text-lg font-serif">
                    🔗
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-gray-800 font-serif">Rengganis Affiliate</h4>
                    <span className="text-[9px] font-bold text-indigo-700 uppercase tracking-wider bg-indigo-50 px-2.5 py-0.5 rounded-full mt-0.5 inline-block">
                      Content Creator
                    </span>
                  </div>
                </div>
                <p className="text-xs text-gray-500 font-light leading-relaxed">
                  Konten kamu, komisi nyata. Promosikan dawet botol Rengganis dan raih Rp 1.000–1.500 per botol terjual.
                </p>
              </div>
              <button 
                onClick={() => setActiveProgramModal('affiliate')}
                className="text-xs font-bold text-indigo-800 hover:text-indigo-700 transition-colors flex items-center gap-1.5 pt-2 self-start hover:translate-x-0.5 transition-transform"
              >
                <span>Gabung sekarang</span>
                <span className="text-xs">&rarr;</span>
              </button>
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
                <div className="w-12 h-12 rounded-full overflow-hidden relative shadow bg-white shrink-0 border border-white/20">
                  <Image 
                    src={branding.logoImageUrl || '/icon.jpg'} 
                    alt="Logo" 
                    fill 
                    className="object-cover"
                    unoptimized
                  />
                </div>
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
                  <Link href="/pasar-rengganis">
                    <span className="hover:text-gold transition-colors cursor-pointer flex items-center gap-2">🏢 Pasar Rengganis (Corporate)</span>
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

      {/* Premium Program Details Overlay Modals */}
      <ProgramDetailsModal
        isOpen={activeProgramModal !== null}
        program={activeProgramModal}
        onClose={() => setActiveProgramModal(null)}
      />
    </main>
  );
}
