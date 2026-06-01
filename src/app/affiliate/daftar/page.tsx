'use client';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { useState, Suspense, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { db } from '@/lib/db';
import { useAffiliateAuth } from '@/lib/hooks/useAffiliateAuth';

function CheckCircleIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <polyline points="22 4 12 14.01 9 11.01" />
    </svg>
  );
}

function RegisterAffiliateForm() {
  const router = useRouter();
  const auth = useAffiliateAuth();
  
  // Registration data states
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>(['tiktok']);
  const [platformUsernames, setPlatformUsernames] = useState<Record<string, string>>({
    tiktok: '',
    instagram: '',
    shopee: '',
    youtube: ''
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

  // Opsi A: Redirect if already authenticated
  useEffect(() => {
    if (auth.status === 'authenticated') {
      const timer = setTimeout(() => {
        router.replace(`/affiliate/dashboard?code=${auth.profile.code}`);
      }, 2500);
      return () => clearTimeout(timer);
    }
  }, [auth.status, auth.status === 'authenticated' ? auth.profile.code : null, router]);

  const togglePlatform = (platform: string) => {
    if (selectedPlatforms.includes(platform)) {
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

    for (const platform of selectedPlatforms) {
      const u = platformUsernames[platform]?.trim();
      if (!u) {
        const platLabel = platform === 'tiktok' ? 'TikTok' : platform === 'instagram' ? 'Instagram' : platform === 'shopee' ? 'Shopee' : 'Youtube Shorts';
        setError(`Harap isi nama akun / tautan untuk platform ${platLabel} Anda.`);
        setIsLoading(false);
        return;
      }
    }

    const selectedPlatformsString = selectedPlatforms.join(', ');
    const usernamesString = selectedPlatforms.map(p => {
      const platLabel = p === 'tiktok' ? 'TikTok' : p === 'instagram' ? 'Instagram' : p === 'shopee' ? 'Shopee' : 'Youtube Shorts';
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
          platform: selectedPlatformsString,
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
      
      if (typeof window !== 'undefined') {
        localStorage.setItem('rengganis_my_affiliate', JSON.stringify(data.affiliate));
      }
    } catch (err: any) {
      setError(err.message || 'Terjadi kesalahan sistem saat pendaftaran.');
    } finally {
      setIsLoading(false);
    }
  };

  if (auth.status === 'loading') {
    return (
      <div className="max-w-md w-full bg-white rounded-3xl shadow-xl p-8 border border-gray-150 text-center font-light text-gray-500">
        <div className="w-12 h-12 border-4 border-[#04342C] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-sm text-gray-500 font-light">Memuat portal pendaftaran...</p>
      </div>
    );
  }

  // If already logged in, render a friendly redirect screen
  if (auth.status === 'authenticated') {
    return (
      <div className="max-w-md w-full bg-white rounded-3xl shadow-xl p-8 border border-gray-150 text-center">
        <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-600">
          <CheckCircleIcon className="w-8 h-8" />
        </div>
        <h1 className="text-xl font-serif font-bold text-[#04342C] mb-2">
          Halo {auth.profile.name}, Anda sudah terdaftar!
        </h1>
        <p className="text-sm text-gray-500 mb-6 font-light">
          Anda akan dialihkan ke dashboard kemitraan dalam beberapa detik...
        </p>
        <Link
          href={`/affiliate/dashboard?code=${auth.profile.code}`}
          className="inline-block bg-[#04342C] hover:bg-[#03251F] text-white font-medium px-6 py-2.5 rounded-xl text-sm transition-all"
        >
          Buka Dashboard Sekarang →
        </Link>
        <p className="text-xs text-gray-400 mt-6 font-light">
          Bukan Anda?{' '}
          <button
            onClick={() => {
              localStorage.removeItem('rengganis_my_affiliate');
              window.location.reload();
            }}
            className="text-primary hover:underline font-bold bg-transparent border-none"
          >
            Daftar dengan akun baru
          </button>
        </p>
      </div>
    );
  }

  if (registeredAffiliate) {
    return (
      <div className="max-w-2xl w-full bg-white rounded-3xl shadow-xl p-8 border border-gray-150 relative overflow-hidden">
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
      
      {/* Aspect 3:1 Banner */}
      <div className="relative w-full aspect-[3/1] bg-[#04342C] overflow-hidden">
        <Image 
          src={bannerUrl} 
          alt="Dawet Rengganis Affiliate Program Banner" 
          fill 
          className="object-cover" 
          priority 
          unoptimized 
        />
      </div>

      <div className="p-6 md:p-8 space-y-6 text-[#1E293B]">

        {/* Premium highlighted Login Redirect Card */}
        <div className="bg-gradient-to-r from-[#04342C] via-[#0b473d] to-[#04342C] border-2 border-[#F3C477]/40 rounded-3xl p-6 shadow-xl relative overflow-hidden group hover:border-[#F3C477] transition-all duration-300">
          {/* Subtle gold decorative circle in background */}
          <div className="absolute -right-8 -top-8 w-24 h-24 rounded-full bg-[#F3C477]/5 blur-md pointer-events-none" />
          
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 relative z-10">
            <div className="flex items-center gap-4 text-left">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#FFF3D1] via-[#FCE4A6] to-[#F3C477] flex items-center justify-center text-xl shadow-md shrink-0">
                🔑
              </div>
              <div>
                <h4 className="text-sm font-serif font-bold text-white tracking-wide">
                  Sudah Terdaftar Sebagai Mitra Afiliasi?
                </h4>
                <p className="text-xs text-[#9FD4BC] font-light mt-0.5">
                  Akses instan ke saldo wallet, performa klik rujukan, dan outreach kit promosi Anda.
                </p>
              </div>
            </div>
            
            <Link 
              href="/affiliate/dashboard"
              className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-br from-[#FFF3D1] via-[#FCE4A6] to-[#F3C477] hover:from-[#FFF3D1] hover:to-[#FFF3D1] active:scale-95 text-[#04342C] font-extrabold text-xs rounded-xl shadow-md transition-all shrink-0 uppercase tracking-widest cursor-pointer"
            >
              <span>Masuk ke Dashboard</span>
              <span className="text-sm">&rarr;</span>
            </Link>
          </div>
        </div>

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

        {/* Benefits Grid */}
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

        {/* Form Card */}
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
                  onClick={() => togglePlatform('youtube')}
                  className={`border rounded-xl p-2.5 text-center cursor-pointer text-xs flex flex-col items-center justify-center gap-1.5 transition-all ${
                    selectedPlatforms.includes('youtube') 
                      ? 'border-2 border-gold bg-gold text-[#04342C] font-bold shadow-md' 
                      : 'border-white/20 bg-white/5 text-[#9FD4BC] hover:bg-white/10 font-light'
                  }`}
                  disabled={isLoading}
                >
                  <span className="text-lg">📺</span>
                  <span>YT Shorts</span>
                </button>
              </div>
            </div>

            <div className="space-y-3.5 border-t border-white/10 pt-4">
              <span className="text-xs font-bold text-[#F5E6C8] uppercase tracking-wider block">
                Detail Akun Media Sosial / Platform <span className="text-red-400">*</span>
              </span>
              
              {selectedPlatforms.map((platform) => {
                const isTiktok = platform === 'tiktok';
                const isInstagram = platform === 'instagram';
                const isShopee = platform === 'shopee';
                const label = isTiktok ? 'Tiktok' : isInstagram ? 'Instagram' : isShopee ? 'Shopee' : 'Youtube Shorts';
                const emoji = isTiktok ? '🎵' : isInstagram ? '📸' : isShopee ? '🛍️' : '📺';
                const placeholder = isTiktok 
                  ? 'Contoh: @username_tiktok...' 
                  : isInstagram 
                  ? 'Contoh: instagram.com/username...' 
                  : isShopee 
                  ? 'Contoh: shopee.co.id/nama_toko...' 
                  : 'Contoh: youtube.com/@nama_channel_anda...';

                return (
                  <div key={platform} className="flex flex-col space-y-1.5">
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
            <Link 
              href="/affiliate/dashboard"
              className="text-gold font-bold hover:underline"
            >
              Masuk ke Dashboard
            </Link>
          </div>
        </div>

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
    <main className="min-h-screen bg-ivory flex items-center justify-center p-4 sm:p-8 relative font-sans">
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
