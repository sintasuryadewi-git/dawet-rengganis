'use client';
import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { db } from '@/lib/db';
import Link from 'next/link';

function StempelCardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  // Auth state
  const [member, setMember] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  
  // Stamp state
  const [stampCard, setStampCard] = useState<any | null>(null);
  const [config, setConfig] = useState<any>({ stamps_required: 25, reward_description: 'Gratis 1 Cup Dawet Reguler' });
  const [branding, setBranding] = useState<any>({ logoImageUrl: '', logoText: 'Dawet Rengganis', logoLetter: 'R' });
  const [isPendingApproval, setIsPendingApproval] = useState(false);
  const [requestError, setRequestError] = useState('');
  const [requestSuccess, setRequestSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Active stamp unique code state for modal/tooltip view
  const [selectedStampCode, setSelectedStampCode] = useState<string | null>(null);

  useEffect(() => {
    // 1. Check logged in membership
    const activeMember = db.getCurrentMember();
    const brand = db.getBranding();
    setBranding(brand);
    
    // Save claim parameters if present
    const qrParam = searchParams.get('qr');
    const claimParam = searchParams.get('claim');
    
    if (!activeMember) {
      let redirectUrl = '/membership/login?redirect=/stempel';
      if (qrParam) redirectUrl += `?qr=${qrParam}`;
      if (claimParam) redirectUrl += `?claim=${claimParam}`;
      router.push(redirectUrl);
      return;
    }
    
    setMember(activeMember);
    fetchCardDetails(activeMember.id, qrParam);
  }, [searchParams]);

  // Poll card status every 3 seconds if customer has a pending request
  useEffect(() => {
    if (!member || !isPendingApproval) return;

    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/stempel/manage?action=member_card&memberId=${member.id}`);
        const data = await res.json();
        
        if (data.success && data.card) {
          const oldStamps = stampCard ? stampCard.current_stamps : 0;
          if (data.card.current_stamps > oldStamps) {
            setStampCard(data.card);
            setIsPendingApproval(false);
            setRequestSuccess(true);
            if (typeof navigator !== 'undefined' && navigator.vibrate) {
              navigator.vibrate([100, 50, 100]);
            }
            setTimeout(() => setRequestSuccess(false), 5000);
          }
        }
      } catch (err) {
        console.error('Gagal polling status stempel:', err);
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [member, isPendingApproval, stampCard]);

  const fetchCardDetails = async (memberId: string, qrCodeId?: string | null) => {
    try {
      const res = await fetch(`/api/stempel/manage?action=member_card&memberId=${memberId}`);
      const data = await res.json();
      
      if (data.success) {
        setStampCard(data.card);
        setConfig(data.config || { stamps_required: 25, reward_description: 'Gratis 1 Cup Dawet Reguler' });
        
        // AUTO CLAIM PROCESS IF CUSTOMER SCANNED A QR CODE!
        if (qrCodeId || searchParams.get('claim') === 'true') {
          // Trigger automatic stamp request!
          handleAutoRequestStamp(memberId, qrCodeId || undefined);
        }
      }
    } catch (err) {
      console.error('Gagal memuat detail kartu stempel:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Automatic Request Trigger (from QR scan)
  const handleAutoRequestStamp = async (memberId: string, qrId?: string) => {
    setIsSubmitting(true);
    setRequestError('');
    setRequestSuccess(false);

    try {
      const res = await fetch('/api/stempel/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          memberId: memberId,
          stampsRequested: 1,
          qrCodeId: qrId || null
        })
      });

      const data = await res.json();
      if (!data.success) {
        setRequestError(data.error || 'Gagal mengajukan stempel otomatis.');
        setIsSubmitting(false);
        return;
      }

      setIsPendingApproval(true);
      // Clean up the URL query parameters so page refresh doesn't trigger duplicate requests
      router.replace('/stempel');
    } catch (err: any) {
      setRequestError(err.message || 'Terjadi kesalahan jaringan.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Customer manually requests stamp
  const handleRequestStamp = async () => {
    if (!member || isSubmitting) return;
    setIsSubmitting(true);
    setRequestError('');
    setRequestSuccess(false);

    try {
      const res = await fetch('/api/stempel/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          memberId: member.id,
          stampsRequested: 1
        })
      });

      const data = await res.json();
      if (!data.success) {
        setRequestError(data.error || 'Gagal mengirimkan permohonan.');
        setIsSubmitting(false);
        return;
      }

      setIsPendingApproval(true);
    } catch (err: any) {
      setRequestError(err.message || 'Terjadi kesalahan jaringan.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-md w-full bg-[#0F2F20] rounded-3xl p-8 border border-emerald-900/50 text-center text-emerald-300 font-light shadow-2xl">
        <div className="w-12 h-12 border-4 border-gold border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
        Memuat Kartu Stempel Anda...
      </div>
    );
  }

  if (!member || !stampCard) return null;

  const currentStamps = stampCard.current_stamps || 0;
  const stampsRequired = config.stamps_required || 25;
  
  const progressStamps = currentStamps % stampsRequired;
  const rewardsAvailable = Math.floor(currentStamps / stampsRequired);

  // Generate a unique verification code for the customer's active account
  const uniqueMemberStampsCode = `STMP-RG-${member.id.slice(0, 4).toUpperCase()}-${currentStamps.toString().padStart(3, '0')}`;

  return (
    <div className="max-w-md w-full bg-[#0B251A] rounded-3xl shadow-2xl p-6 border border-emerald-950/80 relative overflow-hidden animate-fade-in text-ivory">
      {/* Background Subtle Pattern */}
      <div className="absolute inset-0 opacity-[0.04] bg-[url('https://www.transparenttextures.com/patterns/batik-subtle.png')] pointer-events-none"></div>
      
      {/* Glowing accents in the background for a premium look */}
      <div className="absolute top-[-20%] left-[-20%] w-60 h-60 rounded-full bg-emerald-700/10 blur-[80px] pointer-events-none"></div>
      <div className="absolute bottom-[-20%] right-[-20%] w-60 h-60 rounded-full bg-gold/5 blur-[80px] pointer-events-none"></div>

      {/* Top Premium Gold Line */}
      <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-emerald-600 via-gold to-emerald-700"></div>

      {/* Header Profile Section */}
      <div className="flex justify-between items-center mb-5">
        <div>
          <span className="font-serif italic text-gold text-xs block tracking-wide">Program Loyalitas Digital</span>
          <h2 className="text-xl font-serif font-bold text-white mt-0.5 tracking-wide flex items-center gap-1.5">
            <span>Rengganis Loyalty</span>
            <span className="text-xs font-sans bg-gold/10 text-gold border border-gold/30 px-2 py-0.5 rounded-full font-semibold">VIP</span>
          </h2>
        </div>
        <Link href="/">
          <span className="text-xs text-emerald-400/80 hover:text-gold cursor-pointer transition-colors">&larr; Beranda</span>
        </Link>
      </div>

      {/* Profile Card Header with premium glassmorphism dark theme */}
      <div className="bg-emerald-950/40 backdrop-blur-md rounded-2xl p-4 border border-emerald-800/30 flex items-center gap-3.5 mb-5">
        <div className="w-10 h-10 bg-gradient-to-br from-emerald-700 to-emerald-800 text-white rounded-full flex items-center justify-center font-bold text-sm shrink-0 shadow-md border border-emerald-600/30">
          {member.name.charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-bold text-white truncate text-xs">{member.name}</p>
          <p className="text-[10px] text-emerald-400/70 font-light truncate mt-0.5">{member.phone}</p>
        </div>
      </div>

      {/* INFINITE STAMP WIDGET: GIANT PREMIUM STAMP WITH BRAND LOGO */}
      <div className="bg-emerald-950/20 backdrop-blur-sm rounded-2xl p-5 border border-emerald-900/30 mb-5 relative">
        <div className="text-center mb-4">
          <span className="text-[10px] text-emerald-400/60 font-bold uppercase tracking-wider block">Total Stempel Aktif</span>
          
          {/* Giant Premium Brand Stamp Seal */}
          <div className="my-6 flex justify-center">
            <button
              onClick={() => setSelectedStampCode(uniqueMemberStampsCode)}
              className="w-36 h-36 rounded-full bg-gradient-to-br from-gold via-amber-400 to-yellow-600 p-1.5 shadow-[0_0_25px_rgba(212,175,55,0.35)] hover:shadow-[0_0_35px_rgba(212,175,55,0.6)] hover:scale-105 transform active:scale-95 transition-all duration-300 flex items-center justify-center relative cursor-pointer group"
            >
              {/* Inner dark circle containing Rengganis Brand Logo or premium fallback */}
              <div className="w-full h-full rounded-full bg-[#0B251A] overflow-hidden flex flex-col items-center justify-center relative p-3 border-2 border-gold/30">
                {branding.logoImageUrl ? (
                  <div className="w-14 h-14 relative mb-1.5 flex items-center justify-center">
                    <img 
                      src={branding.logoImageUrl} 
                      alt="Rengganis Brand Logo" 
                      className="object-contain max-h-full max-w-full select-none"
                    />
                  </div>
                ) : (
                  <div className="w-12 h-12 rounded-full bg-gold/10 flex items-center justify-center text-gold font-serif font-black shadow-inner mb-1 text-xl">
                    {branding.logoLetter || 'R'}
                  </div>
                )}
                
                {/* Numeric Stamp Counter inside the Seal */}
                <span className="text-2xl font-mono font-black text-gold leading-none drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]">
                  {currentStamps}
                </span>
                <span className="text-[7px] text-emerald-400/50 uppercase tracking-widest font-bold mt-1">
                  Stempel
                </span>
                
                {/* Micro verified checkmark badge */}
                <span className="absolute bottom-1 w-4 h-4 rounded-full bg-emerald-950 border border-gold flex items-center justify-center text-[7px] text-gold font-bold shadow-md">✓</span>
              </div>
            </button>
          </div>
          
          <p className="text-[9px] text-emerald-400/40 font-light italic">Tekan stempel emas di atas untuk melihat kode otentikasi akun Anda</p>
        </div>

        {/* Dynamic Progress Bar toward next 25-stamps reward */}
        <div className="mt-4 pt-3 border-t border-emerald-950/40 space-y-1.5">
          <div className="flex justify-between items-center text-[10px]">
            <span className="text-emerald-400/70 font-light">Progres Reward Berikutnya</span>
            <span className="font-mono font-bold text-gold bg-gold/10 px-2 py-0.5 rounded border border-gold/20">{progressStamps} / {stampsRequired}</span>
          </div>
          
          <div className="w-full bg-emerald-950/80 rounded-full h-2.5 overflow-hidden border border-emerald-900/30 p-0.5">
            <div 
              className="bg-gradient-to-r from-gold via-amber-400 to-gold h-full rounded-full transition-all duration-700 shadow-[0_0_10px_rgba(212,175,55,0.4)]"
              style={{ width: `${Math.min(100, (progressStamps / stampsRequired) * 100)}%` }}
            ></div>
          </div>
          
          <p className="text-[9px] text-emerald-400/40 text-center leading-relaxed">
            {progressStamps === 0 && currentStamps > 0 ? (
              <span>✨ Baru saja mendapatkan kupon reward! Kumpulkan stempel berikutnya.</span>
            ) : (
              <span>Butuh <strong className="text-emerald-300 font-bold">{stampsRequired - progressStamps}</strong> stempel lagi untuk mendapat **1 Cup Original Gratis** berikutnya.</span>
            )}
          </p>
        </div>
      </div>

      {/* Response Message Boxes */}
      {requestError && (
        <div className="bg-red-950/50 text-red-300 text-xs p-3.5 rounded-xl mb-4 border border-red-900/50 font-medium animate-in fade-in">
          ⚠️ {requestError}
        </div>
      )}

      {requestSuccess && (
        <div className="bg-emerald-900/30 text-gold text-xs p-3.5 rounded-xl mb-4 border border-gold/30 text-center font-bold animate-bounce shadow-md">
          🎉 Hore! Kasir menyetujui penambahan stempel baru Anda!
        </div>
      )}

      {/* Real-time Loading Approval State Overlay */}
      {isPendingApproval && (
        <div className="mb-5 bg-amber-950/20 border border-amber-900/40 rounded-2xl p-4 text-center animate-pulse">
          <div className="w-6 h-6 border-2 border-gold border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
          <p className="text-gold text-xs font-bold">Menunggu Verifikasi Persetujuan Kasir...</p>
          <p className="text-emerald-300/60 text-[10px] font-light mt-0.5 leading-normal">
            Stempel dengan status <span className="font-semibold text-gold">unverified</span> berhasil diajukan. Kasir akan memverifikasi di dashboard secara langsung.
          </p>
        </div>
      )}

      {/* REWARD INFORMATION SECTION (DECREASES BY 25 STAMPS UPON CASHIER REDEEM) */}
      <div className="mb-5">
        {rewardsAvailable > 0 ? (
          <div className="bg-gradient-to-br from-emerald-950 to-emerald-900 border border-gold/35 rounded-2xl p-4 text-center relative overflow-hidden shadow-[0_0_15px_rgba(212,175,55,0.15)] animate-in fade-in zoom-in">
            {/* Ticket cutout circles */}
            <div className="absolute left-[-10px] top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-[#0B251A] border-r border-gold/20"></div>
            <div className="absolute right-[-10px] top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-[#0B251A] border-l border-gold/20"></div>
            
            <div className="w-8 h-8 rounded-full bg-gold/10 text-gold flex items-center justify-center mx-auto mb-2 text-base">
              🎁
            </div>
            
            <h3 className="font-serif font-black text-white text-sm tracking-wide">Reward Gratis Tersedia!</h3>
            
            <div className="my-2.5 flex items-center justify-center gap-1.5">
              <span className="text-3xl font-mono font-black text-gold drop-shadow-md">{rewardsAvailable}</span>
              <span className="text-xs text-white/80 font-bold">Cup Dawet Original Gratis</span>
            </div>
            
            <p className="text-emerald-300/80 text-[10px] font-light leading-relaxed max-w-[280px] mx-auto">
              Anda berhak menukarkan total reward ini. Setiap redeem 1 cup akan memotong **{stampsRequired} stempel** Anda.
            </p>
            
            <div className="p-2.5 bg-emerald-950/90 rounded-xl border border-emerald-900/60 font-mono font-bold text-[10px] text-gold shadow-inner mt-3.5 select-all uppercase tracking-wide">
              Tunjukkan Layar Ini Ke Kasir untuk Klaim
            </div>
          </div>
        ) : (
          <div className="bg-emerald-950/25 border border-emerald-950/50 rounded-2xl p-4 text-center">
            <span className="text-xs text-emerald-400/40 block">🎁 Info Reward Penukaran</span>
            <p className="text-[10px] text-emerald-400/30 font-light mt-1 max-w-[280px] mx-auto">
              Setiap kelipatan **{stampsRequired} stempel**, Anda berhak mendapatkan **1 Cup Original Reguler** gratis secara otomatis.
            </p>
          </div>
        )}
      </div>

      {/* Interactive Primary Action Button to request stamp */}
      <div className="space-y-4">
        <button
          onClick={handleRequestStamp}
          disabled={isSubmitting || isPendingApproval}
          className={`w-full py-4 bg-gradient-to-r from-gold to-amber-500 hover:from-goldHover hover:to-gold active:scale-[0.98] text-emerald-950 font-extrabold text-sm rounded-2xl transition-all shadow-lg shadow-gold/20 flex items-center justify-center gap-2 ${
            isSubmitting || isPendingApproval ? 'opacity-40 cursor-not-allowed shadow-none' : ''
          }`}
        >
          <span>🏵️</span>
          {isSubmitting ? 'Mengajukan...' : 'Minta Stempel Sekarang'}
        </button>

        {/* Small terms disclaimer */}
        <div className="border-t border-emerald-950 pt-4 text-center">
          <span className="text-[10px] text-emerald-400/40 font-light block leading-relaxed">
            Scan QR Code di kasir atau cup gelas Rengganis untuk klaim stempel gratis.
          </span>
          <div className="flex justify-between items-center text-[10px] text-emerald-400/50 mt-2.5 font-mono px-1">
            <span>Total Stempel Diperoleh (Lifetime):</span>
            <span className="font-bold text-gold">{stampCard.total_earned || 0}</span>
          </div>
        </div>
      </div>

      {/* SELECTED STAMP UNIQUE CODE MODAL */}
      {selectedStampCode && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-emerald-950/85 backdrop-blur-sm animate-fade-in"
          onClick={() => setSelectedStampCode(null)}
        >
          <div 
            className="bg-[#0B251A] max-w-xs w-full rounded-2xl shadow-2xl p-5 border border-gold/20 text-center relative animate-slide-over"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-10 bg-gold/10 text-gold rounded-full flex items-center justify-center text-lg mx-auto mb-3">
              🛡️
            </div>
            <h4 className="font-serif font-bold text-white text-sm">Otentikasi Akun Sah</h4>
            <p className="text-[10px] text-emerald-400/60 font-light mt-1">Gunakan kode verifikasi ini sebagai identitas sah akumulasi loyalitas Rengganis Anda.</p>
            
            <div className="bg-emerald-950/80 border border-emerald-800/40 font-mono font-bold text-xs text-gold py-2.5 px-3 rounded-lg mt-4 shadow-inner break-all select-all">
              {selectedStampCode}
            </div>

            <button 
              onClick={() => setSelectedStampCode(null)}
              className="mt-4 text-xs font-bold text-emerald-400 hover:text-gold transition-colors"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

    </div>
  );
}

export default function StempelCardPage() {
  return (
    <main className="min-h-screen bg-[#0F2F20] flex items-center justify-center p-6 relative">
      <div className="absolute inset-0 opacity-5 bg-[url('https://www.transparenttextures.com/patterns/batik-subtle.png')] pointer-events-none"></div>
      <Suspense fallback={
        <div className="max-w-md w-full bg-[#0F2F20] rounded-3xl p-8 border border-emerald-900/50 text-center text-emerald-300 font-light shadow-2xl">
          Memuat halaman stempel...
        </div>
      }>
        <StempelCardContent />
      </Suspense>
    </main>
  );
}
