'use client';
import { ProductCard } from '@/components/ProductCard';
import { useEffect, useState, useRef } from 'react';
import { db, Product, Member, BrandingSettings, PromoBanner } from '@/lib/db';
import Link from 'next/link';
import Image from 'next/image';

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [member, setMember] = useState<Member | null>(null);
  const [branding, setBranding] = useState<BrandingSettings>({
    logoText: 'Dawet Rengganis',
    logoLetter: 'R',
    address: 'Jl Bratang Gede No.30, Surabaya',
    hours: '08.00 - 21.00'
  });
  const [promoBanners, setPromoBanners] = useState<PromoBanner[]>([]);
  
  // Slider State
  const [activeSlide, setActiveSlide] = useState(0);
  const slideTimer = useRef<NodeJS.Timeout | null>(null);

  // Event Tabs State
  const [activeTab, setActiveTab] = useState<'wedding' | 'corporate' | 'rider'>('wedding');

  useEffect(() => {
    const load = async () => {
      setProducts(await db.getProducts());
      setMember(db.getCurrentMember());
      try {
        const brand = db.getBranding();
        if (brand) setBranding(brand);
        const banners = db.getPromoBanners();
        if (banners) setPromoBanners(banners);
      } catch (err) {
        console.error('Gagal memuat branding & banner', err);
      }
    };
    load();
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

  return (
    <main className="min-h-screen pb-20 bg-ivory">
      {/* Top Shop Info Bar */}
      <div className="bg-primary text-ivory text-xs py-2 px-6 border-b border-white/10">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-2">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5 font-light">
              📍 <strong className="font-medium text-gold">Kedai Bratang Gede:</strong> {branding.address}
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5 font-light">
              🕒 <strong className="font-medium text-gold">Jam Buka:</strong> {branding.hours} WIB
            </span>
          </div>
        </div>
      </div>

      {/* Navigation Header */}
      <header className="bg-white border-b border-gray-100 py-4 px-6 sticky top-0 z-50 backdrop-blur bg-white/90 shadow-sm">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <Link href="/">
            <div className="flex items-center gap-2 cursor-pointer">
              {/* Logogram */}
              {branding.logoImageUrl ? (
                <div className="w-8 h-8 rounded-full overflow-hidden relative shadow-sm border border-gray-100 shrink-0">
                  <Image 
                    src={branding.logoImageUrl} 
                    alt="Logo" 
                    fill 
                    className="object-cover"
                    unoptimized
                  />
                </div>
              ) : (
                <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-gold font-bold font-serif shadow-sm shrink-0">
                  {branding.logoLetter}
                </div>
              )}
              <span className="font-serif font-bold text-xl text-primary hover:text-primaryHover transition-colors">
                {branding.logoText}
              </span>
            </div>
          </Link>
          
          <div className="flex items-center gap-4 text-sm font-medium">
            {member ? (
              <>
                <span className="text-gray-600 hidden md:inline">Rahayu, <strong className="text-primary">{member.name}</strong></span>
                <Link href="/riwayat-order">
                  <span className="text-primary hover:text-goldHover cursor-pointer">Riwayat Order</span>
                </Link>
                <button 
                  onClick={handleLogout}
                  className="text-red-600 hover:text-red-700 font-medium"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link href="/membership/login">
                  <span className="text-gray-600 hover:text-primary cursor-pointer">Masuk Member</span>
                </Link>
                <Link href="/membership/daftar">
                  <span className="bg-primary text-ivory px-4 py-2 rounded-lg hover:bg-goldHover transition-colors cursor-pointer">
                    Daftar
                  </span>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="bg-primary text-ivory py-16 px-6 rounded-b-[2rem] mb-10 shadow-md relative overflow-hidden text-center md:text-left">
        <div className="absolute inset-0 opacity-10 bg-[url('https://www.transparenttextures.com/patterns/batik-subtle.png')]"></div>
        <div className="relative z-10 max-w-4xl mx-auto flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="flex-1">
            <span className="bg-gold/20 text-gold border border-gold/30 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider mb-4 inline-block">
              Modern Nusantara Lifestyle
            </span>
            <h1 className="text-4xl md:text-6xl font-serif font-bold mb-4 mt-2">{branding.logoText}</h1>
            <p className="text-lg md:text-xl font-light opacity-90 leading-relaxed max-w-xl">
              Perpaduan kesegaran dawet premium keraton Nusantara bersanding manis dengan gaya hidup urban modern.
            </p>
          </div>
        </div>
      </section>

      {/* Balanced Promo Banner Slider (GoFood Style) */}
      <section className="max-w-6xl mx-auto px-6 mb-12">
        {promoBanners.length > 0 ? (
          <div className="relative w-full h-44 sm:h-52 md:h-64 rounded-3xl overflow-hidden shadow-md group">
            {/* Banner Images */}
            {promoBanners.map((banner, index) => (
              <div 
                key={banner.id}
                className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
                  activeSlide === index ? 'opacity-100 z-10' : 'opacity-0 z-0'
                }`}
              >
                <Image 
                  src={banner.imageUrl} 
                  alt={banner.title} 
                  fill 
                  className="object-cover brightness-[0.4]"
                  priority={index === 0}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"></div>
                
                {/* Text Info */}
                <div className="absolute bottom-6 left-6 right-6 md:left-12 md:right-12 z-20 text-white">
                  <span className="bg-gold text-primary font-bold text-[10px] px-2.5 py-1 rounded-md uppercase tracking-wider mb-2.5 inline-block">
                    {banner.tag}
                  </span>
                  <h3 className="text-xl md:text-3xl font-serif font-bold mb-1 md:mb-2">{banner.title}</h3>
                  <p className="text-xs md:text-sm text-gray-200 font-light max-w-xl">{banner.subtitle}</p>
                </div>
              </div>
            ))}

            {/* Nav Controls */}
            <button 
              onClick={handlePrevSlide}
              className="absolute left-4 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/20 hover:bg-white/40 backdrop-blur text-white flex items-center justify-center z-30 transition-colors"
            >
              &larr;
            </button>
            <button 
              onClick={handleNextSlide}
              className="absolute right-4 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/20 hover:bg-white/40 backdrop-blur text-white flex items-center justify-center z-30 transition-colors"
            >
              &rarr;
            </button>

            {/* Indicators */}
            <div className="absolute bottom-4 right-6 z-30 flex gap-1.5">
              {promoBanners.map((_, index) => (
                <button
                  key={index}
                  onClick={() => setActiveSlide(index)}
                  className={`w-2.5 h-2.5 rounded-full transition-all ${
                    activeSlide === index ? 'bg-gold w-6' : 'bg-white/40'
                  }`}
                />
              ))}
            </div>
          </div>
        ) : (
          <div className="w-full h-44 sm:h-52 md:h-64 rounded-3xl bg-gray-100 animate-pulse flex items-center justify-center">
            <span className="text-gray-400 text-sm font-light">Memuat banner promo...</span>
          </div>
        )}
      </section>

      {/* Main Grid: Catalog Menu & Event Booking */}
      <section className="max-w-6xl mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 items-start">
          
          {/* Catalog Menu (Takes 2 Columns on LG) */}
          <div className="lg:col-span-2">
            <div className="mb-8">
              <h2 className="text-3xl font-serif font-bold text-primaryHover">Menu Favorit Rengganis</h2>
              <p className="text-sm text-gray-500 font-light mt-1">Sajian dawet segar dengan bahan premium, dibuat segar setiap hari.</p>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {products.filter(p => p.isAvailable).map((product) => (
                <ProductCard key={product.id} {...product} />
              ))}
            </div>
          </div>

          {/* Event Booking Module (Takes 1 Column on LG) */}
          <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-lg sticky top-24">
            <span className="text-[10px] font-bold text-goldHover uppercase tracking-wider bg-gold/10 px-3 py-1 rounded-full mb-3 inline-block">
              Event & Booking khusus
            </span>
            <h3 className="text-2xl font-serif font-bold text-primaryHover mb-1">Paket Acara Rengganis</h3>
            <p className="text-xs text-gray-500 font-light mb-6">Nikmati kesegaran otentik dawet kami langsung di acara penting Anda.</p>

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
        <div className="absolute inset-0 opacity-5 bg-[url('https://www.transparenttextures.com/patterns/batik-subtle.png')] pointer-events-none"></div>
        
        <div className="max-w-6xl mx-auto relative z-10">
          {/* Trust Badges Bar */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pb-12 mb-12 border-b border-white/10 text-center md:text-left">
            <div className="flex flex-col sm:flex-row items-center gap-4 bg-white/5 backdrop-blur p-5 rounded-2xl border border-white/5">
              <span className="text-3xl">🌴</span>
              <div>
                <h4 className="font-serif font-bold text-gold text-sm">100% Gula Aren Murni</h4>
                <p className="text-[11px] text-gray-300 font-light mt-0.5">Tanpa pemanis buatan, manis legit alami kualitas premium keraton.</p>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row items-center gap-4 bg-white/5 backdrop-blur p-5 rounded-2xl border border-white/5">
              <span className="text-3xl">🍃</span>
              <div>
                <h4 className="font-serif font-bold text-gold text-sm">Pandan Suji Alami</h4>
                <p className="text-[11px] text-gray-300 font-light mt-0.5">Warna hijau alami dan aroma harum khas daun suji asli perasan segar.</p>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row items-center gap-4 bg-white/5 backdrop-blur p-5 rounded-2xl border border-white/5">
              <span className="text-3xl">🕌</span>
              <div>
                <h4 className="font-serif font-bold text-gold text-sm">Resep Turun Temurun</h4>
                <p className="text-[11px] text-gray-300 font-light mt-0.5">Warisan cita rasa otentik Nusantara dengan standar higienis modern.</p>
              </div>
            </div>
          </div>

          {/* Main Footer Content */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mb-12">
            {/* Column 1: Brand Info */}
            <div className="md:col-span-2 space-y-4">
              <div className="flex items-center gap-2">
                {branding.logoImageUrl ? (
                  <div className="w-10 h-10 rounded-full overflow-hidden relative shadow bg-white shrink-0 border border-white/20">
                    <Image 
                      src={branding.logoImageUrl} 
                      alt="Logo" 
                      fill 
                      className="object-cover"
                      unoptimized
                    />
                  </div>
                ) : (
                  <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-primary font-bold font-serif shadow text-lg shrink-0">
                    {branding.logoLetter}
                  </div>
                )}
                <span className="font-serif font-bold text-2xl text-white">
                  {branding.logoText}
                </span>
              </div>
              <p className="text-xs text-gray-300 font-light leading-relaxed max-w-sm">
                Dawet Rengganis menghadirkan kemewahan cita rasa minuman tradisional keraton Nusantara ke dalam gaya hidup urban modern. Setiap tetesnya adalah komitmen kesegaran murni terbaik.
              </p>
              <div className="pt-2">
                <span className="text-[10px] font-bold text-gold uppercase tracking-wider bg-gold/10 px-3.5 py-1.5 rounded-full border border-gold/20">
                  Outlet Resmi Surabaya
                </span>
              </div>
            </div>

            {/* Column 2: Quick Order Navigation */}
            <div>
              <h4 className="font-serif font-bold text-gold text-md mb-4">Pesan & Layanan</h4>
              <ul className="space-y-2.5 text-xs text-gray-300 font-light">
                <li>
                  <Link href="/#menu-section">
                    <span className="hover:text-gold transition-colors cursor-pointer flex items-center gap-1.5">🥤 Catalog Menu</span>
                  </Link>
                </li>
                <li>
                  <Link href="/membership/daftar">
                    <span className="hover:text-gold transition-colors cursor-pointer flex items-center gap-1.5">👥 Daftar Member</span>
                  </Link>
                </li>
                <li>
                  <a href={getWhatsAppLink()} target="_blank" rel="noopener noreferrer" className="hover:text-gold transition-colors flex items-center gap-1.5">
                    🎉 Paket Wedding & Event
                  </a>
                </li>
                <li>
                  <a href="https://wa.me/6285231954540" target="_blank" rel="noopener noreferrer" className="hover:text-gold transition-colors flex items-center gap-1.5">
                    🛵 Delivery Instant
                  </a>
                </li>
              </ul>
            </div>

            {/* Column 3: Contact & Hours */}
            <div>
              <h4 className="font-serif font-bold text-gold text-md mb-4">Kontak & Hubungi</h4>
              <ul className="space-y-3 text-xs text-gray-300 font-light">
                <li className="flex items-start gap-2">
                  <span>📍</span>
                  <span>{branding.address}</span>
                </li>
                <li className="flex items-center gap-2">
                  <span>🕒</span>
                  <span>Setiap Hari: {branding.hours} WIB</span>
                </li>
                <li className="flex items-center gap-2">
                  <span>💬</span>
                  <a href="https://wa.me/6285231954540" target="_blank" rel="noopener noreferrer" className="hover:text-gold transition-colors font-medium text-white">
                    0852-3195-4540
                  </a>
                </li>
              </ul>
            </div>
          </div>

          {/* Social Proof & Bottom Bar */}
          <div className="pt-8 border-t border-white/10 flex flex-col sm:flex-row justify-between items-center gap-4 text-xs text-gray-400 font-light">
            <p>&copy; {new Date().getFullYear()} {branding.logoText}. Hak Cipta Dilindungi Undang-Undang.</p>
            <div className="flex gap-4">
              <a href="#" className="hover:text-gold transition-colors">Instagram</a>
              <a href="#" className="hover:text-gold transition-colors">TikTok</a>
              <a href="#" className="hover:text-gold transition-colors">WhatsApp</a>
            </div>
          </div>
        </div>
      </footer>
    </main>
  );
}

