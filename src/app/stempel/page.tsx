'use client';
import { useState, useEffect, useRef, Suspense } from 'react';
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

  // QR Scanner Modal State
  const [showQrScanner, setShowQrScanner] = useState(false);
  const [qrScanResult, setQrScanResult] = useState('');
  const [scannerMode, setScannerMode] = useState<'camera' | 'upload' | 'simulate'>('simulate');
  
  // Camera stream ref
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');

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

  // CAMERA SCANNING CODE
  const startCamera = async () => {
    setCameraError('');
    setCameraActive(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
    } catch (err: any) {
      setCameraError('Gagal mengakses kamera. Pastikan izin kamera telah diberikan.');
      setCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  };

  // Handle Simulation click
  const handleSimulateScan = (qrValue: string) => {
    setShowQrScanner(false);
    stopCamera();
    handleAutoRequestStamp(member.id, qrValue);
  };

  if (isLoading) {
    return (
      <div className="max-w-md w-full bg-[#0F2F20] rounded-3xl p-8 border border-emerald-900/50 text-center text-emerald-100 font-medium shadow-2xl">
        <div className="w-12 h-12 border-4 border-gold border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
        <p className="text-sm font-serif">Memuat Kartu Stempel Anda...</p>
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
    <div className="max-w-md w-full bg-[#0B251A] rounded-3xl shadow-2xl p-6 border-2 border-gold/45 relative overflow-hidden animate-fade-in text-white">
      {/* Background Subtle Pattern */}
      <div className="absolute inset-0 opacity-[0.05] bg-[url('https://www.transparenttextures.com/patterns/batik-subtle.png')] pointer-events-none"></div>
      
      {/* Glowing accents in the background for a premium look */}
      <div className="absolute top-[-25%] left-[-25%] w-72 h-72 rounded-full bg-emerald-600/15 blur-[90px] pointer-events-none"></div>
      <div className="absolute bottom-[-25%] right-[-25%] w-72 h-72 rounded-full bg-gold/10 blur-[90px] pointer-events-none"></div>

      {/* Top Premium Gold Line */}
      <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-emerald-600 via-gold to-emerald-700"></div>

      {/* Header Profile Section */}
      <div className="flex justify-between items-start mb-6 pt-1">
        <div>
          <span className="font-serif italic text-gold text-xs block tracking-wider uppercase font-semibold">✦ Program Loyalitas Digital</span>
          <h2 className="text-2xl font-serif font-black text-white mt-0.5 tracking-wide">
            Rengganis Loyalty
          </h2>
          <div className="mt-2.5">
            <span className="text-[10px] font-sans bg-gold/20 text-gold border border-gold/45 px-2.5 py-1 rounded-full font-extrabold uppercase tracking-widest shadow-inner">VIP MEMBER</span>
          </div>
        </div>
        <Link href="/">
          <span className="text-xs font-bold bg-[#0F2F20] hover:bg-[#143e2b] text-gold border border-gold/30 px-3.5 py-2 rounded-xl transition-all shadow-md shrink-0 block cursor-pointer">&larr; Beranda</span>
        </Link>
      </div>

      {/* Profile Card Header with premium glassmorphism dark theme */}
      <div className="bg-emerald-950/60 backdrop-blur-md rounded-2xl p-4 border-2 border-emerald-800/40 flex items-center gap-4 mb-6 shadow-lg">
        <div className="w-12 h-12 bg-gradient-to-br from-gold via-amber-500 to-amber-600 text-emerald-950 rounded-full flex items-center justify-center font-serif font-black text-lg shrink-0 shadow-md border-2 border-white/30">
          {member.name.charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-serif font-black text-white truncate text-sm tracking-wide">{member.name}</p>
          <p className="text-xs text-white/90 font-medium truncate mt-0.5">{member.phone}</p>
        </div>
      </div>

      {/* INFINITE STAMP WIDGET: GIANT PREMIUM STAMP WITH BRAND LOGO */}
      <div className="bg-emerald-950/30 backdrop-blur-sm rounded-2xl p-5 border-2 border-emerald-900/50 mb-6 shadow-inner relative">
        <div className="text-center mb-4">
          <span className="text-xs text-gold font-bold uppercase tracking-wider block">Total Stempel Aktif Anda</span>
          
          {/* Giant Premium Brand Stamp Seal */}
          <div className="my-6 flex justify-center">
            <button
              onClick={() => setSelectedStampCode(uniqueMemberStampsCode)}
              className="w-40 h-40 rounded-full bg-gradient-to-br from-gold via-amber-400 to-yellow-600 p-2 shadow-[0_0_30px_rgba(212,175,55,0.4)] hover:shadow-[0_0_40px_rgba(212,175,55,0.7)] hover:scale-105 transform active:scale-95 transition-all duration-300 flex items-center justify-center relative cursor-pointer group"
            >
              {/* Inner dark circle containing Rengganis Brand Logo or premium fallback */}
              <div className="w-full h-full rounded-full bg-[#0B251A] overflow-hidden flex flex-col items-center justify-center relative p-3 border-2 border-gold/40">
                {branding.logoImageUrl ? (
                  <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-gold/40 shadow-md flex items-center justify-center bg-white mb-2 shrink-0">
                    <img 
                      src={branding.logoImageUrl} 
                      alt="Rengganis Brand Logo" 
                      className="object-cover w-full h-full select-none"
                    />
                  </div>
                ) : (
                  <div className="w-16 h-16 rounded-full bg-gold/15 flex items-center justify-center text-gold font-serif font-black shadow-inner mb-2 text-2xl border border-gold/30 shrink-0">
                    {branding.logoLetter || 'R'}
                  </div>
                )}
                
                {/* Numeric Stamp Counter inside the Seal */}
                <span className="text-3xl font-mono font-black text-gold leading-none drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]">
                  {currentStamps}
                </span>
                <span className="text-[8px] text-white/95 uppercase tracking-widest font-extrabold mt-1">
                  STEMPEL
                </span>
                
                {/* Micro verified checkmark badge */}
                <span className="absolute bottom-1 w-5 h-5 rounded-full bg-emerald-950 border border-gold flex items-center justify-center text-[8px] text-gold font-bold shadow-md">✓</span>
              </div>
            </button>
          </div>
          
          <p className="text-xs text-white/90 font-medium italic mt-1">Tekan stempel emas di atas untuk melihat kode otentikasi akun Anda</p>
        </div>

        {/* Dynamic Progress Bar toward next 25-stamps reward */}
        <div className="mt-4 pt-4 border-t border-emerald-900/60 space-y-2">
          <div className="flex justify-between items-center text-xs">
            <span className="text-white/90 font-medium">Progres Reward Berikutnya</span>
            <span className="font-mono font-bold text-gold bg-gold/15 px-2.5 py-0.5 rounded border border-gold/30">{progressStamps} / {stampsRequired}</span>
          </div>
          
          <div className="w-full bg-emerald-950/80 rounded-full h-3 border border-emerald-800/40 p-0.5">
            <div 
              className="bg-gradient-to-r from-gold via-amber-400 to-gold h-full rounded-full transition-all duration-700 shadow-[0_0_12px_rgba(212,175,55,0.5)]"
              style={{ width: `${Math.min(100, (progressStamps / stampsRequired) * 100)}%` }}
            ></div>
          </div>
          
          <p className="text-xs text-white/90 text-center leading-relaxed font-medium">
            {progressStamps === 0 && currentStamps > 0 ? (
              <span className="text-gold font-bold">✨ Selamat! Kupon reward baru terkumpul. Mulai kumpulkan stempel berikutnya!</span>
            ) : (
              <span>Butuh <strong className="text-gold font-bold">{stampsRequired - progressStamps}</strong> stempel lagi untuk mendapat **1 Cup Original Gratis** berikutnya.</span>
            )}
          </p>
        </div>
      </div>

      {/* Response Message Boxes */}
      {requestError && (
        <div className="bg-red-950/80 text-red-200 text-xs p-3.5 rounded-xl mb-5 border border-red-800/50 font-bold animate-in fade-in">
          ⚠️ {requestError}
        </div>
      )}

      {requestSuccess && (
        <div className="bg-emerald-900/40 text-gold text-xs p-3.5 rounded-xl mb-5 border border-gold/40 text-center font-bold animate-bounce shadow-md">
          🎉 Hore! Kasir menyetujui penambahan stempel baru Anda!
        </div>
      )}

      {/* Real-time Loading Approval State Overlay */}
      {isPendingApproval && (
        <div className="mb-5 bg-amber-950/40 border border-gold/40 rounded-2xl p-4 text-center animate-pulse">
          <div className="w-8 h-8 border-3 border-gold border-t-transparent rounded-full animate-spin mx-auto mb-2.5"></div>
          <p className="text-gold text-xs font-black tracking-wide">MENUNGGU PERSETUJUAN KASIR...</p>
          <p className="text-white/95 text-xs font-medium mt-1 leading-normal">
            Stempel baru diajukan secara langsung. Silakan info ke kasir untuk memverifikasi request Anda di admin dashboard.
          </p>
        </div>
      )}

      {/* REWARD INFORMATION SECTION (DECREASES BY 25 STAMPS UPON CASHIER REDEEM) */}
      <div className="mb-6">
        {rewardsAvailable > 0 ? (
          <div className="bg-gradient-to-br from-emerald-950 to-emerald-900 border-2 border-gold rounded-2xl p-5 text-center relative overflow-hidden shadow-[0_0_20px_rgba(212,175,55,0.25)] animate-in fade-in zoom-in">
            {/* Ticket cutout circles */}
            <div className="absolute left-[-12px] top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[#0B251A] border-r-2 border-gold"></div>
            <div className="absolute right-[-12px] top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[#0B251A] border-l-2 border-gold"></div>
            
            <div className="w-10 h-10 rounded-full bg-gold/15 text-gold flex items-center justify-center mx-auto mb-2 text-xl shadow-inner border border-gold/20">
              🎁
            </div>
            
            <h3 className="font-serif font-black text-white text-base tracking-wide">REWARD GRATIS TERSEDIA!</h3>
            
            <div className="my-3.5 flex items-center justify-center gap-2">
              <span className="text-4xl font-mono font-black text-gold drop-shadow-md">{rewardsAvailable}</span>
              <span className="text-sm text-white font-bold uppercase tracking-wider">Gelas Dawet Gratis</span>
            </div>
            
            <p className="text-white/95 text-xs font-semibold leading-relaxed max-w-[280px] mx-auto">
              Anda berhak menukarkan total reward ini. Setiap pengambilan 1 cup gratis akan mengurangi **{stampsRequired} stempel** Anda.
            </p>
            
            <div className="p-3 bg-[#0B251A] rounded-xl border border-gold/40 font-mono font-bold text-xs text-gold shadow-inner mt-4 select-all uppercase tracking-wider">
              TUNJUKKAN LAYAR INI KE KASIR UNTUK REDEEM
            </div>
          </div>
        ) : (
          <div className="bg-emerald-950/40 border border-emerald-900/60 rounded-2xl p-4 text-center">
            <span className="text-xs text-gold font-bold block uppercase tracking-wider">🎁 Keterangan Klaim Reward</span>
            <p className="text-xs text-white/90 font-medium mt-1.5 max-w-[300px] mx-auto leading-relaxed">
              Setiap kelipatan **{stampsRequired} stempel**, Anda berhak mendapatkan **1 Gelas Dawet Original Gratis** secara otomatis! Setelah diredeem, stempel Anda akan berkurang sebanyak 25 stempel.
            </p>
          </div>
        )}
      </div>

      {/* Interactive Primary Action Buttons (with Scan QR integration) */}
      <div className="space-y-4">
        {/* QR Scanner Trigger Button */}
        <button
          onClick={() => {
            setShowQrScanner(true);
            setScannerMode('simulate');
          }}
          disabled={isSubmitting || isPendingApproval}
          className="w-full py-4 bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-700 hover:to-emerald-600 active:scale-[0.98] text-white font-extrabold text-sm rounded-2xl transition-all shadow-md border-2 border-emerald-400/40 flex items-center justify-center gap-2"
        >
          <span>📸</span>
          <span>Pindai QR Code Gelas / Kasir</span>
        </button>

        <button
          onClick={handleRequestStamp}
          disabled={isSubmitting || isPendingApproval}
          className={`w-full py-4 bg-gradient-to-r from-gold to-amber-500 hover:from-goldHover hover:to-gold active:scale-[0.98] text-emerald-950 font-extrabold text-sm rounded-2xl transition-all shadow-lg shadow-gold/25 flex items-center justify-center gap-2 ${
            isSubmitting || isPendingApproval ? 'opacity-40 cursor-not-allowed shadow-none' : ''
          }`}
        >
          <span>🏵️</span>
          {isSubmitting ? 'Mengajukan...' : 'Minta Stempel Manual'}
        </button>

        {/* Small terms disclaimer */}
        <div className="border-t border-emerald-900/60 pt-4 text-center">
          <span className="text-xs text-white/85 font-medium block leading-relaxed">
            Scan QR Code di kasir atau cup gelas Rengganis untuk klaim stempel gratis.
          </span>
          <div className="flex justify-between items-center text-xs text-white/85 mt-3 font-semibold px-1">
            <span>Total Stempel Diperoleh (Lifetime):</span>
            <span className="font-bold text-gold text-sm bg-gold/10 px-2 py-0.5 rounded border border-gold/25">{stampCard.total_earned || 0}</span>
          </div>
        </div>
      </div>

      {/* POPUP QR SCANNER MODAL (DIRECT LIVE INTEGRATION) */}
      {showQrScanner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-emerald-950/90 backdrop-blur-md animate-fade-in">
          <div className="bg-[#0B251A] max-w-sm w-full rounded-3xl shadow-2xl border-2 border-gold/60 p-6 relative animate-slide-over">
            <button 
              onClick={() => {
                setShowQrScanner(false);
                stopCamera();
              }}
              className="absolute top-4 right-4 text-white hover:text-gold text-lg font-black bg-white/15 px-2.5 py-1 rounded-full border border-white/20 transition-all cursor-pointer"
            >
              ✕
            </button>

            <div className="text-center mb-4">
              <span className="text-xl">📸</span>
              <h3 className="font-serif font-black text-white text-base mt-1">Pindai QR Code Rengganis</h3>
              <p className="text-xs text-white/90 font-medium mt-1">Arahkan kamera ke QR Code di cup gelas atau meja kasir.</p>
            </div>

            {/* Mode selection tabs */}
            <div className="flex bg-emerald-950/65 p-1 rounded-xl border border-emerald-800/40 gap-1 mb-4 text-xs font-bold text-center">
              <button 
                onClick={() => {
                  stopCamera();
                  setScannerMode('simulate');
                }}
                className={`flex-1 py-2 rounded-lg transition-all ${scannerMode === 'simulate' ? 'bg-gold text-emerald-950' : 'text-white/80 hover:text-white'}`}
              >
                Simulasi Demo
              </button>
              <button 
                onClick={() => {
                  setScannerMode('camera');
                  startCamera();
                }}
                className={`flex-1 py-2 rounded-lg transition-all ${scannerMode === 'camera' ? 'bg-gold text-emerald-950' : 'text-white/80 hover:text-white'}`}
              >
                Kamera Langsung
              </button>
            </div>

            {/* 1. Simulator Content */}
            {scannerMode === 'simulate' && (
              <div className="space-y-3 py-2">
                <p className="text-xs text-white/95 leading-relaxed font-semibold bg-emerald-900/30 p-3 rounded-xl border border-emerald-800/40 text-center">
                  💡 Gunakan tombol demo di bawah untuk mensimulasikan scan QR code fisik secara langsung tanpa perlu mencetak gelas.
                </p>
                <div className="grid grid-cols-1 gap-2.5">
                  <button 
                    onClick={() => handleSimulateScan('CUP-MOCK-RENGGANIS-112')}
                    className="py-3 px-4 bg-gradient-to-br from-gold to-amber-500 hover:from-goldHover hover:to-gold active:scale-95 text-emerald-950 text-xs font-black rounded-xl shadow transition-all border border-gold/30 flex items-center justify-center gap-1.5"
                  >
                    <span>🥤</span> Simulasikan Scan QR Cup Gelas (Sukses 1 Stamp)
                  </button>
                  <button 
                    onClick={() => handleSimulateScan('KASIR-RENGGANIS-MEJA-04')}
                    className="py-3 px-4 bg-gradient-to-br from-emerald-600 to-emerald-500 hover:from-emerald-700 hover:to-emerald-600 active:scale-95 text-white text-xs font-black rounded-xl shadow transition-all border border-emerald-400/40 flex items-center justify-center gap-1.5"
                  >
                    <span>🏪</span> Simulasikan Scan QR Meja Kasir (Sukses 1 Stamp)
                  </button>
                </div>
              </div>
            )}

            {/* 2. Live Camera Stream Content */}
            {scannerMode === 'camera' && (
              <div className="space-y-4">
                <div className="relative aspect-video bg-emerald-950 rounded-2xl overflow-hidden border-2 border-emerald-800/50 flex items-center justify-center shadow-inner">
                  {cameraActive ? (
                    <>
                      <video 
                        ref={videoRef}
                        playsInline
                        muted
                        className="w-full h-full object-cover"
                      />
                      {/* Animated scanning line overlay */}
                      <div className="absolute left-0 right-0 h-0.5 bg-gold animate-bounce shadow-[0_0_8px_#d4af37]"></div>
                    </>
                  ) : (
                    <div className="p-4 text-center">
                      {cameraError ? (
                        <p className="text-red-300 text-xs font-bold leading-normal">⚠️ {cameraError}</p>
                      ) : (
                        <p className="text-white/80 text-xs font-medium">Kamera sedang diaktifkan...</p>
                      )}
                    </div>
                  )}
                </div>

                {/* Instant Mock Success button inside camera as backup for developer testing */}
                {cameraActive && (
                  <div className="text-center">
                    <button 
                      onClick={() => handleSimulateScan('CUP-CAMERA-AUTO-DETECT-55')}
                      className="py-2.5 px-4 bg-gold/10 hover:bg-gold/20 active:scale-95 text-gold border border-gold/40 text-[11px] font-black rounded-xl transition-all uppercase tracking-wide"
                    >
                      ✓ Simulasikan QR Terdeteksi Kamera
                    </button>
                  </div>
                )}
              </div>
            )}

            <div className="mt-4 pt-4 border-t border-emerald-900/60 text-center">
              <button 
                onClick={() => {
                  setShowQrScanner(false);
                  stopCamera();
                }}
                className="text-xs font-bold text-white/80 hover:text-gold transition-colors"
              >
                Batalkan
              </button>
            </div>
          </div>
        </div>
      )}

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
              🛡  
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
