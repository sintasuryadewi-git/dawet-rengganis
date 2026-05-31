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
import FunnelCard from '@/components/affiliate/FunnelCard';
import ChannelPerformanceList from '@/components/affiliate/ChannelPerformanceList';
import LinkGenerator from '@/components/affiliate/LinkGenerator';
import ViewSelfReportCard from '@/components/affiliate/ViewSelfReportCard';
import ViewInputModal from '@/components/affiliate/ViewInputModal';
import ActionCardsRow from '@/components/affiliate/ActionCardsRow';

// Shared hooks & types
import { useAffiliateAuth } from '@/lib/hooks/useAffiliateAuth';
import { AffiliateAnalyticsResponse, AffiliateProfile } from '@/components/affiliate/types';
import { clearAffiliateSession } from '@/lib/affiliate-auth';

interface EmbeddedLoginPortalProps {
  affCodeInput: string;
  setAffCodeInput: (code: string) => void;
  authError: string;
  onSubmit: (e: React.FormEvent) => void;
}

function EmbeddedLoginPortal({ affCodeInput, setAffCodeInput, authError, onSubmit }: EmbeddedLoginPortalProps) {
  return (
    <main className="min-h-screen bg-[#FDFBF7] flex items-center justify-center p-6 relative">
      <div className="absolute inset-0 opacity-5 bg-[url('https://www.transparenttextures.com/patterns/batik-subtle.png')] pointer-events-none" />
      <div className="max-w-md w-full bg-white rounded-3xl shadow-xl p-8 border border-gray-150 relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-[#04342C] via-[#F3C477] to-emerald-700" />

        <div className="text-center mb-8">
          <span className="font-serif italic text-[#F3C477] text-base">Portal Kemitraan</span>
          <h1 className="text-2xl font-serif font-bold text-[#04342C] mt-1">Dashboard Afiliasi</h1>
          <p className="text-xs text-gray-400 font-light mt-2 leading-relaxed">
            Masukkan kode referral Anda untuk memantau performa, saldo wallet, target komisi, dan mengambil outreach kit promosi.
          </p>
        </div>

        {authError && (
          <div className="bg-red-50 text-red-700 text-xs p-3.5 rounded-xl mb-5 border border-red-100 font-medium">
            ⚠️ {authError}
          </div>
        )}

        <form onSubmit={onSubmit} className="space-y-4">
          <Input
            label="Kode Referral Afiliasi Anda"
            placeholder="Contoh: BUDI723"
            required
            value={affCodeInput}
            onChange={(e) => setAffCodeInput(e.target.value.toUpperCase())}
          />
          <Button fullWidth variant="primary" type="submit">
            Masuk Dashboard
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

  // Withdrawal form inputs
  const [wdrAmount, setWdrAmount] = useState('');
  const [wdrMethod, setWdrMethod] = useState('gopay');
  const [wdrDetails, setWdrDetails] = useState('');
  const [wdrError, setWdrError] = useState('');
  const [wdrSuccess, setWdrSuccess] = useState(false);
  const [isWdrSubmitting, setIsWdrSubmitting] = useState(false);

  const fetchDashboardData = async () => {
    try {
      const res = await fetch(`/api/affiliate/analytics/${profile.code}`);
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
      const profileRes = await fetch(`/api/affiliate/manage?action=get_by_code&code=${profile.code}`);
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

        {/* 2. Goal Tracker (HERO) — SELALU render */}
        <GoalTrackerCard goal={analytics.goal} onEdit={() => setIsGoalModalOpen(true)} />

        {/* 3. Funnel — SELALU render */}
        <FunnelCard
          funnel={analytics.funnel}
          balance={analytics.balance}
          onOpenWithdrawalModal={() => setIsWdrModalOpen(true)}
        />

        {/* 4. Link Generator & Media Channels */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Smart Link Generator (Spans 2 cols) */}
          <div className="lg:col-span-2 space-y-6">
            <LinkGenerator affiliateCode={profile.code} />
            
            {/* View Self-Reporting Card */}
            <ViewSelfReportCard
              history={analytics.selfReportedViews}
              onOpenModal={() => setIsViewsModalOpen(true)}
            />
          </div>

          {/* Channels CR Performance rankings list (Spans 3 cols) */}
          <div className="lg:col-span-3">
            <ChannelPerformanceList channels={analytics.channels} />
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
    </main>
  );
}

function AffiliateDashboardContent() {
  const router = useRouter();
  const auth = useAffiliateAuth();
  
  const [affCodeInput, setAffCodeInput] = useState('');
  const [authError, setAuthError] = useState('');

  const handleManualLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (affCodeInput.trim()) {
      const trimmed = affCodeInput.trim().toUpperCase();
      try {
        const res = await fetch(`/api/affiliate/manage?action=get_by_code&code=${trimmed}`);
        const data = await res.json();
        if (data.success && data.affiliate) {
          localStorage.setItem('rengganis_my_affiliate', JSON.stringify(data.affiliate));
          router.push(`/affiliate/dashboard?code=${trimmed}`);
          window.location.reload();
        } else {
          setAuthError('Kode Referral tidak valid atau akun dinonaktifkan.');
        }
      } catch (err) {
        setAuthError('Terjadi kesalahan memverifikasi kode.');
      }
    }
  };

  const handleLogout = () => {
    clearAffiliateSession();
    router.push('/affiliate/dashboard');
    window.location.reload();
  };

  if (auth.status === 'loading') {
    return (
      <main className="min-h-screen bg-[#FDFBF7] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-gray-100 text-center text-gray-500 font-light shadow-sm">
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
        authError={authError}
        onSubmit={handleManualLogin}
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
