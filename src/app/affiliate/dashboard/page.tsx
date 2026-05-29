'use client';
import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import Link from 'next/link';

function AffiliateDashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  // Auth state
  const [affCode, setAffCode] = useState('');
  const [affiliate, setAffiliate] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [authError, setAuthError] = useState('');
  
  // Analytics & Ledger states
  const [analytics, setAnalytics] = useState<any[]>([]);
  const [withdrawals, setWithdrawals] = useState<any[]>([]);
  
  // Withdrawal Form states
  const [isWdrModalOpen, setIsWdrModalOpen] = useState(false);
  const [wdrAmount, setWdrAmount] = useState('');
  const [wdrMethod, setWdrMethod] = useState('gopay');
  const [wdrDetails, setWdrDetails] = useState('');
  const [wdrError, setWdrError] = useState('');
  const [wdrSuccess, setWdrSuccess] = useState(false);
  const [isWdrSubmitting, setIsWdrSubmitting] = useState(false);

  // Link generator states
  const [selectedChannel, setSelectedChannel] = useState('whatsapp');
  const [generatedLink, setGeneratedLink] = useState('');
  const [copied, setCopied] = useState(false);
  const [kitCopiedIndex, setKitCopiedIndex] = useState<number | null>(null);

  // Authentication & Initial Load
  useEffect(() => {
    let code = searchParams.get('code') || '';
    
    // Check localStorage if no code in URL
    if (!code && typeof window !== 'undefined') {
      const stored = localStorage.getItem('rengganis_my_affiliate');
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          code = parsed.code || '';
        } catch (e) {
          // invalid storage
        }
      }
    }

    if (code) {
      setAffCode(code.toUpperCase());
      fetchAffiliateData(code.toUpperCase());
    } else {
      setIsLoading(false);
    }
  }, [searchParams]);

  // Regenerate affiliate link when channel or affiliate code changes
  useEffect(() => {
    if (affiliate) {
      const domain = typeof window !== 'undefined' ? window.location.origin : 'https://dawet-rengganis.id';
      setGeneratedLink(`${domain}/api/affiliate/track?aff=${affiliate.code}&chan=${selectedChannel}`);
    }
  }, [affiliate, selectedChannel]);

  const fetchAffiliateData = async (code: string) => {
    setIsLoading(true);
    setAuthError('');
    try {
      // 1. Fetch affiliate profile
      const res = await fetch(`/api/affiliate/manage?action=get_by_code&code=${code}`);
      const data = await res.json();
      
      if (!data.success || !data.affiliate) {
        setAuthError('Kode Referral tidak valid atau akun dinonaktifkan.');
        setAffiliate(null);
        setIsLoading(false);
        return;
      }

      const aff = data.affiliate;
      setAffiliate(aff);
      
      // Store in localStorage for session persistence
      if (typeof window !== 'undefined') {
        localStorage.setItem('rengganis_my_affiliate', JSON.stringify(aff));
      }

      // 2. Fetch performance stats & withdrawals ledger
      const statsRes = await fetch(`/api/affiliate/manage?action=analytics&affiliateId=${aff.id}`);
      const statsData = await statsRes.json();
      
      if (statsData.success) {
        setAnalytics(statsData.analytics || []);
        setWithdrawals(statsData.withdrawals || []);
      }
    } catch (err: any) {
      setAuthError('Terjadi kegagalan koneksi data.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleManualLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (affCode.trim()) {
      router.push(`/affiliate/dashboard?code=${affCode.trim().toUpperCase()}`);
      fetchAffiliateData(affCode.trim().toUpperCase());
    }
  };

  const handleCopyLink = () => {
    if (typeof navigator !== 'undefined') {
      navigator.clipboard.writeText(generatedLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleCopyPromoKit = (text: string, index: number) => {
    if (typeof navigator !== 'undefined') {
      const finalPromoText = text.replace('[LINK_AFILIASI_KAMU]', generatedLink);
      navigator.clipboard.writeText(finalPromoText);
      setKitCopiedIndex(index);
      setTimeout(() => setKitCopiedIndex(null), 2500);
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

    if (amountNum > affiliate.wallet_balance) {
      setWdrError(`Saldo dompet tidak mencukupi (Saldo saat ini: Rp ${Number(affiliate.wallet_balance).toLocaleString('id-ID')}).`);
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
      const res = await fetch('/api/affiliate/manage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'withdraw',
          affiliateId: affiliate.id,
          amount: amountNum,
          method: wdrMethod,
          details: wdrDetails
        })
      });

      const data = await res.json();
      if (!data.success) {
        setWdrError(data.error || 'Gagal mengirimkan pengajuan.');
        return;
      }

      setWdrSuccess(true);
      setWdrAmount('');
      setWdrDetails('');
      
      // Reload stats
      fetchAffiliateData(affiliate.code);
      
      // Close modal after delay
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

  // ----------------------------------------------------
  // PROMO COPYWRITING KIT TEMPLATES
  // ----------------------------------------------------
  const PROMO_KITS = [
    {
      title: 'Kit 1: Fokus Kesegaran (Cocok untuk Siang Hari)',
      text: '🌞 Panas Surabaya menyengat banget hari ini! Redakan dahaga kamu pake kesegaran Dawet Rengganis. Cendol pandan suji murni buatan rumah, saus salted caramel lumer, plus kuah creamy yang super segar & halal. \n\n🎉 Gunakan kupon diskon [KODE_KUPON] untuk potongan langsung! \n\n👉 Pesan cepat di sini: [LINK_AFILIASI_KAMU]',
    },
    {
      title: 'Kit 2: Fokus Diskon Kupon (Penawaran Menarik)',
      text: '🥤 Pengen minum yang manis & segar tapi tetep hemat? Cobain menu favorit Dawet Rengganis Salted Caramel & Taro! Cita rasa premium nusantara harga bersahabat. \n\n🎟️ Klaim diskon khusus dengan memesan lewat link referral di bawah atau masukkan kode kupon "[KODE_KUPON]" saat checkout! \n\n👉 Klik link untuk memesan: [LINK_AFILIASI_KAMU]',
    },
    {
      title: 'Kit 3: Fokus Event / Rombongan (Wedding / Gathering)',
      text: '✨ Ada rencana acara arisan, wedding, syukuran, atau rapat dinas di Surabaya? Sajikan menu gubukan premium Dawet Rengganis yang pasti disukai semua tamu! Higienis, elegan, dan harga sangat terjangkau. \n\n📞 Konsultasi menu & pemesanan paket rombongan hubungi admin kami melalui web di link berikut: \n\n👉 [LINK_AFILIASI_KAMU]'
    }
  ];

  // Calculated totals
  const totalClicks = analytics.reduce((sum, item) => sum + (item.clicks || 0), 0);
  const totalConversions = analytics.reduce((sum, item) => sum + (item.conversions || 0), 0);
  const conversionRate = totalClicks > 0 ? ((totalConversions / totalClicks) * 100).toFixed(1) : '0';
  const totalEarnings = withdrawals.reduce((sum, item) => sum + (item.status === 'approved' ? Number(item.amount) : 0), 0) + Number(affiliate?.wallet_balance || 0);

  // loading state
  if (isLoading && !affiliate) {
    return (
      <main className="min-h-screen bg-ivory flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 border text-center text-gray-500 font-light shadow-sm">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          Memuat halaman dashboard...
        </div>
      </main>
    );
  }

  // Not logged in / code verification form
  if (!affiliate) {
    return (
      <main className="min-h-screen bg-ivory flex items-center justify-center p-6 relative">
        <div className="absolute inset-0 opacity-5 bg-[url('https://www.transparenttextures.com/patterns/batik-subtle.png')] pointer-events-none"></div>
        <div className="max-w-md w-full bg-white rounded-3xl shadow-xl p-8 border border-gray-100 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-emerald-600 via-gold to-emerald-700"></div>
          
          <div className="text-center mb-8">
            <span className="font-serif italic text-gold text-base">Portal Mitra</span>
            <h1 className="text-2xl font-serif font-bold text-primaryHover mt-1">Dashboard Afiliasi</h1>
            <p className="text-xs text-gray-400 font-light mt-2">
              Masukkan kode referral Anda untuk memantau performa, saldo, dan mengambil outreach kit promosi.
            </p>
          </div>

          {authError && (
            <div className="bg-red-50 text-red-700 text-xs p-3.5 rounded-xl mb-5 border border-red-100 font-medium">
              ⚠️ {authError}
            </div>
          )}

          <form onSubmit={handleManualLogin} className="space-y-4">
            <Input
              label="Kode Referral Afiliasi Anda"
              placeholder="Contoh: BUDI723"
              required
              value={affCode}
              onChange={(e) => setAffCode(e.target.value.toUpperCase())}
            />
            <Button fullWidth variant="primary" type="submit">
              Buka Dashboard
            </Button>
          </form>

          <div className="text-center mt-6 text-xs text-gray-400">
            Belum terdaftar sebagai mitra afiliasi?{' '}
            <Link href="/affiliate/daftar">
              <span className="text-primary font-bold hover:underline cursor-pointer">Daftar sekarang &rarr;</span>
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-ivory p-4 sm:p-6 pb-20 relative font-sans">
      <div className="absolute inset-0 opacity-2 bg-[url('https://www.transparenttextures.com/patterns/batik-subtle.png')] pointer-events-none"></div>
      
      <div className="max-w-6xl mx-auto space-y-6 relative">
        
        {/* Header Widget */}
        <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center text-xl shrink-0 font-serif font-bold">
              {affiliate.name.charAt(0)}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-serif font-bold text-primaryHover">{affiliate.name}</h1>
                <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full capitalize">
                  {affiliate.status}
                </span>
              </div>
              <p className="text-xs text-gray-400 font-light mt-0.5">{affiliate.email} | Code: <span className="font-mono font-bold text-primary">{affiliate.code}</span></p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <a 
              href="https://chat.whatsapp.com/K7lXv2N6Y5oEaDawetRengganis" 
              target="_blank" 
              rel="noopener noreferrer"
              className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold px-4 py-2.5 rounded-xl border border-emerald-100 transition-colors flex items-center gap-1.5"
            >
              💬 Grup Bimbingan WA
            </a>
            <button 
              onClick={() => {
                if (typeof window !== 'undefined') {
                  localStorage.removeItem('rengganis_my_affiliate');
                }
                setAffiliate(null);
                router.push('/affiliate/dashboard');
              }}
              className="bg-gray-50 hover:bg-gray-100 text-gray-500 text-xs font-bold px-4 py-2.5 rounded-xl border border-gray-200 transition-colors"
            >
              Keluar
            </button>
          </div>
        </div>

        {/* STATS OVERVIEW CARDS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Current Wallet */}
          <div className="bg-white rounded-3xl p-5 border border-gray-100 shadow-sm relative overflow-hidden flex flex-col justify-between h-36">
            <div>
              <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Saldo Dompet Saat Ini</span>
              <span className="text-2xl font-bold text-primary mt-1 block">Rp {Number(affiliate.wallet_balance).toLocaleString('id-ID')}</span>
            </div>
            <button 
              onClick={() => setIsWdrModalOpen(true)}
              className="w-full py-2 bg-gradient-to-r from-emerald-700 to-emerald-600 hover:from-emerald-800 hover:to-emerald-700 active:scale-[0.98] text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-1.5"
            >
              💸 Tarik Saldo Komisi
            </button>
          </div>

          {/* Card 2: Total Clicks */}
          <div className="bg-white rounded-3xl p-5 border border-gray-100 shadow-sm flex flex-col justify-between h-36">
            <div>
              <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Total Kunjungan Link (Klik)</span>
              <span className="text-2xl font-bold text-gray-800 mt-1 block">{totalClicks.toLocaleString('id-ID')} Klik</span>
            </div>
            <span className="text-[10px] text-gray-400 font-light block leading-tight">Tersebar dari link WhatsApp, Instagram, TikTok & Copy-writing.</span>
          </div>

          {/* Card 3: conversions & CTR */}
          <div className="bg-white rounded-3xl p-5 border border-gray-100 shadow-sm flex flex-col justify-between h-36">
            <div>
              <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Total Deal (Conversions)</span>
              <span className="text-2xl font-bold text-goldHover mt-1 block">{totalConversions} Deal</span>
            </div>
            <div className="flex justify-between items-center text-[10px] text-gray-400 border-t pt-1.5 border-gray-100">
              <span>Conversion Rate (CTR):</span>
              <span className="font-bold text-primary">{conversionRate}%</span>
            </div>
          </div>

          {/* Card 4: Total Commission Earned */}
          <div className="bg-white rounded-3xl p-5 border border-gray-100 shadow-sm flex flex-col justify-between h-36">
            <div>
              <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Total Pendapatan Terakumulasi</span>
              <span className="text-2xl font-bold text-primaryHover mt-1 block">Rp {totalEarnings.toLocaleString('id-ID')}</span>
            </div>
            <span className="text-[10px] text-emerald-600 font-medium block bg-emerald-50 px-2 py-1 rounded-lg border border-emerald-100 text-center">
              🎉 Hebat! Terus bagikan kesegaran!
            </span>
          </div>
        </div>

        {/* BOTTOM SECTION GRID: Tracking Link + Analytics & Promo kits */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* LEFT SIDE (2 COLS): Link generator & Analytics table */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Link Generator Widget */}
            <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-4">
              <h3 className="text-sm font-bold text-primary uppercase tracking-wider block border-b pb-2">🔗 Smart Multi-Channel Link Generator</h3>
              
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col">
                    <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">Pilih Saluran Media Sosial</label>
                    <select
                      value={selectedChannel}
                      onChange={(e) => setSelectedChannel(e.target.value)}
                      className="px-4 py-3 rounded-xl border border-gray-200 text-sm font-medium bg-white focus:outline-none focus:ring-1 focus:ring-primary"
                    >
                      <option value="whatsapp">📱 WhatsApp (Status & Chat)</option>
                      <option value="instagram">📸 Instagram (Story & Bio)</option>
                      <option value="tiktok">🎵 TikTok (Link Bio / Konten)</option>
                      <option value="facebook">👥 Facebook (Post & Group)</option>
                      <option value="other">🌐 Media Lainnya (Blog, Web, DLL)</option>
                    </select>
                  </div>
                  
                  <div className="flex flex-col justify-end">
                    <button 
                      onClick={handleCopyLink}
                      className={`w-full py-3 ${copied ? 'bg-emerald-600' : 'bg-primary hover:bg-primaryHover'} active:scale-[0.98] text-white font-bold text-sm rounded-xl transition-all shadow-md flex items-center justify-center gap-1.5`}
                    >
                      {copied ? '✅ Link Berhasil Disalin!' : '📋 Salin Link Referral'}
                    </button>
                  </div>
                </div>

                <div className="bg-gray-50 rounded-xl p-3.5 border font-mono text-xs text-gray-500 overflow-x-auto select-all break-all whitespace-pre-wrap">
                  {generatedLink}
                </div>
              </div>
            </div>

            {/* Performance Analytics Channel Table */}
            <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-4">
              <h3 className="text-sm font-bold text-primary uppercase tracking-wider block border-b pb-2">📊 Analisis Performa Multi-Saluran</h3>
              
              <div className="overflow-x-auto rounded-2xl border border-gray-100">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="bg-gray-50 text-gray-400 text-xs font-bold uppercase border-b border-gray-150">
                      <th className="p-4">Nama Saluran</th>
                      <th className="p-4 text-center">Impression (Estimasi)</th>
                      <th className="p-4 text-center">Kunjungan (Klik)</th>
                      <th className="p-4 text-center">Konversi (Deal)</th>
                      <th className="p-4 text-center">Rasio Konversi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-gray-650">
                    {analytics.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="p-8 text-center text-gray-400 font-light text-xs">Belum ada statistik performa terekam.</td>
                      </tr>
                    ) : (
                      analytics.map((item, idx) => {
                        const rate = item.clicks > 0 ? ((item.conversions / item.clicks) * 100).toFixed(1) : '0';
                        return (
                          <tr key={idx} className="hover:bg-gray-50/50 transition-colors">
                            <td className="p-4 font-bold text-gray-800 capitalize flex items-center gap-2">
                              <span>
                                {item.channel === 'whatsapp' ? '📱' : item.channel === 'instagram' ? '📸' : item.channel === 'tiktok' ? '🎵' : item.channel === 'facebook' ? '👥' : '🌐'}
                              </span>
                              {item.channel}
                            </td>
                            <td className="p-4 text-center text-gray-500 font-mono">-</td>
                            <td className="p-4 text-center font-mono font-bold text-gray-700">{item.clicks || 0}</td>
                            <td className="p-4 text-center font-mono font-bold text-goldHover">{item.conversions || 0}</td>
                            <td className="p-4 text-center font-mono text-xs font-semibold text-primary">{rate}%</td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Withdrawal Ledger History */}
            <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-4">
              <h3 className="text-sm font-bold text-primary uppercase tracking-wider block border-b pb-2">📋 Riwayat Pencairan Dana (Withdrawals Ledger)</h3>
              
              <div className="overflow-x-auto rounded-2xl border border-gray-100">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="bg-gray-50 text-gray-400 text-xs font-bold uppercase border-b border-gray-150">
                      <th className="p-4">Tanggal Pengajuan</th>
                      <th className="p-4">Metode</th>
                      <th className="p-4">Tujuan Transfer</th>
                      <th className="p-4 text-right">Jumlah</th>
                      <th className="p-4 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-gray-650">
                    {withdrawals.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="p-8 text-center text-gray-400 font-light text-xs">Belum ada pengajuan pencairan dana.</td>
                      </tr>
                    ) : (
                      withdrawals.map((item, idx) => (
                        <tr key={idx} className="hover:bg-gray-50/50 transition-colors">
                          <td className="p-4 text-xs font-light text-gray-500">{new Date(item.created_at).toLocaleString('id-ID')}</td>
                          <td className="p-4 font-bold text-xs uppercase text-gray-700">{item.payment_method}</td>
                          <td className="p-4 text-xs text-gray-600 font-medium max-w-xs truncate">{item.account_details}</td>
                          <td className="p-4 text-right font-mono font-bold text-primary">Rp {Number(item.amount).toLocaleString('id-ID')}</td>
                          <td className="p-4 text-center">
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              item.status === 'approved' ? 'bg-green-150 text-green-800' :
                              item.status === 'rejected' ? 'bg-red-150 text-red-800' :
                              'bg-amber-100 text-amber-800'
                            }`}>
                              {item.status === 'approved' ? 'Disetujui' : item.status === 'rejected' ? 'Ditolak' : 'Proses'}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

          </div>

          {/* RIGHT SIDE (1 COL): Promotion kits Outreach Kit */}
          <div className="space-y-6">
            
            {/* Outreach Marketing Kit */}
            <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-4">
              <h3 className="text-sm font-bold text-primary uppercase tracking-wider block border-b pb-2">📋 AI Copywriting Kit Siap Pakai</h3>
              <p className="text-xs text-gray-400 font-light leading-relaxed">
                Salin teks di bawah ini ke media sosial Anda. Kode kupon & link referral pelacak otomatis disematkan langsung!
              </p>

              <div className="space-y-5">
                {PROMO_KITS.map((kit, index) => {
                  const processedText = kit.text
                    .replace(/\[KODE_KUPON\]/g, affiliate.coupon_code)
                    .replace(/\[LINK_AFILIASI_KAMU\]/g, generatedLink);

                  return (
                    <div key={index} className="bg-gray-50 rounded-2xl p-4 border border-gray-100 space-y-3">
                      <h4 className="font-bold text-primary text-xs">{kit.title}</h4>
                      <div className="bg-white p-3 rounded-xl border border-gray-200 text-xs text-gray-600 select-all font-light whitespace-pre-wrap leading-relaxed max-h-36 overflow-y-auto">
                        {processedText}
                      </div>
                      <button
                        onClick={() => handleCopyPromoKit(kit.text.replace(/\[KODE_KUPON\]/g, affiliate.coupon_code), index)}
                        className={`w-full py-2 ${kitCopiedIndex === index ? 'bg-emerald-600' : 'bg-gray-100 hover:bg-gray-200'} active:scale-[0.98] ${kitCopiedIndex === index ? 'text-white' : 'text-gray-700'} font-bold text-xs rounded-lg transition-all border border-gray-250/20`}
                      >
                        {kitCopiedIndex === index ? '✅ Berhasil Disalin!' : '📋 Salin Outreach Kit ini'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>

        </div>

      </div>

      {/* WITHDRAWAL DIALOG REQUEST MODAL */}
      {isWdrModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-primaryHover/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white max-w-md w-full rounded-3xl shadow-2xl p-6 md:p-8 border border-gray-150 relative overflow-hidden animate-slide-over max-h-[90vh] overflow-y-auto">
            {/* Decorative top accent */}
            <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-emerald-600 via-gold to-emerald-700"></div>

            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-serif font-bold text-primaryHover">Pengajuan Pencairan Saldo</h3>
              <button 
                onClick={() => setIsWdrModalOpen(false)}
                className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-500 font-bold flex items-center justify-center"
              >
                &times;
              </button>
            </div>

            {wdrError && (
              <div className="bg-red-50 text-red-700 text-xs p-3.5 rounded-xl mb-5 border border-red-100 font-medium">
                ⚠️ {wdrError}
              </div>
            )}

            {wdrSuccess && (
              <div className="bg-green-50 text-green-700 text-sm p-4 rounded-xl mb-5 border border-green-100 text-center animate-bounce">
                🎉 Pengajuan Berhasil Terkirim! Mohon tunggu verifikasi admin owner.
              </div>
            )}

            <form onSubmit={handleWithdrawSubmit} className="space-y-4">
              
              <div className="p-3 bg-emerald-50 rounded-2xl border border-emerald-100 text-center">
                <span className="text-[10px] text-emerald-800 font-bold uppercase tracking-wider block">Saldo Tersedia untuk Ditarik</span>
                <span className="text-lg font-bold text-primary mt-0.5 block">Rp {Number(affiliate.wallet_balance).toLocaleString('id-ID')}</span>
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

              <div className="flex flex-col mb-4">
                <label className="mb-2 text-sm font-medium text-foreground">Metode Pencairan</label>
                <select
                  value={wdrMethod}
                  onChange={(e) => setWdrMethod(e.target.value)}
                  disabled={isWdrSubmitting || wdrSuccess}
                  className="px-4 py-3 rounded-lg border bg-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent border-gray-200 text-sm"
                >
                  <option value="gopay">💳 GoPay (E-Wallet)</option>
                  <option value="ovo">💳 OVO (E-Wallet)</option>
                  <option value="dana">💳 DANA (E-Wallet)</option>
                  <option value="bank_transfer">🏦 Transfer Rekening Bank</option>
                </select>
              </div>

              <div className="flex flex-col mb-4">
                <label className="mb-2 text-sm font-medium text-foreground">Detail Rekening / No E-Wallet</label>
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
                  className="px-4 py-3 rounded-lg border bg-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent border-gray-200 text-sm resize-none"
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

export default function AffiliateDashboardPage() {
  return (
    <Suspense fallback={
      <main className="min-h-screen bg-ivory flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 border text-center text-gray-500 font-light shadow-sm">
          Memuat halaman dashboard...
        </div>
      </main>
    }>
      <AffiliateDashboardContent />
    </Suspense>
  );
}
