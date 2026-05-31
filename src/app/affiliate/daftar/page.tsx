'use client';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { useState, Suspense, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { db } from '@/lib/db';

function RegisterAffiliateForm() {
  const router = useRouter();
  
  // Registration data states
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>(['tiktok']);
  const [platformUsernames, setPlatformUsernames] = useState<Record<string, string>>({
    tiktok: '',
    instagram: '',
    shopee: '',
    whatsapp: ''
  });
  
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [registeredAffiliate, setRegisteredAffiliate] = useState<any | null>(null);
  
  // Branding states
  const [bannerUrl, setBannerUrl] = useState('/hero-banner.jpg');

  useEffect(() => {
    // Fetch banner URL from local storage or remote Supabase sync
    const branding = db.getBranding();
    if (branding.affiliateBannerUrl) {
      setBannerUrl(branding.affiliateBannerUrl);
    }

    const handleSync = () => {
      const freshBranding = db.getBranding();
      if (freshBranding.affiliateBannerUrl) {
        setBannerUrl(freshBranding.affiliateBannerUrl);
      }
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('rengganis_branding_synced', handleSync);
    }
    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('rengganis_branding_synced', handleSync);
      }
    };
  }, []);

  const togglePlatform = (platform: string) => {
    if (selectedPlatforms.includes(platform)) {
      // Keep at least one platform selected
      if (selectedPlatforms.length > 1) {
        setSelectedPlatforms(selectedPlatforms.filter(p => p !== platform));
      }
    } else {
      setSelectedPlatforms([...selectedPlatforms, platform]);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    // Validation: Nama, No.WA, and Platform are required
    if (!name.trim()) {
      setError('Nama Lengkap wajib diisi.');
      setIsLoading(false);
      return;
    }
    if (!phone.trim()) {
      setError('Nomor WhatsApp wajib diisi.');
      setIsLoading(false);
      return;
    }
    if (selectedPlatforms.length === 0) {
      setError('Pilih minimal satu Platform Utama Anda.');
      setIsLoading(false);
      return;
    }

    // Dynamic Username validations per platform
    for (const platform of selectedPlatforms) {
      const u = platformUsernames[platform]?.trim();
      if (!u) {
        const platLabel = platform === 'tiktok' ? 'TikTok' : platform === 'instagram' ? 'Instagram' : platform === 'shopee' ? 'Shopee' : 'Grup WA';
        setError(`Harap isi nama akun / tautan untuk platform ${platLabel} Anda.`);
        setIsLoading(false);
        return;
      }
    }

    // Prepare platform and usernames payload
    const selectedPlatformsString = selectedPlatforms.join(', ');
    const usernamesString = selectedPlatforms.map(p => {
      const platLabel = p === 'tiktok' ? 'TikTok' : p === 'instagram' ? 'Instagram' : p === 'shopee' ? 'Shopee' : 'Grup WA';
      return `${platLabel}: ${platformUsernames[p].trim()}`;
    }).join(' | ');

    try {
      const res = await fetch('/api/affiliate/manage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'register',
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim(),
          platform: selectedPlatformsString, // Saved as string metadata
          username: usernamesString
        })
      });

      const data = await res.json();
      if (!data.success) {
        setError(data.error || 'Gagal mendaftarkan kemitraan.');
        setIsLoading(false);
        return;
      }

      setRegisteredAffiliate(data.affiliate);
      
      // Store registered code in localStorage
      if (typeof window !== 'undefined') {
        localStorage.setItem('rengganis_my_affiliate', JSON.stringify(data.affiliate));
      }
    } catch (err: any) {
      setError(err.message || 'Terjadi kesalahan sistem saat pendaftaran.');
    } finally {
      setIsLoading(false);
    }
  };

  if (registeredAffiliate) {
    return (
      <div className="max-w-2xl w-full bg-white rounded-3xl shadow-xl p-8 border border-gray-150 relative overflow-hidden animate-in fade-in duration-300">
        {/* Decorative top accent */}
        <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-emerald-700 via-gold to-emerald-800"></div>
        
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center text-3xl mx-auto mb-4 animate-bounce">
            🎉
          </div>
          <span className="font-serif italic text-gold text-lg">Pendaftaran Sukses!</span>
          <h2 className="text-3xl font-serif font-bold text-[#04342C] mt-1">Selamat bergabung, {registeredAffiliate.name}!</h2>
          <p className="text-sm text-gray-500 font-light mt-2">
            Pendaftaran Anda di Batch 1 telah berhasil diproses. Selamat datang di Pasukan Kemitraan Dawet Rengganis!
          </p>
        </div>

        {/* Affiliate Codes Widget */}
        <div className="bg-gray-50 rounded-2xl p-6 border border-gray-100 space-y-4 mb-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-white p-4 rounded-xl border border-gray-150/60 text-center shadow-sm">
              <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Kode Referral Anda</span>
              <span className="text-xl font-mono font-bold text-[#04342C] block mt-1">{registeredAffiliate.code}</span>
            </div>
            <div className="bg-white p-4 rounded-xl border border-gray-150/60 text-center shadow-sm">
              <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Kode Kupon Anda</span>
              <span className="text-xl font-mono font-bold text-goldHover block mt-1">{registeredAffiliate.coupon_code}</span>
            </div>
          </div>
          <p className="text-xs text-gray-400 text-center font-light leading-relaxed">
            Kode referral di atas otomatis mengidentifikasi tautan klik Anda, sedangkan kode kupon dapat dibagikan untuk potongan harga instan bagi pelanggan Anda.
          </p>
        </div>

        {/* Action Buttons with High Engagement Focus */}
        <div className="space-y-4">
          <a
            href="https://chat.whatsapp.com/K7lXv2N6Y5oEaDawetRengganis" 
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-4 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white font-bold text-center rounded-2xl transition-all shadow-lg shadow-emerald-600/30 flex items-center justify-center gap-3 text-base"
          >
            <span className="text-xl">💬</span>
            Gabung Grup WA Bimbingan Premium
          </a>
          
          <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-100 text-center">
            <p className="text-xs text-emerald-800 font-medium leading-relaxed">
              ⚠️ <strong>Penting:</strong> Di dalam grup WhatsApp eksklusif Batch 1 ini, tim promosi Rengganis akan membagikan <strong>Outreach Copywriting Kit</strong> harian, caption status WA siap pakai, foto aset HD, serta bimbingan coaching promosi gratis!
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-gray-150">
            <Link href={`/affiliate/dashboard?code=${registeredAffiliate.code}`} className="w-full">
              <button className="w-full py-3.5 bg-primary hover:bg-primaryHover text-white font-bold text-sm rounded-xl transition-all shadow-md">
                🖥️ Buka Dashboard Afiliasi
              </button>
            </Link>
            <Link href="/" className="w-full">
              <button className="w-full py-3.5 bg-gray-100 hover:bg-gray-250 text-gray-700 font-bold text-sm rounded-xl transition-all border border-gray-200">
                🏪 Kembali ke Beranda
              </button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl w-full bg-[#FAF8F5] rounded-[2rem] shadow-2xl border border-gray-200/80 relative overflow-hidden flex flex-col font-sans">
      
      {/* 1. HERO IMAGE BANNER SLOT (1920 x 640 Pixel / Aspect 3:1) */}
      <div className="relative w-full aspect-[3/1] bg-[#04342C] overflow-hidden">
        {/* Render a beautiful placeholder banner */}
        <Image 
          src={bannerUrl} 
          alt="Dawet Rengganis Affiliate Program Banner" 
          fill 
          className="object-cover" 
          priority 
          unoptimized 
        />
        {/* Absolute spec label */}
        <div className="absolute inset-0 bg-black/15 hover:bg-black/0 transition-colors flex items-end p-4">
          <span className="text-[10px] text-white/70 bg-black/50 px-2 py-1 rounded font-mono border border-white/10">
            Slot Banner Header: 1920x640 px (Rasio 3:1)
          </span>
        </div>
      </div>

      {/* 2. BODY CONTENT SECTION - Larger & Ultra Clean Typography */}
      <div className="p-6 md:p-8 space-y-6 text-[#1E293B]">

        {/* Urgency Kuota Bar Widget */}
        <div className="bg-[#04342C] border border-[#D4A017] rounded-2xl p-5 flex flex-col sm:flex-row items-center gap-4 justify-between shadow-lg">
          <div className="text-left flex-1 space-y-1">
            <h4 className="text-[#D4A017] font-serif font-bold text-sm flex items-center gap-1.5">
              ⏱️ Pendaftaran Batch 1 Dibuka — Slot Terbatas!
            </h4>
            <p className="text-xs text-[#9FD4BC] font-light leading-relaxed max-w-sm">
              Pendaftar awal diutamakan untuk mendapatkan bimbingan intensif dan alat promosi digital eksklusif dari tim Rengganis.
            </p>
          </div>
          {/* Visual slot pills (5 filled orange, 15 empty green) */}
          <div className="flex gap-1 flex-wrap shrink-0 justify-end max-w-[150px]">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={`f-${i}`} className="w-3.5 h-3.5 rounded-sm bg-[#D4A017] shadow-sm animate-pulse"></div>
            ))}
            {Array.from({ length: 15 }).map((_, i) => (
              <div key={`e-${i}`} className="w-3.5 h-3.5 rounded-sm bg-[#1D9E75]/30"></div>
            ))}
          </div>
        </div>

        {/* Early Bird Benefit Block */}
        <div className="bg-[#EAF3DE] border border-[#97C459]/60 rounded-2xl p-5 shadow-sm space-y-3.5">
          <h4 className="text-sm font-bold text-[#27500A] uppercase tracking-wider flex items-center gap-1.5 font-serif">
            🌟 Keuntungan Eksklusif Batch 1 (Tidak ada di Batch berikutnya):
          </h4>
          <ul className="text-xs md:text-sm text-[#3B6D11] space-y-2.5 font-normal leading-relaxed">
            <li className="flex items-start gap-2.5">
              <span className="font-bold text-emerald-800 text-sm mt-0.5">&#10003;</span>
              <span>Bimbingan coaching intensif tatap muka / online gratis via WhatsApp Group.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="font-bold text-emerald-800 text-sm mt-0.5">&#10003;</span>
              <span>Outreach Digital Promo Kit: caption jualan copy-paste, template IG Story & TikTok, spanduk digital produk resolusi tinggi.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="font-bold text-emerald-800 text-sm mt-0.5">&#10003;</span>
              <span>Prioritas masuk ke Batch 2 secara otomatis dengan persentase komisi yang ditingkatkan.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="font-bold text-emerald-800 text-sm mt-0.5">&#10003;</span>
              <span>Akses langsung tim logistik khusus Rengganis untuk pengiriman instan.</span>
            </li>
          </ul>
        </div>

        {/* How It Works Flow Chart */}
        <div className="space-y-3">
          <span className="text-xs text-gray-500 font-bold uppercase tracking-widest block font-serif">Cara kerjanya</span>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 sm:gap-2 text-center items-start pt-1">
            <div className="space-y-2 flex flex-col items-center">
              <div className="w-8 h-8 rounded-full bg-[#04342C] text-[#9FE1CB] font-bold text-sm flex items-center justify-center shadow-inner">1</div>
              <h5 className="text-xs text-gray-800 font-bold leading-tight">Isi Form</h5>
              <p className="text-xs text-gray-500 font-light leading-relaxed px-2">Gratis, verifikasi instan.</p>
            </div>
            <div className="space-y-2 flex flex-col items-center">
              <div className="w-8 h-8 rounded-full bg-[#04342C] text-[#9FE1CB] font-bold text-sm flex items-center justify-center shadow-inner">2</div>
              <h5 className="text-xs text-gray-800 font-bold leading-tight">Terima Link</h5>
              <p className="text-xs text-gray-500 font-light leading-relaxed px-2">Link referral + kit dikirim via WA.</p>
            </div>
            <div className="space-y-2 flex flex-col items-center">
              <div className="w-8 h-8 rounded-full bg-[#04342C] text-[#9FE1CB] font-bold text-sm flex items-center justify-center shadow-inner">3</div>
              <h5 className="text-xs text-gray-800 font-bold leading-tight">Promosikan</h5>
              <p className="text-xs text-gray-500 font-light leading-relaxed px-2">Bagikan ke medsos atau WhatsApp.</p>
            </div>
            <div className="space-y-2 flex flex-col items-center">
              <div className="w-8 h-8 rounded-full bg-[#04342C] text-[#9FE1CB] font-bold text-sm flex items-center justify-center shadow-inner">4</div>
              <h5 className="text-xs text-gray-800 font-bold leading-tight">Cair Komisi</h5>
              <p className="text-xs text-gray-500 font-light leading-relaxed px-2">Komisi terkumpul dicairkan bulanan.</p>
            </div>
          </div>
        </div>

        {/* Benefits Grid (2x2) */}
        <div className="space-y-3">
          <span className="text-xs text-gray-500 font-bold uppercase tracking-widest block font-serif">Yang kamu dapatkan</span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-white border border-[#ddd8cc] rounded-2xl p-5 shadow-sm space-y-2.5 hover:shadow-md transition-shadow">
              <span className="text-2xl block">💰</span>
              <h4 className="text-sm font-bold text-gray-850">Komisi Mengalir Pasti</h4>
              <p className="text-xs text-gray-600 font-light leading-relaxed">
                Raih komisi bersih <span className="font-semibold text-[#04342C]">Rp 1.000 – Rp 1.500</span> per botol dawet yang berhasil dibeli pelanggan Anda. Tanpa target.
              </p>
            </div>
            <div className="bg-white border border-[#ddd8cc] rounded-2xl p-5 shadow-sm space-y-2.5 hover:shadow-md transition-shadow">
              <span className="text-2xl block">🔒</span>
              <h4 className="text-sm font-bold text-gray-850">Referral Aktif 30 Hari</h4>
              <p className="text-xs text-gray-600 font-light leading-relaxed">
                Sistem menahan *cookies* selama <span className="font-semibold text-[#04342C]">30 hari</span>. Pembelian ulang apa pun dari mereka tetap tercatat atas nama Anda.
              </p>
            </div>
            <div className="bg-white border border-[#ddd8cc] rounded-2xl p-5 shadow-sm space-y-2.5 hover:shadow-md transition-shadow">
              <span className="text-2xl block">👥</span>
              <h4 className="text-sm font-bold text-gray-850">Coaching Langsung</h4>
              <p className="text-xs text-gray-600 font-light leading-relaxed">
                Akses khusus ke WhatsApp Group bersama tim promosi Dawet Rengganis. Dapat kit iklan, foto, & video promosi HD.
              </p>
            </div>
            <div className="bg-white border border-[#ddd8cc] rounded-2xl p-5 shadow-sm space-y-2.5 hover:shadow-md transition-shadow">
              <span className="text-2xl block">💳</span>
              <h4 className="text-sm font-bold text-gray-850">Pencairan Dompet Fleksibel</h4>
              <p className="text-xs text-gray-600 font-light leading-relaxed">
                Saldo dompet Anda terkumpul real-time dan bisa ditarik langsung ke rekening bank atau dompet digital (GoPay, OVO, DANA).
              </p>
            </div>
          </div>
        </div>

        {/* Tiered Commission Grid (3 Columns) */}
        <div className="space-y-3">
          <span className="text-xs text-gray-500 font-bold uppercase tracking-widest block font-serif">Struktur komisi per botol terjual</span>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            <div className="bg-white border border-[#ddd8cc] rounded-2xl p-5 text-center shadow-sm flex flex-col justify-between min-h-[130px]">
              <div>
                <span className="text-[10px] text-gray-400 font-bold uppercase block">Pemula</span>
                <span className="text-xs text-gray-500 font-light block mt-1">1 – 50 botol/bulan</span>
              </div>
              <div>
                <span className="text-xl font-bold text-[#04342C] block">Rp 1.000</span>
                <span className="text-[10px] text-gray-400 font-light block">per botol</span>
              </div>
            </div>
            <div className="bg-white border-2 border-[#D4A017] rounded-2xl p-5 text-center shadow-md relative overflow-hidden flex flex-col justify-between min-h-[145px]">
              <div className="absolute top-0 left-0 right-0 bg-[#D4A017] text-[8px] text-[#1a0e00] font-bold py-0.5 uppercase tracking-wider">
                PALING REALISTIS
              </div>
              <div className="mt-2.5">
                <span className="text-[10px] text-goldHover font-bold uppercase block">Aktif</span>
                <span className="text-xs text-gray-500 font-light block mt-1">51 – 200 botol/bulan</span>
              </div>
              <div>
                <span className="text-2xl font-bold text-[#04342C] block">Rp 1.250</span>
                <span className="text-[10px] text-gray-400 font-light block">per botol</span>
              </div>
            </div>
            <div className="bg-white border border-[#ddd8cc] rounded-2xl p-5 text-center shadow-sm flex flex-col justify-between min-h-[130px]">
              <div>
                <span className="text-[10px] text-gray-400 font-bold uppercase block">Top Seller</span>
                <span className="text-xs text-gray-500 font-light block mt-1">&gt; 200 botol/bulan</span>
              </div>
              <div>
                <span className="text-xl font-bold text-[#04342C] block">Rp 1.500</span>
                <span className="text-[10px] text-gray-400 font-light block">per botol</span>
              </div>
            </div>
          </div>
        </div>

        {/* Brand Trust Icons Cards */}
        <div className="space-y-3">
          <span className="text-xs text-gray-500 font-bold uppercase tracking-widest block font-serif">Kenapa percaya Rengganis</span>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 text-center">
            <div className="bg-white border border-[#ddd8cc] rounded-2xl p-4 shadow-sm space-y-1">
              <span className="text-sm font-bold text-[#04342C] block">3+ Tahun Eksis</span>
              <span className="text-xs text-gray-500 font-light leading-normal block">Brand terpercaya aktif di Gresik & Surabaya</span>
            </div>
            <div className="bg-white border border-[#ddd8cc] rounded-2xl p-4 shadow-sm space-y-1">
              <span className="text-sm font-bold text-[#04342C] block">Online Delivery</span>
              <span className="text-xs text-gray-500 font-light leading-normal block">Tersedia di GrabFood, ShopeeFood & GoFood</span>
            </div>
            <div className="bg-white border border-[#ddd8cc] rounded-2xl p-4 shadow-sm space-y-1">
              <span className="text-sm font-bold text-[#04342C] block">Bahan Alami Halal</span>
              <span className="text-xs text-gray-500 font-light leading-normal block">100% pandan suji murni & gula aren asli</span>
            </div>
          </div>
        </div>

        {/* 3. HIGH-CONTRAST DEEP GREEN FORM CARD (#04342C) */}
        <div className="bg-[#04342C] text-white rounded-[2rem] p-6 md:p-8 border border-[#D4A017]/30 shadow-2xl space-y-5">
          <div className="border-b border-white/10 pb-4">
            <h3 className="text-lg md:text-xl font-bold text-[#F5E6C8] font-serif">Daftar Batch 1 — Gratis</h3>
            <p className="text-xs text-[#9FD4BC] font-light mt-1.5 leading-relaxed">
              Silakan lengkapi formulir di bawah ini dengan data asli Anda. Tautan pelacak referral beserta bahan Kit Copywriting promosi akan kami kirimkan ke nomor WhatsApp Anda.
            </p>
          </div>

          {error && (
            <div className="bg-red-900/60 text-red-100 text-xs p-4 rounded-xl border border-red-500/50 font-medium">
              ⚠️ {error}
            </div>
          )}

          <form onSubmit={handleRegister} className="space-y-4">
            
            {/* Input Nama Lengkap (Required) */}
            <div className="flex flex-col space-y-1.5">
              <label className="text-xs font-bold text-[#F5E6C8] uppercase tracking-wider">
                Nama Lengkap <span className="text-red-400">*</span>
              </label>
              <input 
                type="text"
                required
                placeholder="Nama sesuai rekening bank / e-wallet..." 
                value={name} 
                onChange={(e) => setName(e.target.value)} 
                disabled={isLoading}
                className="w-full bg-white/10 border border-white/20 focus:border-gold focus:outline-none focus:ring-1 focus:ring-gold rounded-xl px-4 py-3 text-sm text-white placeholder-white/40 transition-colors"
              />
            </div>
            
            {/* Input No WA (Required) */}
            <div className="flex flex-col space-y-1.5">
              <label className="text-xs font-bold text-[#F5E6C8] uppercase tracking-wider">
                Nomor WhatsApp Aktif <span className="text-red-400">*</span>
              </label>
              <input 
                type="tel"
                required
                placeholder="Contoh: 081234567890 (Wajib aktif)" 
                value={phone} 
                onChange={(e) => setPhone(e.target.value)} 
                disabled={isLoading}
                className="w-full bg-white/10 border border-white/20 focus:border-gold focus:outline-none focus:ring-1 focus:ring-gold rounded-xl px-4 py-3 text-sm text-white placeholder-white/40 transition-colors"
              />
            </div>
            
            {/* Input Email (Optional) */}
            <div className="flex flex-col space-y-1.5">
              <label className="text-xs font-bold text-[#F5E6C8] uppercase tracking-wider">
                Alamat Email <span className="text-white/40 font-light normal-case">(Opsional)</span>
              </label>
              <input 
                type="email"
                placeholder="nama@email.com" 
                value={email} 
                onChange={(e) => setEmail(e.target.value)} 
                disabled={isLoading}
                className="w-full bg-white/10 border border-white/20 focus:border-gold focus:outline-none focus:ring-1 focus:ring-gold rounded-xl px-4 py-3 text-sm text-white placeholder-white/40 transition-colors"
              />
            </div>

            {/* Platform Selector Grid Buttons - MULTI SELECT & REQUIRED */}
            <div className="flex flex-col space-y-2">
              <label className="text-xs font-bold text-[#F5E6C8] uppercase tracking-wider">
                Platform Utama Anda <span className="text-red-400">*</span> <span className="text-white/40 font-light normal-case">(Bisa pilih lebih dari 1)</span>
              </label>
              <div className="grid grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => togglePlatform('tiktok')}
                  className={`border rounded-xl p-2.5 text-center cursor-pointer text-xs flex flex-col items-center justify-center gap-1.5 transition-all ${
                    selectedPlatforms.includes('tiktok') 
                      ? 'border-2 border-gold bg-gold text-[#04342C] font-bold shadow-md' 
                      : 'border-white/20 bg-white/5 text-[#9FD4BC] hover:bg-white/10 font-light'
                  }`}
                  disabled={isLoading}
                >
                  <span className="text-lg">🎵</span>
                  <span>TikTok</span>
                </button>
                <button
                  type="button"
                  onClick={() => togglePlatform('instagram')}
                  className={`border rounded-xl p-2.5 text-center cursor-pointer text-xs flex flex-col items-center justify-center gap-1.5 transition-all ${
                    selectedPlatforms.includes('instagram') 
                      ? 'border-2 border-gold bg-gold text-[#04342C] font-bold shadow-md' 
                      : 'border-white/20 bg-white/5 text-[#9FD4BC] hover:bg-white/10 font-light'
                  }`}
                  disabled={isLoading}
                >
                  <span className="text-lg">📸</span>
                  <span>Instagram</span>
                </button>
                <button
                  type="button"
                  onClick={() => togglePlatform('shopee')}
                  className={`border rounded-xl p-2.5 text-center cursor-pointer text-xs flex flex-col items-center justify-center gap-1.5 transition-all ${
                    selectedPlatforms.includes('shopee') 
                      ? 'border-2 border-gold bg-gold text-[#04342C] font-bold shadow-md' 
                      : 'border-white/20 bg-white/5 text-[#9FD4BC] hover:bg-white/10 font-light'
                  }`}
                  disabled={isLoading}
                >
                  <span className="text-lg">🛍️</span>
                  <span>Shopee</span>
                </button>
                <button
                  type="button"
                  onClick={() => togglePlatform('whatsapp')}
                  className={`border rounded-xl p-2.5 text-center cursor-pointer text-xs flex flex-col items-center justify-center gap-1.5 transition-all ${
                    selectedPlatforms.includes('whatsapp') 
                      ? 'border-2 border-gold bg-gold text-[#04342C] font-bold shadow-md' 
                      : 'border-white/20 bg-white/5 text-[#9FD4BC] hover:bg-white/10 font-light'
                  }`}
                  disabled={isLoading}
                >
                  <span className="text-lg">💬</span>
                  <span>Grup WA</span>
                </button>
              </div>
            </div>

            {/* Social Username / Link Profil Inputs (Rendered dynamically based on selected platforms) */}
            <div className="space-y-3.5 border-t border-white/10 pt-4">
              <span className="text-xs font-bold text-[#F5E6C8] uppercase tracking-wider block">
                Detail Akun Media Sosial / Platform <span className="text-red-400">*</span>
              </span>
              
              {selectedPlatforms.map((platform) => {
                const isTiktok = platform === 'tiktok';
                const isInstagram = platform === 'instagram';
                const isShopee = platform === 'shopee';
                const label = isTiktok ? 'Tiktok' : isInstagram ? 'Instagram' : isShopee ? 'Shopee' : 'Grup WA';
                const emoji = isTiktok ? '🎵' : isInstagram ? '📸' : isShopee ? '🛍️' : '💬';
                const placeholder = isTiktok 
                  ? 'Contoh: @username_tiktok...' 
                  : isInstagram 
                  ? 'Contoh: instagram.com/username...' 
                  : isShopee 
                  ? 'Contoh: shopee.co.id/nama_toko...' 
                  : 'Contoh: Nama grup atau perkiraan jumlah anggota grup WA...';

                return (
                  <div key={platform} className="flex flex-col space-y-1.5 animate-in slide-in-from-top-2 duration-200">
                    <label className="text-xs font-semibold text-[#9FD4BC] flex items-center gap-1.5">
                      <span>{emoji}</span>
                      <span>Username / Link Akun {label}</span>
                      <span className="text-red-400">*</span>
                    </label>
                    <input 
                      type="text"
                      required
                      placeholder={placeholder} 
                      value={platformUsernames[platform] || ''} 
                      onChange={(e) => {
                        setPlatformUsernames({
                          ...platformUsernames,
                          [platform]: e.target.value
                        });
                      }}
                      disabled={isLoading}
                      className="w-full bg-white/10 border border-white/20 focus:border-gold focus:outline-none focus:ring-1 focus:ring-gold rounded-xl px-4 py-3 text-sm text-white placeholder-white/40 transition-colors"
                    />
                  </div>
                );
              })}
            </div>

            <div className="pt-3">
              <Button fullWidth variant="primary" type="submit" disabled={isLoading}>
                {isLoading ? 'Mengamankan Slot Kemitraan...' : 'Amankan Slot Batch 1 Saya ›'}
              </Button>
            </div>
            
            <p className="text-center text-[10px] text-[#9FD4BC] font-light">
              Gratis selamanya • Tanpa target minimum • Bisa berhenti kapan saja
            </p>
          </form>

          <div className="text-center border-t border-white/10 pt-4 text-xs text-[#9FD4BC] font-light">
            Sudah terdaftar sebagai mitra?{' '}
            <button 
              onClick={() => {
                const promptCode = prompt("Masukkan Kode Referral Anda:");
                if (promptCode) {
                  router.push(`/affiliate/dashboard?code=${promptCode.toUpperCase()}`);
                }
              }}
              className="text-gold font-bold hover:underline cursor-pointer bg-transparent border-none"
            >
              Masuk ke Dashboard
            </button>
          </div>
        </div>

        {/* Back Link */}
        <div className="text-center pt-2">
          <Link href="/">
            <span className="text-xs text-gray-400 hover:text-[#04342C] transition-colors cursor-pointer">&larr; Kembali ke Beranda</span>
          </Link>
        </div>

      </div>
    </div>
  );
}

export default function RegisterAffiliatePage() {
  return (
    <main className="min-h-screen bg-ivory flex items-center justify-center p-4 sm:p-8 relative">
      <div className="absolute inset-0 opacity-5 bg-[url('https://www.transparenttextures.com/patterns/batik-subtle.png')] pointer-events-none"></div>
      <Suspense fallback={
        <div className="max-w-md w-full bg-white rounded-3xl shadow-xl p-8 border border-gray-150 text-center font-light text-gray-500">
          Memuat formulir pendaftaran...
        </div>
      }>
        <RegisterAffiliateForm />
      </Suspense>
    </main>
  );
}
