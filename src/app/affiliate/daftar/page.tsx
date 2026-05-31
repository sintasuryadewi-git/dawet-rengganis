'use client';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { useState, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

function RegisterAffiliateForm() {
  const router = useRouter();
  
  // Registration data states
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [selectedPlatform, setSelectedPlatform] = useState('tiktok');
  
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [registeredAffiliate, setRegisteredAffiliate] = useState<any | null>(null);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    if (!name || !phone) {
      setError('Harap isi nama dan nomor WhatsApp aktif Anda.');
      setIsLoading(false);
      return;
    }

    try {
      const res = await fetch('/api/affiliate/manage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'register',
          name,
          phone,
          email,
          platform: selectedPlatform // Passing extra metadata to API
        })
      });

      const data = await res.json();
      if (!data.success) {
        setError(data.error || 'Gagal mendaftarkan kemitraan.');
        setIsLoading(false);
        return;
      }

      setRegisteredAffiliate(data.affiliate);
      
      // Store registered code in localStorage for session persistence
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
            Pendaftaran Batch 1 Anda telah diverifikasi otomatis. Selamat datang di Pasukan Kemitraan Dawet Rengganis!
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
          <p className="text-[11px] text-gray-400 text-center font-light leading-relaxed">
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
    <div className="max-w-2xl w-full bg-[#F5F3EE] rounded-[32px] shadow-2xl border border-gray-200/80 relative overflow-hidden flex flex-col font-sans">
      
      {/* 1. HERO BANNER SECTION (DARK EMERALD) */}
      <div className="bg-[#04342C] p-8 md:p-10 text-center relative overflow-hidden">
        {/* Subtle texture layout */}
        <div className="absolute inset-0 opacity-[0.03] bg-[url('https://www.transparenttextures.com/patterns/batik-subtle.png')] pointer-events-none"></div>
        
        <span className="text-[10px] font-bold text-gold uppercase tracking-[0.12em] mb-2.5 inline-block">
          ◆ Pendaftaran Resmi · Batch Pertama
        </span>
        <h1 className="text-2xl md:text-3xl font-serif font-black text-[#F5E6C8] leading-tight mb-3">
          Jadilah yang Pertama.<br/>
          <span className="text-gold">Komisi Mengalir Tiap Bulan.</span>
        </h1>
        <p className="text-xs md:text-sm text-[#9FD4BC] font-light leading-relaxed max-w-lg mx-auto mb-5">
          Kami buka program kemitraan afiliasi Rengganis untuk pertama kalinya — hanya untuk 20 orang terpilih di Batch 1. Bagikan link dawet botol Rengganis, dapat komisi hingga Rp 1.500 per botol terjual. Tanpa modal. Tanpa target minimum.
        </p>

        {/* Batch 1 Badge Accent */}
        <div className="inline-flex items-center gap-1.5 bg-gold text-[#1a0e00] rounded-lg px-4.5 py-1.5 text-xs font-bold tracking-wide shadow-md mb-5">
          ◆ Batch 1 · Hanya 20 Slot ◆
        </div>

        {/* Proof Strip Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 border-t border-[#1D9E75]/30 pt-5 mt-2 text-center">
          <div className="border-r border-[#1D9E75]/20 px-1">
            <span className="text-gold text-lg md:text-xl font-bold font-serif block">20 Slot</span>
            <span className="text-[#7dbfa0] text-[9px] block mt-0.5 leading-tight">Total Kuota<br/>Batch 1</span>
          </div>
          <div className="border-r border-[#1D9E75]/20 md:border-r px-1">
            <span className="text-gold text-lg md:text-xl font-bold font-serif block">Rp 1.500</span>
            <span className="text-[#7dbfa0] text-[9px] block mt-0.5 leading-tight">Komisi Maks<br/>Per Botol</span>
          </div>
          <div className="border-r border-[#1D9E75]/20 px-1">
            <span className="text-gold text-lg md:text-xl font-bold font-serif block">30 Hari</span>
            <span className="text-[#7dbfa0] text-[9px] block mt-0.5 leading-tight">Masa Aktif<br/>Cookies Link</span>
          </div>
          <div className="px-1">
            <span className="text-gold text-lg md:text-xl font-bold font-serif block">&lt; 5 Menit</span>
            <span className="text-[#7dbfa0] text-[9px] block mt-0.5 leading-tight">Proses Cepat<br/>Pendaftaran</span>
          </div>
        </div>
      </div>

      {/* 2. BODY CONTENT SECTION */}
      <div className="p-6 md:p-8 space-y-6">

        {/* Urgency Kuota Bar Widget */}
        <div className="bg-[#04342C] border border-gold rounded-2xl p-4 flex flex-col sm:flex-row items-center gap-4 justify-between shadow-lg">
          <div className="text-left flex-1 space-y-0.5">
            <h4 className="text-gold font-serif font-bold text-xs flex items-center gap-1.5">
              ⏱️ Batch 1 Dibuka — Slot Terbatas!
            </h4>
            <p className="text-[10px] text-[#9FD4BC] font-light leading-normal max-w-sm">
              Pendaftar awal diutamakan untuk mendapatkan bimbingan intensif dan alat promosi digital eksklusif dari tim Rengganis.
            </p>
          </div>
          {/* Visual slot pills (5 filled orange, 15 empty green) */}
          <div className="flex gap-1 flex-wrap shrink-0 justify-end max-w-[150px]">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={`f-${i}`} className="w-3 h-3 rounded-sm bg-gold shadow-sm animate-pulse"></div>
            ))}
            {Array.from({ length: 15 }).map((_, i) => (
              <div key={`e-${i}`} className="w-3 h-3 rounded-sm bg-[#1D9E75]/30"></div>
            ))}
          </div>
        </div>

        {/* Early Bird Benefit Block */}
        <div className="bg-[#EAF3DE] border border-[#97C459]/60 rounded-2xl p-5 shadow-sm space-y-3">
          <h4 className="text-xs font-bold text-[#27500A] uppercase tracking-wider flex items-center gap-1.5 font-serif">
            🌟 Keuntungan Eksklusif Batch 1 (Tidak ada di Batch berikutnya):
          </h4>
          <ul className="text-xs text-[#3B6D11] space-y-2 font-light leading-relaxed">
            <li className="flex items-start gap-2">
              <span className="font-bold text-emerald-800">&#10003;</span>
              <span>Bimbingan coaching intensif tatap muka / online gratis via WhatsApp Group.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="font-bold text-emerald-800">&#10003;</span>
              <span>Outreach Digital Promo Kit: caption jualan copy-paste, template IG Story & TikTok, spanduk digital produk resolusi tinggi.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="font-bold text-emerald-800">&#10003;</span>
              <span>Prioritas masuk ke Batch 2 secara otomatis dengan persentase komisi yang ditingkatkan.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="font-bold text-emerald-800">&#10003;</span>
              <span>Akses langsung tim logistik khusus Rengganis untuk pengiriman instan.</span>
            </li>
          </ul>
        </div>

        {/* How It Works Flow Chart */}
        <div className="space-y-3">
          <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Cara kerjanya</span>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 sm:gap-2 text-center items-start pt-1">
            <div className="space-y-1.5 flex flex-col items-center">
              <div className="w-7 h-7 rounded-full bg-[#04342C] text-[#9FE1CB] font-bold text-xs flex items-center justify-center shadow-inner">1</div>
              <h5 className="text-[11px] text-gray-800 font-semibold leading-tight">Isi Form</h5>
              <p className="text-[10px] text-gray-500 font-light leading-normal px-2">Gratis, verifikasi instan.</p>
            </div>
            <div className="space-y-1.5 flex flex-col items-center">
              <div className="w-7 h-7 rounded-full bg-[#04342C] text-[#9FE1CB] font-bold text-xs flex items-center justify-center shadow-inner">2</div>
              <h5 className="text-[11px] text-gray-800 font-semibold leading-tight">Terima Link</h5>
              <p className="text-[10px] text-gray-500 font-light leading-normal px-2">Link referral + kit dikirim via WA.</p>
            </div>
            <div className="space-y-1.5 flex flex-col items-center">
              <div className="w-7 h-7 rounded-full bg-[#04342C] text-[#9FE1CB] font-bold text-xs flex items-center justify-center shadow-inner">3</div>
              <h5 className="text-[11px] text-gray-800 font-semibold leading-tight">Promosikan</h5>
              <p className="text-[10px] text-gray-500 font-light leading-normal px-2">Bagikan ke medsos atau WhatsApp.</p>
            </div>
            <div className="space-y-1.5 flex flex-col items-center">
              <div className="w-7 h-7 rounded-full bg-[#04342C] text-[#9FE1CB] font-bold text-xs flex items-center justify-center shadow-inner">4</div>
              <h5 className="text-[11px] text-gray-800 font-semibold leading-tight">Cair Komisi</h5>
              <p className="text-[10px] text-gray-500 font-light leading-normal px-2">Komisi terkumpul dicairkan bulanan.</p>
            </div>
          </div>
        </div>

        {/* Benefits Grid (2x2) */}
        <div className="space-y-3">
          <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Yang kamu dapatkan</span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="bg-white border border-[#ddd8cc]/60 rounded-2xl p-4 shadow-sm space-y-2">
              <span className="text-xl block">💰</span>
              <h4 className="text-xs font-bold text-[#1a3a2a]">Komisi Mengalir Pasti</h4>
              <p className="text-[10px] text-gray-500 font-light leading-relaxed">
                Raih komisi bersih <span className="font-bold text-[#04342C]">Rp 1.000 – Rp 1.500</span> per botol dawet yang berhasil dibeli pelanggan Anda. Tanpa target.
              </p>
            </div>
            <div className="bg-white border border-[#ddd8cc]/60 rounded-2xl p-4 shadow-sm space-y-2">
              <span className="text-xl block">🔒</span>
              <h4 className="text-xs font-bold text-[#1a3a2a]">Referral Aktif 30 Hari</h4>
              <p className="text-[10px] text-gray-500 font-light leading-relaxed">
                Sistem menahan *cookies* selama <span className="font-bold text-[#04342C]">30 hari</span>. Pembelian ulang apa pun dari mereka tetap tercatat atas nama Anda.
              </p>
            </div>
            <div className="bg-white border border-[#ddd8cc]/60 rounded-2xl p-4 shadow-sm space-y-2">
              <span className="text-xl block">👥</span>
              <h4 className="text-xs font-bold text-[#1a3a2a]">Coaching Langsung</h4>
              <p className="text-[10px] text-gray-500 font-light leading-relaxed">
                Akses khusus ke WhatsApp Group bersama tim promosi Dawet Rengganis. Dapat kit iklan, foto, & video promosi HD.
              </p>
            </div>
            <div className="bg-white border border-[#ddd8cc]/60 rounded-2xl p-4 shadow-sm space-y-2">
              <span className="text-xl block">💳</span>
              <h4 className="text-xs font-bold text-[#1a3a2a]">Pencairan Dompet Fleksibel</h4>
              <p className="text-[10px] text-gray-500 font-light leading-relaxed">
                Saldo dompet Anda terkumpul real-time dan bisa ditarik langsung ke rekening bank atau dompet digital (GoPay, OVO, DANA).
              </p>
            </div>
          </div>
        </div>

        {/* Tiered Commission Grid (3 Columns) */}
        <div className="space-y-3">
          <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Struktur komisi per cup terjual</span>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="bg-white border border-[#ddd8cc]/60 rounded-2xl p-4 text-center shadow-sm flex flex-col justify-between min-h-[120px]">
              <div>
                <span className="text-[10px] text-gray-400 font-bold uppercase block">Pemula</span>
                <span className="text-[11px] text-gray-500 font-light block mt-0.5">1 – 50 botol/bulan</span>
              </div>
              <div>
                <span className="text-xl font-bold text-[#04342C] block">Rp 1.000</span>
                <span className="text-[9px] text-gray-400 font-light block">per botol</span>
              </div>
            </div>
            <div className="bg-white border-2 border-[#D4A017] rounded-2xl p-4 text-center shadow-md relative overflow-hidden flex flex-col justify-between min-h-[135px]">
              <div className="absolute top-0 left-0 right-0 bg-[#D4A017] text-[8px] text-[#1a0e00] font-bold py-0.5 uppercase tracking-wider">
                PALING REALISTIS
              </div>
              <div className="mt-1.5">
                <span className="text-[10px] text-goldHover font-bold uppercase block">Aktif</span>
                <span className="text-[11px] text-gray-500 font-light block mt-0.5">51 – 200 botol/bulan</span>
              </div>
              <div>
                <span className="text-2xl font-bold text-[#04342C] block">Rp 1.250</span>
                <span className="text-[9px] text-gray-400 font-light block">per botol</span>
              </div>
            </div>
            <div className="bg-white border border-[#ddd8cc]/60 rounded-2xl p-4 text-center shadow-sm flex flex-col justify-between min-h-[120px]">
              <div>
                <span className="text-[10px] text-gray-400 font-bold uppercase block">Top Seller</span>
                <span className="text-[11px] text-gray-500 font-light block mt-0.5">&gt; 200 botol/bulan</span>
              </div>
              <div>
                <span className="text-xl font-bold text-[#04342C] block">Rp 1.500</span>
                <span className="text-[9px] text-gray-400 font-light block">per botol</span>
              </div>
            </div>
          </div>
        </div>

        {/* Brand Trust Icons Cards */}
        <div className="space-y-3">
          <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Kenapa percaya Rengganis</span>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="bg-white border border-[#ddd8cc]/60 rounded-2xl p-3.5 text-center shadow-sm">
              <span className="text-sm font-bold text-[#04342C] block">3+ Tahun</span>
              <span className="text-[9px] text-gray-400 font-light mt-0.5 block">Brand terpercaya eksis di Gresik & Surabaya</span>
            </div>
            <div className="bg-white border border-[#ddd8cc]/60 rounded-2xl p-3.5 text-center shadow-sm">
              <span className="text-sm font-bold text-[#04342C] block">GBY • SFD • GFD</span>
              <span className="text-[9px] text-gray-400 font-light mt-0.5 block">Tersedia di GrabFood, ShopeeFood & GoFood</span>
            </div>
            <div className="bg-white border border-[#ddd8cc]/60 rounded-2xl p-3.5 text-center shadow-sm">
              <span className="text-sm font-bold text-[#04342C] block">Halal Higienis</span>
              <span className="text-[9px] text-gray-400 font-light mt-0.5 block">Bahan alami murni, gula aren asli, pandan suji</span>
            </div>
          </div>
        </div>

        {/* 3. ENROLMENT REGISTRATION FORM CARD */}
        <div className="bg-white border border-[#ddd8cc]/60 rounded-3xl p-6 md:p-8 shadow-lg space-y-5">
          <div>
            <h3 className="text-base font-bold text-[#1a3a2a] font-serif">Daftar Batch 1 — Gratis</h3>
            <p className="text-[11px] text-gray-400 font-light mt-0.5 leading-relaxed">
              Isi data di bawah ini secara akurat. Tautan referral beserta file Copywriting Kit akan langsung dikirimkan ke nomor WhatsApp Anda.
            </p>
          </div>

          {error && (
            <div className="bg-red-50 text-red-700 text-xs p-3.5 rounded-xl border border-red-100 font-medium">
              ⚠️ {error}
            </div>
          )}

          <form onSubmit={handleRegister} className="space-y-4">
            
            <Input 
              label="Nama Lengkap" 
              placeholder="Nama asli sesuai rekening bank / e-wallet..." 
              required 
              value={name} 
              onChange={(e) => setName(e.target.value)} 
              disabled={isLoading}
            />
            
            <Input 
              label="Nomor WhatsApp Aktif" 
              placeholder="Contoh: 081234567890" 
              required 
              type="tel"
              value={phone} 
              onChange={(e) => setPhone(e.target.value)} 
              disabled={isLoading}
            />
            
            <Input 
              label="Alamat Email" 
              placeholder="nama@email.com (opsional)" 
              type="email"
              value={email} 
              onChange={(e) => setEmail(e.target.value)} 
              disabled={isLoading}
            />

            {/* Platform Selector Grid Buttons */}
            <div className="flex flex-col space-y-2">
              <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                Platform Utama Anda
              </label>
              <div className="grid grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedPlatform('tiktok')}
                  className={`border rounded-xl p-2 text-center cursor-pointer text-[10px] flex flex-col items-center justify-center gap-1 transition-all ${
                    selectedPlatform === 'tiktok' 
                      ? 'border-2 border-[#04342C] bg-[#E1F5EE] text-[#04342C] font-bold shadow-sm' 
                      : 'border-gray-200 bg-gray-50 text-gray-500 font-light'
                  }`}
                  disabled={isLoading}
                >
                  <span className="text-base">🎵</span>
                  <span>TikTok</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPlatform('instagram')}
                  className={`border rounded-xl p-2 text-center cursor-pointer text-[10px] flex flex-col items-center justify-center gap-1 transition-all ${
                    selectedPlatform === 'instagram' 
                      ? 'border-2 border-[#04342C] bg-[#E1F5EE] text-[#04342C] font-bold shadow-sm' 
                      : 'border-gray-200 bg-gray-50 text-gray-500 font-light'
                  }`}
                  disabled={isLoading}
                >
                  <span className="text-base">📸</span>
                  <span>Instagram</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPlatform('shopee')}
                  className={`border rounded-xl p-2 text-center cursor-pointer text-[10px] flex flex-col items-center justify-center gap-1 transition-all ${
                    selectedPlatform === 'shopee' 
                      ? 'border-2 border-[#04342C] bg-[#E1F5EE] text-[#04342C] font-bold shadow-sm' 
                      : 'border-gray-200 bg-gray-50 text-gray-500 font-light'
                  }`}
                  disabled={isLoading}
                >
                  <span className="text-base">🛍️</span>
                  <span>Shopee</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPlatform('whatsapp')}
                  className={`border rounded-xl p-2 text-center cursor-pointer text-[10px] flex flex-col items-center justify-center gap-1 transition-all ${
                    selectedPlatform === 'whatsapp' 
                      ? 'border-2 border-[#04342C] bg-[#E1F5EE] text-[#04342C] font-bold shadow-sm' 
                      : 'border-gray-200 bg-gray-50 text-gray-500 font-light'
                  }`}
                  disabled={isLoading}
                >
                  <span className="text-base">💬</span>
                  <span>Grup WA</span>
                </button>
              </div>
            </div>

            <div className="pt-3">
              <Button fullWidth variant="primary" type="submit" disabled={isLoading}>
                {isLoading ? 'Mengamankan Slot Kemitraan...' : 'Amankan Slot Batch 1 Saya ›'}
              </Button>
            </div>
            
            <p className="text-center text-[9px] text-gray-400 font-light">
              Gratis selamanya • Tanpa target minimum • Bisa berhenti kapan saja
            </p>
          </form>

          <div className="text-center border-t border-gray-100 pt-4 text-xs text-gray-500 font-light">
            Sudah terdaftar sebagai mitra?{' '}
            <button 
              onClick={() => {
                const promptCode = prompt("Masukkan Kode Referral Anda:");
                if (promptCode) {
                  router.push(`/affiliate/dashboard?code=${promptCode.toUpperCase()}`);
                }
              }}
              className="text-[#04342C] font-bold hover:underline cursor-pointer bg-transparent border-none"
            >
              Masuk ke Dashboard
            </button>
          </div>
        </div>

        {/* Back Link */}
        <div className="text-center pt-2">
          <Link href="/">
            <span className="text-xs text-gray-400 hover:text-primary transition-colors cursor-pointer">&larr; Kembali ke Beranda</span>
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
        <div className="max-w-md w-full bg-white rounded-3xl shadow-xl p-8 border border-gray-100 text-center font-light text-gray-500">
          Memuat formulir pendaftaran...
        </div>
      }>
        <RegisterAffiliateForm />
      </Suspense>
    </main>
  );
}
