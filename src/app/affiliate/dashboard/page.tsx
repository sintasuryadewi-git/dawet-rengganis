'use client';
import { useState, useEffect, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import Link from 'next/link';

// Component imports
import AffiliateHeaderStrip from '@/components/affiliate/AffiliateHeaderStrip';
import GoalTrackerCard from '@/components/affiliate/GoalTrackerCard';
import GoalSetupModal from '@/components/affiliate/GoalSetupModal';
import FunnelCard, { WalletCard } from '@/components/affiliate/FunnelCard';
import ChannelPerformanceList from '@/components/affiliate/ChannelPerformanceList';
import LinkGenerator from '@/components/affiliate/LinkGenerator';
import ViewSelfReportCard from '@/components/affiliate/ViewSelfReportCard';
import ViewInputModal from '@/components/affiliate/ViewInputModal';
import ActionCardsRow from '@/components/affiliate/ActionCardsRow';

// Shared hooks & types
import { useAffiliateAuth } from '@/lib/hooks/useAffiliateAuth';
import { AffiliateAnalyticsResponse, AffiliateProfile } from '@/components/affiliate/types';
import { clearAffiliateSession } from '@/lib/affiliate-auth';
import { db } from '@/lib/db';

interface EmbeddedLoginPortalProps {
  affCodeInput: string;
  setAffCodeInput: (code: string) => void;
}

function EmbeddedLoginPortal({ affCodeInput, setAffCodeInput }: EmbeddedLoginPortalProps) {
  const router = useRouter();
  const [branding, setBranding] = useState<any>(null);
  const [step, setStep] = useState<'login' | 'otp'>('login');
  const [otpInput, setOtpInput] = useState('');
  const [maskedEmail, setMaskedEmail] = useState('');
  const [simulatedDemoOtp, setSimulatedDemoOtp] = useState('');
  const [countdown, setCountdown] = useState(300); // 5 minutes in seconds
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [resendLock, setResendLock] = useState(true);

  useEffect(() => {
    setBranding(db.getBranding());
  }, []);

  // Timer Countdown Effect for OTP expiration
  useEffect(() => {
    if (step !== 'otp' || countdown <= 0) return;
    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setResendLock(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [step, countdown]);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!affCodeInput.trim()) return;
    
    setError('');
    setIsSubmitting(true);
    const code = affCodeInput.trim().toUpperCase();

    try {
      const res = await fetch('/api/affiliate/manage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'send_otp', code })
      });
      const data = await res.json();
      if (data.success) {
        setMaskedEmail(data.email);
        setSimulatedDemoOtp(data.simulatedOtp || '');
        setStep('otp');
        setCountdown(300);
        setResendLock(true);
        setOtpInput('');
      } else {
        setError(data.error || 'Kode Referral tidak valid atau akun dinonaktifkan.');
      }
    } catch (err) {
      setError('Terjadi kesalahan mengirimkan kode keamanan.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendLock && countdown > 0) return;
    setError('');
    setIsSubmitting(true);
    const code = affCodeInput.trim().toUpperCase();

    try {
      const res = await fetch('/api/affiliate/manage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'send_otp', code })
      });
      const data = await res.json();
      if (data.success) {
        setSimulatedDemoOtp(data.simulatedOtp || '');
        setCountdown(300);
        setResendLock(true);
        setOtpInput('');
        setError('');
      } else {
        setError(data.error || 'Gagal mengirim ulang kode keamanan.');
      }
    } catch (err) {
      setError('Terjadi kesalahan mengirim ulang kode keamanan.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpInput.trim() || otpInput.length < 6) {
      setError('Masukkan 6-digit kode verifikasi lengkap.');
      return;
    }

    setError('');
    setIsSubmitting(true);
    const code = affCodeInput.trim().toUpperCase();
    const otp = otpInput.trim();

    try {
      const res = await fetch('/api/affiliate/manage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'verify_otp', code, otp })
      });
      const data = await res.json();
      if (data.success && data.affiliate) {
        localStorage.setItem('rengganis_my_affiliate', JSON.stringify(data.affiliate));
        router.push(`/affiliate/dashboard?code=${code}`);
        window.location.reload();
      } else {
        setError(data.error || 'Kode Keamanan tidak cocok atau telah kedaluwarsa.');
      }
    } catch (err) {
      setError('Terjadi kesalahan verifikasi kode keamanan.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatTime = (secs: number) => {
    const minutes = Math.floor(secs / 60);
    const seconds = secs % 60;
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  return (
    <main className="min-h-screen bg-[#FDFBF7] flex items-center justify-center p-6 relative overflow-hidden">
      {/* Subtle Batik background pattern */}
      <div className="absolute inset-0 opacity-5 bg-[url('https://www.transparenttextures.com/patterns/batik-subtle.png')] pointer-events-none z-0" />
      
      {/* Glowing accents in the background for a premium look */}
      <div className="absolute top-[-10%] left-[-10%] w-96 h-96 rounded-full bg-[#04342C]/[0.04] blur-[100px] pointer-events-none z-0" />
      <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 rounded-full bg-[#F3C477]/[0.05] blur-[100px] pointer-events-none z-0" />

      {/* Huge, faded watermark of the Rengganis logo in the background */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden select-none z-0">
        {branding?.logoImageUrl ? (
          <img
            src={branding.logoImageUrl}
            alt="Logo Rengganis Watermark"
            className="w-[120%] h-[120%] max-w-[600px] max-h-[600px] object-contain opacity-[0.03] select-none pointer-events-none filter sepia blur-[1px]"
          />
        ) : (
          <div className="text-[280px] font-serif font-black text-[#04342C]/[0.02] select-none pointer-events-none leading-none">
            {branding?.logoLetter || 'R'}
          </div>
        )}
      </div>

      <div className="max-w-md w-full bg-white rounded-3xl shadow-xl p-8 border border-gray-150 relative overflow-hidden z-10">
        <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-[#04342C] via-[#F3C477] to-emerald-700" />

        {/* Brand Logo Header Badge */}
        <div className="flex justify-center mb-5">
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[#FFF3D1] via-[#FCE4A6] to-[#F3C477] p-0.5 shadow-md flex items-center justify-center relative overflow-hidden group">
            <div className="w-full h-full rounded-full bg-[#04342C] flex flex-col items-center justify-center relative p-2 border border-gold/30">
              {branding?.logoImageUrl ? (
                <img
                  src={branding.logoImageUrl}
                  alt="Logo Rengganis"
                  className="object-cover w-full h-full rounded-full select-none"
                />
              ) : (
                <span className="text-3xl font-serif font-black text-[#F3C477] tracking-wider select-none">
                  {branding?.logoLetter || 'R'}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* STEP 1: LOGIN ENTER REFERRAL CODE */}
        {step === 'login' && (
          <div>
            <div className="text-center mb-8">
              <span className="font-serif italic text-[#F3C477] text-sm">Portal Kemitraan</span>
              <h1 className="text-2xl font-serif font-bold text-[#04342C] mt-1">Dashboard Afiliasi</h1>
              <p className="text-xs text-gray-400 font-light mt-2 leading-relaxed">
                Masukkan kode referral Anda untuk memantau performa, saldo wallet, target komisi, dan mengambil outreach kit promosi.
              </p>
            </div>

            {error && (
              <div className="bg-red-50 text-red-700 text-xs p-3.5 rounded-xl mb-5 border border-red-100 font-medium">
                ⚠️ {error}
              </div>
            )}

            <form onSubmit={handleSendOtp} className="space-y-4">
              <Input
                label="Kode Referral Afiliasi Anda"
                placeholder="Contoh: BUDI723"
                required
                value={affCodeInput}
                onChange={(e) => setAffCodeInput(e.target.value.toUpperCase())}
                disabled={isSubmitting}
              />
              <Button fullWidth variant="primary" type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Memverifikasi...' : 'Masuk Dashboard'}
              </Button>
            </form>

            <div className="mt-8 pt-6 border-t border-gray-200 text-center">
              <p className="text-sm text-gray-600 mb-3">
                Belum punya kode afiliasi?
              </p>
              <Link
                href="/affiliate/daftar"
                className="inline-block bg-[#04342C] hover:bg-[#03251F] text-white font-medium px-6 py-2.5 rounded-xl transition shadow-md"
              >
                Daftar sekarang &rarr;
              </Link>
            </div>
          </div>
        )}

        {/* STEP 2: 2FA OTP ENTRY */}
        {step === 'otp' && (
          <div>
            <div className="text-center mb-6">
              <span className="text-xs font-serif italic text-[#F3C477] block">🛡️ Verifikasi Keamanan 2FA</span>
              <h2 className="text-2xl font-serif font-bold text-[#04342C] mt-1">Masukkan Kode OTP</h2>
              <p className="text-xs text-gray-500 font-light mt-2.5 leading-relaxed">
                Kami baru saja mengirimkan 6 digit kode keamanan ke email terdaftar Anda:<br />
                <strong className="text-gray-700 font-semibold">{maskedEmail}</strong>
              </p>
            </div>

            {/* Simulated Demo OTP Banner for Local testing visibility */}
            {simulatedDemoOtp && (
              <div className="bg-[#FEF8EC] border border-[#F3C477]/40 rounded-xl p-3 text-center mb-5 animate-pulse">
                <span className="text-[10px] text-amber-800 font-extrabold uppercase tracking-widest block mb-1">⚡ MOCK EMAIL OTP (DEVELOPMENT MODE)</span>
                <span className="text-sm font-mono font-black text-[#04342C] tracking-widest bg-white border border-[#FCE4A6] px-3.5 py-1.5 rounded-lg inline-block select-all cursor-pointer shadow-inner">
                  {simulatedDemoOtp}
                </span>
                <p className="text-[9px] text-amber-700/80 mt-1 font-light">*Salin kode verifikasi di atas untuk pengujian cepat browser lokal.</p>
              </div>
            )}

            {error && (
              <div className="bg-red-50 text-red-700 text-xs p-3.5 rounded-xl mb-5 border border-red-100 font-medium">
                ⚠️ {error}
              </div>
            )}

            <form onSubmit={handleVerifyOtp} className="space-y-5">
              <Input
                label="Kode Keamanan (6 Digit)"
                placeholder="000000"
                required
                maxLength={6}
                value={otpInput}
                onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                disabled={isSubmitting}
                className="text-center text-xl tracking-[0.75em] font-mono"
              />

              <div className="flex justify-between items-center text-xs">
                <span className="text-gray-400 font-light">Kode berlaku selama:</span>
                <span className={`font-mono font-bold px-2 py-0.5 rounded ${
                  countdown < 60 
                    ? 'text-red-600 bg-red-50 animate-pulse border border-red-100' 
                    : 'text-amber-800 bg-[#FEF8EC] border border-[#FCE4A6]'
                }`}>
                  ⏳ {formatTime(countdown)}
                </span>
              </div>

              <div className="space-y-2 pt-2">
                <Button fullWidth variant="primary" type="submit" disabled={isSubmitting || countdown === 0}>
                  {isSubmitting ? 'Memverifikasi...' : 'Verifikasi & Masuk'}
                </Button>
                
                <button
                  type="button"
                  onClick={() => {
                    setStep('login');
                    setError('');
                  }}
                  disabled={isSubmitting}
                  className="w-full py-3 text-xs text-gray-500 hover:text-gray-700 font-bold border border-gray-150 rounded-xl transition bg-white"
                >
                  Kembali Ganti Kode Referral
                </button>
              </div>
            </form>

            <div className="mt-6 pt-5 border-t border-gray-150 text-center">
              <p className="text-xs text-gray-500">Tidak menerima kode?</p>
              <button
                type="button"
                onClick={handleResendOtp}
                disabled={isSubmitting || (resendLock && countdown > 0)}
                className={`mt-2 text-xs font-black transition-colors ${
                  isSubmitting || (resendLock && countdown > 0)
                    ? 'text-gray-300 cursor-not-allowed'
                    : 'text-[#04342C] hover:text-[#03251F] underline'
                }`}
              >
                {resendLock && countdown > 0 
                  ? `Kirim Ulang dalam ${formatTime(countdown)}` 
                  : 'Kirim Ulang Kode Keamanan'}
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

interface DashboardContentProps {
  profile: AffiliateProfile;
  onLogout: () => void;
}

function DashboardContent({ profile, onLogout }: DashboardContentProps) {
  const [analytics, setAnalytics] = useState<AffiliateAnalyticsResponse | null>(null);
  const [analyticsError, setAnalyticsError] = useState('');
  
  // Modals state
  const [isWdrModalOpen, setIsWdrModalOpen] = useState(false);
  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
  const [isViewsModalOpen, setIsViewsModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  // Ledger Wizard state
  const [activeLedgerTab, setActiveLedgerTab] = useState<'commissions' | 'withdrawals'>('commissions');
  const [commissionFilter, setCommissionFilter] = useState<'all' | 'paid' | 'pending'>('all');
  const [commissionPage, setCommissionPage] = useState(1);
  const [withdrawalPage, setWithdrawalPage] = useState(1);

  // Profile edit form inputs
  const [profilePhone, setProfilePhone] = useState(profile.phone || '');
  const [profileEmail, setProfileEmail] = useState(profile.email || '');
  const [profilePlatform, setProfilePlatform] = useState(profile.platform || 'tiktok');
  const [profileUsername, setProfileUsername] = useState(profile.username || '');
  const [profileError, setProfileError] = useState('');
  const [profileSuccess, setProfileSuccess] = useState(false);
  const [isProfileSubmitting, setIsProfileSubmitting] = useState(false);

  // Withdrawal form inputs
  const [wdrAmount, setWdrAmount] = useState('');
  const [wdrMethod, setWdrMethod] = useState('gopay');
  const [wdrDetails, setWdrDetails] = useState('');
  const [wdrError, setWdrError] = useState('');
  const [wdrSuccess, setWdrSuccess] = useState(false);
  const [isWdrSubmitting, setIsWdrSubmitting] = useState(false);

  const fetchDashboardData = async () => {
    try {
      const res = await fetch(`/api/affiliate/analytics/${profile.code}?t=${Date.now()}`, { cache: 'no-store' });
      const data = await res.json();
      if (data.success) {
        setAnalytics(data);
      } else {
        setAnalyticsError(data.error || 'Terjadi kesalahan memuat data analitik.');
      }
    } catch (err) {
      setAnalyticsError('Terjadi kesalahan memuat data analitik.');
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [profile.code]);

  // Upsert Custom Commission Goal
  const handleSaveGoal = async (targetAmount: number): Promise<boolean> => {
    try {
      const res = await fetch('/api/affiliate/goal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: profile.code,
          targetAmount,
          year: new Date().getFullYear(),
          month: new Date().getMonth() + 1,
        }),
      });

      const data = await res.json();
      if (data.success) {
        await fetchDashboardData();
        return true;
      }
      return false;
    } catch (e) {
      return false;
    }
  };

  // Submit manual self-reported weekly views count
  const handleSaveViews = async (channel: string, count: number, startDate: string): Promise<boolean> => {
    try {
      const res = await fetch('/api/affiliate/views', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: profile.code,
          channel,
          viewCount: count,
          weekStartDate: startDate,
        }),
      });

      const data = await res.json();
      if (data.success) {
        await fetchDashboardData();
        return true;
      }
      return false;
    } catch (e) {
      return false;
    }
  };

  // Submit Withdrawal Request
  const handleWithdrawSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setWdrError('');
    setWdrSuccess(false);
    setIsWdrSubmitting(true);

    const amountNum = parseFloat(wdrAmount);
    if (isNaN(amountNum) || amountNum <= 0) {
      setWdrError('Jumlah penarikan harus berupa angka positif.');
      setIsWdrSubmitting(false);
      return;
    }

    const availableBalance = analytics ? analytics.balance.availableWithdrawal : 0;

    if (amountNum > availableBalance) {
      setWdrError(`Saldo dompet tidak mencukupi (Saldo tersedia: Rp ${availableBalance.toLocaleString('id-ID')}).`);
      setIsWdrSubmitting(false);
      return;
    }

    if (amountNum < 25000) {
      setWdrError('Minimal penarikan dana adalah Rp 25.000.');
      setIsWdrSubmitting(false);
      return;
    }

    if (!wdrDetails.trim()) {
      setWdrError('Harap lengkapi detail rekening / nomor tujuan e-wallet Anda.');
      setIsWdrSubmitting(false);
      return;
    }

    try {
      // Find affiliate internal id
      const profileRes = await fetch(`/api/affiliate/manage?action=get_by_code&code=${profile.code}&t=${Date.now()}`, { cache: 'no-store' });
      const profileData = await profileRes.json();
      if (!profileData.success || !profileData.affiliate) {
        setWdrError('Gagal mendeteksi ID affiliate.');
        return;
      }

      const res = await fetch('/api/affiliate/manage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'withdraw',
          affiliateId: profileData.affiliate.id,
          amount: amountNum,
          method: wdrMethod,
          details: wdrDetails,
        }),
      });

      const data = await res.json();
      if (!data.success) {
        setWdrError(data.error || 'Gagal mengirimkan pengajuan.');
        return;
      }

      setWdrSuccess(true);
      setWdrAmount('');
      setWdrDetails('');

      await fetchDashboardData();

      setTimeout(() => {
        setIsWdrModalOpen(false);
        setWdrSuccess(false);
      }, 3000);
    } catch (err: any) {
      setWdrError(err.message || 'Terjadi kesalahan sistem.');
    } finally {
      setIsWdrSubmitting(false);
    }
  };

  // Submit Profile Updates
  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError('');
    setProfileSuccess(false);
    setIsProfileSubmitting(true);

    if (!profilePhone.trim() || !profileEmail.trim()) {
      setProfileError('Nomor WhatsApp dan Email wajib diisi.');
      setIsProfileSubmitting(false);
      return;
    }

    try {
      // Find affiliate internal id
      const profileRes = await fetch(`/api/affiliate/manage?action=get_by_code&code=${profile.code}&t=${Date.now()}`, { cache: 'no-store' });
      const profileData = await profileRes.json();
      if (!profileData.success || !profileData.affiliate) {
        setProfileError('Gagal mendeteksi ID affiliate.');
        setIsProfileSubmitting(false);
        return;
      }

      const res = await fetch('/api/affiliate/manage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_profile',
          affiliateId: profileData.affiliate.id,
          phone: profilePhone,
          email: profileEmail,
          platform: profilePlatform,
          username: profileUsername,
        }),
      });

      const data = await res.json();
      if (!data.success) {
        setProfileError(data.error || 'Gagal memperbarui profil.');
        return;
      }

      // Update session localStorage for cross-page sync
      localStorage.setItem('rengganis_my_affiliate', JSON.stringify(data.affiliate));
      setProfileSuccess(true);
      
      await fetchDashboardData();

      setTimeout(() => {
        setIsProfileModalOpen(false);
        setProfileSuccess(false);
        window.location.reload(); // Refresh to ensure changes propagate
      }, 1500);
    } catch (err: any) {
      setProfileError(err.message || 'Terjadi kesalahan sistem.');
    } finally {
      setIsProfileSubmitting(false);
    }
  };

  if (analyticsError) {
    return (
      <main className="min-h-screen bg-[#FDFBF7] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-gray-100 text-center text-rose-500 font-light shadow-sm">
          ⚠️ {analyticsError}
        </div>
      </main>
    );
  }

  if (!analytics) {
    return (
      <main className="min-h-screen bg-[#FDFBF7] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-gray-100 text-center text-gray-500 font-light shadow-sm">
          <div className="w-12 h-12 border-4 border-[#04342C] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-sm text-gray-500 font-light">Memuat portal afiliasi Dawet Rengganis...</p>
        </div>
      </main>
    );
  }

  // ----------------------------------------------------
  // Pagination & Filtering calculations for Ledger Wizard
  // ----------------------------------------------------
  const filteredCommissions = (analytics.commissions || []).filter((c: any) => {
    if (commissionFilter === 'all') return true;
    return c.status === commissionFilter;
  });
  const totalCommissionPages = Math.max(1, Math.ceil(filteredCommissions.length / 5));
  const paginatedCommissions = filteredCommissions.slice((commissionPage - 1) * 5, commissionPage * 5);

  const totalWithdrawalPages = Math.max(1, Math.ceil((analytics.withdrawals || []).length / 5));
  const paginatedWithdrawals = (analytics.withdrawals || []).slice((withdrawalPage - 1) * 5, withdrawalPage * 5);

  return (
    <main className="min-h-screen bg-[#FDFBF7] p-4 sm:p-6 pb-20 relative font-sans">
      <div className="absolute inset-0 opacity-2 bg-[url('https://www.transparenttextures.com/patterns/batik-subtle.png')] pointer-events-none" />

      <div className="max-w-6xl mx-auto space-y-6 relative">
        {/* 1. Header — SELALU render */}
        <AffiliateHeaderStrip profile={analytics.affiliate} onLogout={onLogout} />

        {/* Tactical Recommendations Tips */}
        {analytics.recommendations && analytics.recommendations.length > 0 && (
          <div className="bg-white border border-[#F3C477]/30 rounded-2xl p-4 shadow-sm flex items-start gap-3 relative overflow-hidden transition-all duration-300 hover:shadow-md">
            <div className="absolute top-0 left-0 bottom-0 w-1 bg-gradient-to-b from-[#F3C477] to-amber-400" />
            <div className="text-lg">💡</div>
            <div className="space-y-0.5">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">
                Tips Rekomendasi Afiliasi
              </span>
              <p className="text-xs text-gray-600 font-light leading-relaxed">
                {analytics.recommendations[0].message}
              </p>
            </div>
          </div>
        )}

        {/* 2. Smart Link Pelacak & Dompet Mitra (Top Priority Highlight Grid) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <LinkGenerator affiliateCode={profile.code} />
          <WalletCard balance={analytics.balance} onOpenWithdrawalModal={() => setIsWdrModalOpen(true)} />
        </div>

        {/* 3. Goal Tracker (HERO) — SELALU render */}
        <GoalTrackerCard goal={analytics.goal} onEdit={() => setIsGoalModalOpen(true)} />

        {/* 4. Corong Konversi (Funnel) — SELALU render */}
        <FunnelCard funnel={analytics.funnel} />

        {/* 5. Media Channels & Self Reporting */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Channels CR Performance rankings list (Spans 3 cols) */}
          <div className="lg:col-span-3">
            <ChannelPerformanceList channels={analytics.channels} />
          </div>

          {/* View Self-Reporting Card (Spans 2 cols) */}
          <div className="lg:col-span-2">
            <ViewSelfReportCard
              history={analytics.selfReportedViews}
              onOpenModal={() => setIsViewsModalOpen(true)}
            />
          </div>
        </div>

        {/* 4.5. SIMULATION INJECTOR TOOL & WITHDRAWALS LEDGER */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Interactive Tabbed Ledger Wizard (Spans 2 cols) */}
          <div id="riwayat-ledger-section" className="lg:col-span-2 bg-gradient-to-br from-white via-emerald-50/5 to-[#EAF4EE]/20 rounded-3xl p-6 border border-gray-150/50 shadow-sm space-y-5 transition-all duration-300 hover:shadow-md hover:border-primary/10">
            {/* Header Tabs */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b pb-3 border-[#04342C]/10 gap-3">
              <div className="flex gap-2">
                <button
                  onClick={() => setActiveLedgerTab('commissions')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                    activeLedgerTab === 'commissions'
                      ? 'bg-[#04342C] text-[#F3C477] border border-gold/30 shadow-md animate-fade-in'
                      : 'bg-white text-gray-500 border border-gray-200 hover:bg-gray-50 hover:text-gray-700'
                  }`}
                >
                  💰 Riwayat Komisi Afiliasi
                </button>
                <button
                  onClick={() => setActiveLedgerTab('withdrawals')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                    activeLedgerTab === 'withdrawals'
                      ? 'bg-[#04342C] text-[#F3C477] border border-gold/30 shadow-md animate-fade-in'
                      : 'bg-white text-gray-500 border border-gray-200 hover:bg-gray-50 hover:text-gray-700'
                  }`}
                >
                  📋 Riwayat Pencairan Dana
                </button>
              </div>

              {/* Commission-specific sub-filters */}
              {activeLedgerTab === 'commissions' && (
                <div className="flex items-center gap-1.5 self-stretch sm:self-auto bg-gray-100/50 p-1 rounded-xl border border-gray-250">
                  {(['all', 'paid', 'pending'] as const).map((filter) => (
                    <button
                      key={filter}
                      onClick={() => {
                        setCommissionFilter(filter);
                        setCommissionPage(1);
                      }}
                      className={`px-3 py-1 rounded-lg text-[10px] font-bold capitalize transition-all ${
                        commissionFilter === filter
                          ? 'bg-[#04342C] text-[#F3C477] shadow-sm'
                          : 'text-gray-500 hover:text-gray-800'
                      }`}
                    >
                      {filter === 'all' ? 'Semua' : filter === 'paid' ? 'Komisi Cair' : 'Tertunda'}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Content for TAB 1: COMMISSIONS */}
            {activeLedgerTab === 'commissions' && (
              <div className="space-y-4 animate-fade-in">
                <div className="overflow-x-auto rounded-2xl border border-gray-150/40">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="bg-[#04342C] text-white border-b border-[#04342C]/20">
                        <th className="p-4 text-xs sm:text-sm font-bold uppercase tracking-wider text-[#F3C477]">Tanggal Komisi</th>
                        <th className="p-4 text-xs sm:text-sm font-bold uppercase tracking-wider text-[#F3C477]">Order Ref (Rujukan)</th>
                        <th className="p-4 text-right text-xs sm:text-sm font-bold uppercase tracking-wider text-[#F3C477]">Jumlah Komisi</th>
                        <th className="p-4 text-center text-xs sm:text-sm font-bold uppercase tracking-wider text-[#F3C477]">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-150/30 text-gray-650">
                      {paginatedCommissions.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="p-8 text-center text-gray-400 font-light text-xs bg-white/50">
                            Belum ada riwayat komisi yang cocok dengan kriteria filter.
                          </td>
                        </tr>
                      ) : (
                        paginatedCommissions.map((c: any, idx: number) => (
                          <tr key={idx} className="hover:bg-[#EAF4EE]/40 transition-colors odd:bg-white even:bg-[#FEF8EC] border-b border-gray-150/40">
                            <td className="p-4 text-sm font-medium text-gray-700">
                              {new Date(c.created_at).toLocaleString('id-ID')}
                            </td>
                            <td className="p-4 font-mono font-bold text-xs text-primary">
                              {c.orderNumber}
                            </td>
                            <td className="p-4 text-right font-mono font-bold text-[#04342C] text-sm">
                              Rp {Number(c.amount).toLocaleString('id-ID')}
                            </td>
                            <td className="p-4 text-center">
                              <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                                c.status === 'paid'
                                  ? 'bg-green-50 text-green-800 border-green-200'
                                  : 'bg-amber-50 text-amber-800 border-amber-200 animate-pulse'
                              }`}>
                                {c.status === 'paid' ? 'Komisi Cair' : 'Tertunda'}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Controls */}
                {filteredCommissions.length > 5 && (
                  <div className="flex justify-between items-center text-xs text-gray-500 pt-2 border-t border-gray-100">
                    <span>
                      Halaman <strong>{commissionPage}</strong> dari <strong>{totalCommissionPages}</strong> ({filteredCommissions.length} total data)
                    </span>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setCommissionPage(prev => Math.max(1, prev - 1))}
                        disabled={commissionPage === 1}
                        className={`px-3 py-1.5 rounded-xl border text-[11px] font-bold transition-all active:scale-95 ${
                          commissionPage === 1
                            ? 'bg-gray-50 text-gray-300 border-gray-100 cursor-not-allowed'
                            : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                        }`}
                      >
                        &larr; Sebelumnya
                      </button>
                      <button
                        onClick={() => setCommissionPage(prev => Math.min(totalCommissionPages, prev + 1))}
                        disabled={commissionPage === totalCommissionPages}
                        className={`px-3 py-1.5 rounded-xl border text-[11px] font-bold transition-all active:scale-95 ${
                          commissionPage === totalCommissionPages
                            ? 'bg-gray-50 text-gray-300 border-gray-100 cursor-not-allowed'
                            : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                        }`}
                      >
                        Berikutnya &rarr;
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Content for TAB 2: WITHDRAWALS */}
            {activeLedgerTab === 'withdrawals' && (
              <div className="space-y-4 animate-fade-in">
                <div className="overflow-x-auto rounded-2xl border border-gray-150/40">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="bg-[#04342C] text-white border-b border-[#04342C]/20">
                        <th className="p-4 text-xs sm:text-sm font-bold uppercase tracking-wider text-[#F3C477]">Tanggal Pengajuan</th>
                        <th className="p-4 text-xs sm:text-sm font-bold uppercase tracking-wider text-[#F3C477]">ID Pencairan</th>
                        <th className="p-4 text-xs sm:text-sm font-bold uppercase tracking-wider text-[#F3C477]">Metode</th>
                        <th className="p-4 text-xs sm:text-sm font-bold uppercase tracking-wider text-[#F3C477]">Tujuan Transfer</th>
                        <th className="p-4 text-right text-xs sm:text-sm font-bold uppercase tracking-wider text-[#F3C477]">Jumlah</th>
                        <th className="p-4 text-center text-xs sm:text-sm font-bold uppercase tracking-wider text-[#F3C477]">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-150/30 text-gray-650">
                      {paginatedWithdrawals.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="p-8 text-center text-gray-400 font-light text-xs bg-white/50">Belum ada pengajuan pencairan dana.</td>
                        </tr>
                      ) : (
                        paginatedWithdrawals.map((w: any, idx: number) => (
                          <tr key={idx} className="hover:bg-[#EAF4EE]/40 transition-colors odd:bg-white even:bg-[#FEF8EC] border-b border-gray-150/40">
                            <td className="p-4 text-sm font-medium text-gray-700">{new Date(w.created_at).toLocaleString('id-ID')}</td>
                            <td className="p-4 text-[11px] font-mono select-all text-gray-500 font-semibold max-w-[120px] truncate" title={w.id}>{w.id}</td>
                            <td className="p-4 font-bold text-sm uppercase text-gray-700">{w.payment_method}</td>
                            <td className="p-4 text-sm text-gray-800 font-semibold max-w-xs truncate">{w.account_details}</td>
                            <td className="p-4 text-right font-mono font-bold text-[#04342C] text-sm">Rp {Number(w.amount).toLocaleString('id-ID')}</td>
                            <td className="p-4 text-center">
                              <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                                w.status === 'approved' ? 'bg-green-50 text-green-800 border-green-200' :
                                w.status === 'rejected' ? 'bg-red-50 text-red-800 border-red-200' :
                                'bg-amber-50 text-amber-800 border-amber-200'
                              }`}>
                                {w.status === 'approved' ? 'Disetujui' : w.status === 'rejected' ? 'Ditolak' : 'Proses'}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Controls */}
                {(analytics.withdrawals || []).length > 5 && (
                  <div className="flex justify-between items-center text-xs text-gray-500 pt-2 border-t border-gray-100">
                    <span>
                      Halaman <strong>{withdrawalPage}</strong> dari <strong>{totalWithdrawalPages}</strong> ({(analytics.withdrawals || []).length} total data)
                    </span>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setWithdrawalPage(prev => Math.max(1, prev - 1))}
                        disabled={withdrawalPage === 1}
                        className={`px-3 py-1.5 rounded-xl border text-[11px] font-bold transition-all active:scale-95 ${
                          withdrawalPage === 1
                            ? 'bg-gray-50 text-gray-300 border-gray-100 cursor-not-allowed'
                            : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                        }`}
                      >
                        &larr; Sebelumnya
                      </button>
                      <button
                        onClick={() => setWithdrawalPage(prev => Math.min(totalWithdrawalPages, prev + 1))}
                        disabled={withdrawalPage === totalWithdrawalPages}
                        className={`px-3 py-1.5 rounded-xl border text-[11px] font-bold transition-all active:scale-95 ${
                          withdrawalPage === totalWithdrawalPages
                            ? 'bg-gray-50 text-gray-300 border-gray-100 cursor-not-allowed'
                            : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                        }`}
                      >
                        Berikutnya &rarr;
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Sidebar: Profile details & Simulator Stack (Spans 1 col) */}
          <div className="lg:col-span-1 space-y-6">
            {/* 1. Profile Details Card */}
            <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-4 relative overflow-hidden transition-all duration-300 hover:shadow-md">
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#04342C] to-[#03251F]" />
              <h3 className="text-sm font-bold text-primary uppercase tracking-wider block border-b pb-2">👤 Profil Afiliasi Anda</h3>
              
              <div className="space-y-3.5 text-xs text-gray-650">
                <div>
                  <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">ID Mitra Afiliasi (Database ID)</span>
                  <span className="font-mono text-[10px] text-gray-700 bg-gray-50 px-2 py-1 rounded border inline-block mt-0.5 select-all font-bold tracking-tight">
                    {profile.id || '-'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Nomor WhatsApp</span>
                  <span className="font-bold text-gray-800 text-sm block mt-0.5">{profile.phone || '-'}</span>
                </div>
                <div>
                  <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Alamat Email</span>
                  <span className="font-bold text-gray-850 text-xs block mt-0.5 truncate">{profile.email || '-'}</span>
                </div>
                <div>
                  <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Platform Utama Promosi</span>
                  <span className="font-bold text-gray-800 text-sm block mt-0.5 uppercase">
                    {profile.platform ? (
                      profile.platform === 'tiktok' ? '🎵 TikTok' :
                      profile.platform === 'instagram' ? '📸 Instagram' :
                      profile.platform === 'shopee' ? '🛍️ Shopee' :
                      '📺 YouTube'
                    ) : 'Belum Diset'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Username Media Sosial</span>
                  <span className="font-mono text-xs text-gray-700 bg-gray-50 px-2 py-1 rounded border inline-block mt-0.5 select-all font-bold">
                    {profile.username || '-'}
                  </span>
                </div>
              </div>

              <div className="pt-2">
                <button
                  onClick={() => setIsProfileModalOpen(true)}
                  className="w-full py-2.5 bg-[#04342C] hover:bg-[#03251F] text-[#F3C477] font-bold text-xs rounded-xl active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 shadow-sm"
                >
                  ✏️ Edit Data Profil
                </button>
              </div>
            </div>

            {/* 2. Simulation Tool */}
            <div className="bg-white rounded-3xl p-6 border border-[#F3C477]/30 shadow-sm space-y-4 relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-amber-500 to-[#F3C477]" />
              <h3 className="text-sm font-bold text-amber-800 uppercase tracking-wider block border-b pb-2">🛠️ Simulator Komisi Afiliasi</h3>
              <p className="text-xs text-gray-500 font-light leading-relaxed">
                Gunakan tombol di bawah untuk menyimulasikan komisi masuk ke dompet Anda untuk pengujian penarikan saldo.
              </p>
              <div className="space-y-3 pt-2">
                <button
                  onClick={async () => {
                    try {
                      const profileRes = await fetch(`/api/affiliate/manage?action=get_by_code&code=${profile.code}&t=${Date.now()}`, { cache: 'no-store' });
                      const profileData = await profileRes.json();
                      if (profileData.success && profileData.affiliate) {
                        const res = await fetch('/api/affiliate/manage', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            action: 'simulate_commission',
                            affiliateId: profileData.affiliate.id,
                            amount: 15000 // 10 cups * 1500 Rp
                          })
                        });
                        const rData = await res.json();
                        if (rData.success) {
                          alert('🟢 Simulasi Berhasil: Komisi Rp 15.000 (10 cup) ditambahkan ke dompet Anda!');
                          await fetchDashboardData();
                        }
                      }
                    } catch (e) {
                      alert('🔴 Gagal menyimulasikan komisi.');
                    }
                  }}
                  className="w-full py-3 bg-[#F3C477]/10 hover:bg-[#F3C477]/20 border border-[#F3C477]/40 text-amber-900 font-bold text-xs rounded-xl active:scale-[0.98] transition-all flex items-center justify-center gap-1.5"
                >
                  📥 Simulasikan Komisi +Rp 15.000
                </button>
                <button
                  onClick={async () => {
                    try {
                      const profileRes = await fetch(`/api/affiliate/manage?action=get_by_code&code=${profile.code}&t=${Date.now()}`, { cache: 'no-store' });
                      const profileData = await profileRes.json();
                      if (profileData.success && profileData.affiliate) {
                        const res = await fetch('/api/affiliate/manage', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            action: 'simulate_commission',
                            affiliateId: profileData.affiliate.id,
                            amount: 75000 // 50 cups * 1500 Rp
                          })
                        });
                        const rData = await res.json();
                        if (rData.success) {
                          alert('🟢 Simulasi Berhasil: Komisi Rp 75.000 (50 cup) ditambahkan ke dompet Anda!');
                          await fetchDashboardData();
                        }
                      }
                    } catch (e) {
                      alert('🔴 Gagal menyimulasikan komisi.');
                    }
                  }}
                  className="w-full py-3 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-xl active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 shadow-md shadow-amber-600/10"
                >
                  🔥 Simulasikan Komisi +Rp 75.000
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* 5. Action Cards — SELALU render */}
        <div className="border-t border-gray-150/65 pt-6 mt-6">
          <ActionCardsRow
            onOpenWithdrawalModal={() => setIsWdrModalOpen(true)}
            balance={analytics.balance}
            dealsThisMonth={analytics.funnel.totalDeals}
          />
        </div>

        {/* 6. Premium Footer — Deep Green ala Rengganis & Ivory Cream */}
        <footer className="mt-16 bg-[#04342C] rounded-t-[2rem] p-8 border border-[#F3C477]/10 relative overflow-hidden shadow-xl -mx-4 sm:-mx-6 -mb-20">
          <div className="absolute inset-0 opacity-[0.02] bg-[url('https://www.transparenttextures.com/patterns/batik-subtle.png')] pointer-events-none" />
          
          <div className="flex flex-col md:flex-row justify-between items-center gap-6 relative z-10">
            <div className="text-center md:text-left space-y-2">
              <span className="font-serif italic text-[#F3C477] text-sm block">Kemitraan Eksklusif</span>
              <h4 className="text-lg font-serif font-bold text-white">Dawet Rengganis</h4>
              <p className="text-xs text-gray-300 font-light max-w-sm">
                Pelopor Dawet Premium dengan 100% Gula Aren Asli & Tanpa Pengawet. Bermitra bersama membangun kesejahteraan.
              </p>
            </div>
            
            <div className="flex flex-col items-center md:items-end gap-3">
              <span className="text-xs text-[#F3C477] font-semibold">Butuh bantuan operasional kemitraan?</span>
              <a
                href="https://wa.me/628123456789?text=Halo%20Admin%20Rengganis,%20saya%20mitra%20afiliasi%20ingin%20bertanya%20mengenai%20dashboard..."
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-white/10 hover:bg-white/15 text-white border border-white/20 rounded-xl text-xs font-bold transition-all shadow-sm active:scale-95"
              >
                💬 CS Support Afiliasi WA
              </a>
            </div>
          </div>
          
          <div className="border-t border-white/10 mt-8 pt-6 flex flex-col sm:flex-row justify-between items-center gap-4 text-[10px] text-gray-400 font-light relative z-10">
            <span>&copy; {new Date().getFullYear()} Dawet Rengganis. All rights reserved.</span>
            <div className="flex gap-4">
              <a href="#" className="hover:text-[#F3C477] transition-all">Syarat & Ketentuan</a>
              <span className="text-white/10">|</span>
              <a href="#" className="hover:text-[#F3C477] transition-all">Kebijakan Privasi</a>
            </div>
          </div>
        </footer>
      </div>

      {/* MODAL 1: GOAL CONFIGURATION SETUP */}
      <GoalSetupModal
        isOpen={isGoalModalOpen}
        onClose={() => setIsGoalModalOpen(false)}
        currentLimit={analytics.goal.targetAmount}
        onSave={handleSaveGoal}
      />

      {/* MODAL 2: MANUAL WEEKLY VIEWS LOGGING */}
      <ViewInputModal
        isOpen={isViewsModalOpen}
        onClose={() => setIsViewsModalOpen(false)}
        onSave={handleSaveViews}
      />

      {/* MODAL 3: WITHDRAWAL REQUEST FORM */}
      {isWdrModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-primaryHover/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white max-w-md w-full rounded-2xl shadow-2xl p-6 md:p-8 border border-gray-150 relative overflow-hidden animate-slide-over max-h-[90vh] overflow-y-auto">
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-emerald-600 via-[#F3C477] to-emerald-700" />

            <div className="flex justify-between items-center mb-5">
              <h3 className="text-lg font-serif font-bold text-[#04342C]">Pengajuan Pencairan Saldo</h3>
              <button
                onClick={() => setIsWdrModalOpen(false)}
                className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-250 text-gray-500 font-bold flex items-center justify-center transition-colors"
              >
                &times;
              </button>
            </div>

            {wdrError && (
              <div className="bg-red-50 text-red-700 text-xs p-3 rounded-xl mb-4 border border-red-100 font-medium">
                ⚠️ {wdrError}
              </div>
            )}

            {wdrSuccess && (
              <div className="bg-green-50 text-green-700 text-xs p-3 rounded-xl mb-4 border border-green-100 text-center animate-bounce">
                🎉 Pengajuan Berhasil Terkirim! Mohon tunggu verifikasi admin owner.
              </div>
            )}

            <form onSubmit={handleWithdrawSubmit} className="space-y-4">
              <div className="p-3.5 bg-emerald-50 rounded-xl border border-emerald-100 text-center">
                <span className="text-[10px] text-emerald-800 font-bold uppercase tracking-wider block">
                  Saldo Tersedia untuk Ditarik
                </span>
                <span className="text-lg font-bold text-[#04342C] mt-0.5 block">
                  Rp {analytics ? analytics.balance.availableWithdrawal.toLocaleString('id-ID') : '0'}
                </span>
              </div>

              <Input
                label="Jumlah Penarikan (IDR)"
                placeholder="Contoh: 50000"
                required
                type="number"
                value={wdrAmount}
                onChange={(e) => setWdrAmount(e.target.value)}
                disabled={isWdrSubmitting || wdrSuccess}
              />

              <div className="flex flex-col">
                <label className="mb-2 text-xs font-bold text-gray-400 uppercase tracking-wide">Metode Pencairan</label>
                <select
                  value={wdrMethod}
                  onChange={(e) => setWdrMethod(e.target.value)}
                  disabled={isWdrSubmitting || wdrSuccess}
                  className="px-4 py-3 rounded-xl border border-gray-200 text-sm font-semibold bg-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                >
                  <option value="gopay">💳 GoPay (E-Wallet)</option>
                  <option value="ovo">💳 OVO (E-Wallet)</option>
                  <option value="dana">💳 DANA (E-Wallet)</option>
                  <option value="bank_transfer">🏦 Transfer Rekening Bank</option>
                </select>
              </div>

              <div className="flex flex-col">
                <label className="mb-2 text-xs font-bold text-gray-400 uppercase tracking-wide">Detail Rekening / No E-Wallet</label>
                <textarea
                  placeholder={
                    wdrMethod === 'bank_transfer'
                      ? 'Format: BANK BCA - No Rekening 123456789 - A/n Budi Santoso'
                      : 'Format: No HP E-wallet (081234567890) - A/n Budi Santoso'
                  }
                  required
                  rows={3}
                  value={wdrDetails}
                  onChange={(e) => setWdrDetails(e.target.value)}
                  disabled={isWdrSubmitting || wdrSuccess}
                  className="px-4 py-3 rounded-xl border border-gray-200 text-sm font-semibold bg-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all resize-none"
                />
              </div>

              <div className="pt-2">
                <Button fullWidth variant="primary" type="submit" disabled={isWdrSubmitting || wdrSuccess}>
                  {isWdrSubmitting ? 'Mengirim Pengajuan...' : 'Ajukan Penarikan Sekarang'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: EDIT PROFILE DETAILS */}
      {isProfileModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-primaryHover/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white max-w-md w-full rounded-2xl shadow-2xl p-6 md:p-8 border border-gray-150 relative overflow-hidden animate-slide-over max-h-[90vh] overflow-y-auto">
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-emerald-600 via-[#F3C477] to-emerald-700" />

            <div className="flex justify-between items-center mb-5">
              <h3 className="text-lg font-serif font-bold text-[#04342C]">Edit Profil Afiliasi</h3>
              <button
                onClick={() => setIsProfileModalOpen(false)}
                className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-250 text-gray-500 font-bold flex items-center justify-center transition-colors"
              >
                &times;
              </button>
            </div>

            {profileError && (
              <div className="bg-red-50 text-red-700 text-xs p-3 rounded-xl mb-4 border border-red-100 font-medium">
                ⚠️ {profileError}
              </div>
            )}

            {profileSuccess && (
              <div className="bg-green-50 text-green-700 text-xs p-3 rounded-xl mb-4 border border-green-100 text-center animate-bounce">
                🎉 Profil Berhasil Diperbarui! Memuat ulang...
              </div>
            )}

            <form onSubmit={handleProfileSubmit} className="space-y-4">
              <Input
                label="Nomor WhatsApp"
                placeholder="Contoh: 08123456789"
                required
                value={profilePhone}
                onChange={(e) => setProfilePhone(e.target.value)}
                disabled={isProfileSubmitting || profileSuccess}
              />

              <Input
                label="Alamat Email"
                placeholder="Contoh: budi@gmail.com"
                required
                type="email"
                value={profileEmail}
                onChange={(e) => setProfileEmail(e.target.value)}
                disabled={isProfileSubmitting || profileSuccess}
              />

              <div className="flex flex-col">
                <label className="mb-2 text-xs font-bold text-gray-400 uppercase tracking-wide">Platform Utama Promosi</label>
                <select
                  value={profilePlatform}
                  onChange={(e) => setProfilePlatform(e.target.value)}
                  disabled={isProfileSubmitting || profileSuccess}
                  className="px-4 py-3 rounded-xl border border-gray-200 text-sm font-semibold bg-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                >
                  <option value="tiktok">🎵 TikTok</option>
                  <option value="instagram">📸 Instagram</option>
                  <option value="shopee">🛍️ Shopee</option>
                  <option value="youtube">📺 YouTube</option>
                </select>
              </div>

              <Input
                label="Username Media Sosial"
                placeholder="Contoh: @budisantoso_official"
                value={profileUsername}
                onChange={(e) => setProfileUsername(e.target.value)}
                disabled={isProfileSubmitting || profileSuccess}
              />

              <div className="pt-2">
                <Button fullWidth variant="primary" type="submit" disabled={isProfileSubmitting || profileSuccess}>
                  {isProfileSubmitting ? 'Menyimpan Perubahan...' : 'Simpan Profil'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}

function AffiliateDashboardContent() {
  const router = useRouter();
  const auth = useAffiliateAuth();
  
  const [affCodeInput, setAffCodeInput] = useState('');

  const handleLogout = () => {
    clearAffiliateSession();
    window.location.href = '/affiliate/dashboard';
  };

  if (auth.status === 'loading') {
    return (
      <main className="min-h-screen bg-[#FDFBF7] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-gray-150 text-center text-gray-500 font-light shadow-sm">
          <div className="w-12 h-12 border-4 border-[#04342C] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-sm text-gray-500 font-light">Memuat portal afiliasi Dawet Rengganis...</p>
        </div>
      </main>
    );
  }

  if (auth.status === 'unauthenticated') {
    return (
      <EmbeddedLoginPortal
        affCodeInput={affCodeInput}
        setAffCodeInput={setAffCodeInput}
      />
    );
  }

  return <DashboardContent profile={auth.profile} onLogout={handleLogout} />;
}

export default function AffiliateDashboardPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#FDFBF7] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white rounded-3xl p-8 border text-center text-gray-500 font-light shadow-sm">
            Memuat halaman dashboard...
          </div>
        </main>
      }
    >
      <AffiliateDashboardContent />
    </Suspense>
  );
}
