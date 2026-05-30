'use client';
import { useState, useEffect, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/Button';
import { db } from '@/lib/db';
import Link from 'next/link';

function StempelCardContent() {
  const router = useRouter();
  
  // Auth state
  const [member, setMember] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  
  // Stamp state
  const [stampCard, setStampCard] = useState<any | null>(null);
  const [config, setConfig] = useState<any>({ stamps_required: 10, reward_description: 'Gratis 1 Cup Dawet Reguler' });
  const [isPendingApproval, setIsPendingApproval] = useState(false);
  const [requestError, setRequestError] = useState('');
  const [requestSuccess, setRequestSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    // 1. Check logged in membership
    const activeMember = db.getCurrentMember();
    if (!activeMember) {
      router.push('/membership/login?redirect=/stempel');
      return;
    }
    setMember(activeMember);
    fetchCardDetails(activeMember.id);
  }, []);

  // Poll card status every 3 seconds if customer has a pending request
  useEffect(() => {
    if (!member || !isPendingApproval) return;

    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/stempel/manage?action=member_card&memberId=${member.id}`);
        const data = await res.json();
        
        if (data.success && data.card) {
          // If stamps increased, or status is resolved, we sync
          const oldStamps = stampCard ? stampCard.current_stamps : 0;
          if (data.card.current_stamps > oldStamps) {
            setStampCard(data.card);
            setIsPendingApproval(false);
            setRequestSuccess(true);
            // Play a gentle notification vibration if mobile supported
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

  const fetchCardDetails = async (memberId: string) => {
    try {
      const res = await fetch(`/api/stempel/manage?action=member_card&memberId=${memberId}`);
      const data = await res.json();
      
      if (data.success) {
        setStampCard(data.card);
        setConfig(data.config || { stamps_required: 10, reward_description: 'Gratis 1 Cup Dawet Reguler' });
      }
    } catch (err) {
      console.error('Gagal memuat detail kartu stempel:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Customer requests stamp from cashier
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
      <div className="max-w-md w-full bg-white rounded-3xl p-8 border text-center text-gray-500 font-light shadow-sm">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
        Memuat Kartu Stempel Anda...
      </div>
    );
  }

  if (!member || !stampCard) return null;

  const currentStamps = stampCard.current_stamps || 0;
  const stampsRequired = config.stamps_required || 10;
  const isCardFull = currentStamps >= stampsRequired;

  return (
    <div className="max-w-md w-full bg-white rounded-3xl shadow-xl p-6 border border-gray-100 relative overflow-hidden animate-fade-in">
      {/* Decorative Batik Background Accent */}
      <div className="absolute inset-0 opacity-[0.03] bg-[url('https://www.transparenttextures.com/patterns/batik-subtle.png')] pointer-events-none"></div>
      
      {/* Premium Top Line */}
      <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-primary via-gold to-primary"></div>

      {/* Header Profile Section */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <span className="font-serif italic text-gold text-xs">Kartu Loyalitas Digital</span>
          <h2 className="text-xl font-serif font-bold text-primaryHover mt-0.5">Rengganis Loyalty</h2>
        </div>
        <Link href="/">
          <span className="text-xs text-gray-400 hover:text-primary cursor-pointer transition-colors">&larr; Beranda</span>
        </Link>
      </div>

      {/* Profile Card Header */}
      <div className="bg-[#EAF4EE] rounded-2xl p-4 border border-primary/10 flex items-center gap-3.5 mb-6">
        <div className="w-10 h-10 bg-primary text-white rounded-full flex items-center justify-center font-bold text-sm shrink-0">
          {member.name.charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0">
          <p className="font-bold text-primary truncate text-xs">{member.name}</p>
          <p className="text-[10px] text-gray-500 font-light truncate mt-0.5">{member.phone}</p>
        </div>
      </div>

      {/* BATIK STAMPS CIRCULAR GRID ACCENT */}
      <div className="bg-gray-50 rounded-2xl p-5 border border-gray-150/20 mb-6">
        <div className="text-center mb-4">
          <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Akumulasi Stempel</span>
          <div className="flex justify-center items-baseline gap-1 mt-0.5">
            <span className="text-3xl font-mono font-bold text-primary">{currentStamps}</span>
            <span className="text-xs text-gray-400">/ {stampsRequired} stempel</span>
          </div>
        </div>

        {/* 2x5 Grid for traditional Batik stamps circles */}
        <div className="grid grid-cols-5 gap-2 px-1 py-2 justify-items-center">
          {Array.from({ length: stampsRequired }).map((_, idx) => {
            const index = idx + 1;
            const isStamped = index <= currentStamps;
            
            return (
              <div 
                key={idx}
                className={`w-12 h-12 rounded-full flex items-center justify-center text-xs font-bold font-mono transition-all duration-300 ${
                  isStamped 
                    ? 'bg-gold text-primary shadow-[0_0_12px_rgba(212,175,55,0.5)] scale-105 transform border border-goldHover/20' 
                    : 'bg-white border-2 border-dashed border-gray-300 text-gray-300 font-light'
                }`}
              >
                {isStamped ? (
                  /* Elegant Golden Batik Flower stamp symbol representation */
                  <span className="text-lg animate-in fade-in zoom-in duration-300">🏵️</span>
                ) : (
                  index
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Response Message Boxes */}
      {requestError && (
        <div className="bg-red-50 text-red-700 text-xs p-3.5 rounded-xl mb-5 border border-red-100 font-medium animate-in fade-in">
          ⚠️ {requestError}
        </div>
      )}

      {requestSuccess && (
        <div className="bg-green-50 text-green-700 text-xs p-3.5 rounded-xl mb-5 border border-green-100 text-center font-bold animate-bounce">
          🎉 Hore! Kasir menyetujui penambahan stempel baru Anda!
        </div>
      )}

      {/* Real-time Loading Approval State Overlay */}
      {isPendingApproval && (
        <div className="mb-6 bg-amber-50 border border-amber-200 rounded-2xl p-4 text-center animate-pulse">
          <div className="w-6 h-6 border-2 border-gold border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
          <p className="text-amber-800 text-xs font-bold">Menunggu Persetujuan Kasir...</p>
          <p className="text-amber-600 text-[10px] font-light mt-0.5 leading-normal">
            Pastikan Anda sudah berada di depan kasir outlet dan melakukan transaksi pembelian dawet.
          </p>
        </div>
      )}

      {/* Interactive Primary Action Button */}
      <div className="space-y-4">
        {isCardFull ? (
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 text-center space-y-3">
            <span className="text-2xl animate-bounce inline-block">🎁</span>
            <h3 className="font-serif font-bold text-emerald-800 text-sm">Selamat! Kartu Stempel Penuh!</h3>
            <p className="text-emerald-600 text-[11px] font-light leading-relaxed">
              Anda berhak menukarkan stempel ini untuk mendapatkan **{config.reward_description}**.
            </p>
            <div className="p-3 bg-white rounded-xl border border-emerald-100 font-mono font-bold text-xs text-primary shadow-inner">
              Tunjukkan Layar Ini ke Kasir untuk Klaim
            </div>
          </div>
        ) : (
          <button
            onClick={handleRequestStamp}
            disabled={isSubmitting || isPendingApproval}
            className={`w-full py-4 bg-gradient-to-r from-emerald-700 to-emerald-600 hover:from-emerald-800 hover:to-emerald-700 active:scale-[0.98] text-white font-bold text-sm rounded-2xl transition-all shadow-lg shadow-emerald-700/25 flex items-center justify-center gap-2 ${
              isSubmitting || isPendingApproval ? 'opacity-50 cursor-not-allowed shadow-none' : ''
            }`}
          >
            <span>🏵️</span>
            {isSubmitting ? 'Mengajukan...' : 'Minta Stempel Sekarang'}
          </button>
        )}

        {/* Small terms disclaimer */}
        <div className="border-t pt-4 text-center">
          <span className="text-[10px] text-gray-400 font-light block leading-relaxed">
            1 Stempel didapatkan dari setiap pembelian 1 cup Dawet Rengganis.
          </span>
          <div className="flex justify-between items-center text-[10px] text-gray-400 mt-2 font-mono px-1">
            <span>Total Stempel Diperoleh:</span>
            <span className="font-bold text-primary">{stampCard.total_earned || 0}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function StempelCardPage() {
  return (
    <main className="min-h-screen bg-ivory flex items-center justify-center p-6 relative">
      <div className="absolute inset-0 opacity-5 bg-[url('https://www.transparenttextures.com/patterns/batik-subtle.png')] pointer-events-none"></div>
      <Suspense fallback={
        <div className="max-w-md w-full bg-white rounded-3xl p-8 border text-center text-gray-500 font-light shadow-sm">
          Memuat halaman stempel...
        </div>
      }>
        <StempelCardContent />
      </Suspense>
    </main>
  );
}
