'use client';
import { AdminLayout } from '@/components/AdminLayout';
import { useState, useEffect } from 'react';

export default function AnalyticsDashboard() {
  const [daysRange, setDaysRange] = useState<number>(7);
  const [analyticsData, setAnalyticsData] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    fetchAnalyticsData();
  }, [daysRange]);

  const fetchAnalyticsData = async () => {
    setIsLoading(true);
    try {
      const analyticRes = await fetch(`/api/stempel/manage?action=analytics&days=${daysRange}`);
      const data = await analyticRes.json();
      
      if (data.success && data.analytics) {
        setAnalyticsData(data.analytics);
      }
    } catch (err) {
      console.error('Gagal memuat data analitik:', err);
      showToast('❌ Gagal memuat data analitik.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetAnalytics = async () => {
    if (!confirm('Apakah Anda yakin ingin menghapus semua data simulasi funnel? Ini hanya akan menghapus data di Cart, Checkout, dan Success.')) {
      return;
    }
    
    setIsLoading(true);
    try {
      const res = await fetch('/api/stempel/manage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reset_analytics' })
      });
      
      const result = await res.json();
      if (result.success) {
        showToast('🧹 Data funnel simulasi berhasil di-reset!');
        await fetchAnalyticsData();
      } else {
        showToast('❌ Gagal melakukan reset data.');
      }
    } catch (err) {
      console.error(err);
      showToast('❌ Terjadi kesalahan saat mereset.');
    } finally {
      setIsLoading(false);
    }
  };

  const triggerMockEvent = async (type: 'add_to_cart' | 'checkout_init' | 'order_success') => {
    showToast(`⚡ Simulasi Event "${type}" berhasil dikirim!`);
    // Dispatch custom event to simulate tracking
    if (typeof window !== 'undefined') {
      const event = new CustomEvent('rengganis_track_conversion', {
        detail: { eventType: type, eventData: { amount: 15000 } }
      });
      window.dispatchEvent(event);
    }
    
    // Auto refetch after 800ms so simulator feels instant
    setTimeout(() => {
      fetchAnalyticsData();
    }, 800);
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  if (isLoading || !analyticsData) {
    return (
      <AdminLayout title="Analisis Pengunjung (GA4)">
        <div className="flex flex-col items-center justify-center min-h-[400px] text-gray-400">
          <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin mb-3"></div>
          <p className="text-xs font-light font-mono">Mempersiapkan Laporan Analitik Rengganis...</p>
        </div>
      </AdminLayout>
    );
  }

  const { overview, deviceDistribution, trafficSources, osDistribution, dailyTrends, conversionFunnel } = analyticsData;

  // Helpers for custom premium SVG Line Chart plotting - optimized for wide full-row layout
  const maxPV = Math.max(...dailyTrends.map((t: any) => t.pv), ...dailyTrends.map((t: any) => t.uv), 10);
  const chartHeight = 160;
  const chartWidth = 720; // Expanded chart width for full-row layout
  const paddingX = 40;
  const paddingY = 20;
  const divisor = Math.max(1, dailyTrends.length - 1);

  // Generate SVG coordinates for PV and UV lines
  const pointsPV = dailyTrends.map((t: any, idx: number) => {
    const x = paddingX + (idx * (chartWidth - paddingX * 2)) / divisor;
    const y = chartHeight - paddingY - (t.pv / maxPV) * (chartHeight - paddingY * 2);
    return `${x},${y}`;
  }).join(' ');

  const pointsUV = dailyTrends.map((t: any, idx: number) => {
    const x = paddingX + (idx * (chartWidth - paddingX * 2)) / divisor;
    const y = chartHeight - paddingY - (t.uv / maxPV) * (chartHeight - paddingY * 2);
    return `${x},${y}`;
  }).join(' ');

  return (
    <AdminLayout title="Visitor Analytics (GA4)">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#0B251A] text-ivory border-2 border-gold px-6 py-4 rounded-2xl shadow-2xl animate-bounce text-xs font-bold font-mono">
          {toastMessage}
        </div>
      )}

      {/* Top Filter Panel */}
      <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4 bg-white p-6 rounded-3xl border border-gray-150 shadow-sm mb-6">
        <div>
          <h2 className="font-serif font-black text-[#04342C] text-xl">Dashboard Lalu Lintas Pelanggan</h2>
          <p className="text-sm text-gray-600 font-normal mt-1.5">Analisis konversi dan demografi pengunjung Dawet Rengganis secara real-time.</p>
        </div>
        
        {/* Days range selector tabs and Reset button */}
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="flex bg-gray-50 p-1 rounded-xl border border-gray-150 gap-1 text-[11px] font-bold text-gray-600">
            {[
              { val: 7, label: '7 Hari' },
              { val: 30, label: '30 Hari' },
              { val: 90, label: '90 Hari' },
              { val: 180, label: '6 Bulan' },
              { val: 365, label: '1 Tahun' }
            ].map((range) => (
              <button
                key={range.val}
                onClick={() => setDaysRange(range.val)}
                className={`px-3 py-1.5 rounded-lg transition-all ${daysRange === range.val ? 'bg-primary text-white shadow-sm' : 'hover:text-primary'}`}
              >
                {range.label}
              </button>
            ))}
          </div>

          <button
            onClick={handleResetAnalytics}
            className="px-4 py-2 rounded-xl text-[11px] font-black tracking-wider uppercase bg-red-50 text-red-600 hover:bg-red-100 active:scale-95 transition-all border border-red-200/50 flex items-center gap-1.5"
          >
            🗑️ Reset Corong Funnel
          </button>
        </div>
      </div>

      {/* KPI METRICS OVERVIEW CARDS GRID */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-6">
        {[
          { title: 'Total Kunjungan (Sessions)', val: overview.totalSessions.toLocaleString('id-ID'), icon: '📈', desc: 'Sesi interaksi aktif', color: 'text-primary' },
          { title: 'Pengunjung Unik (UV)', val: overview.uniqueVisitors.toLocaleString('id-ID'), icon: '👤', desc: 'Pembeli unik terdeteksi', color: 'text-amber-600' },
          { title: 'Halaman Dilihat (PV)', val: overview.totalPageViews.toLocaleString('id-ID'), icon: '👁️', desc: 'Total load halaman web', color: 'text-emerald-600' },
          { title: 'Rasio Konversi (CVR)', val: `${overview.conversionRate}%`, icon: '🎯', desc: 'Pengunjung hingga menjadi Deal', color: 'text-gold' }
        ].map((kpi, idx) => (
          <div key={idx} className="bg-white rounded-3xl p-5 border border-gray-150 shadow-sm flex flex-col justify-between min-h-[120px] transition-all hover:shadow-md">
            <div className="flex justify-between items-start gap-3">
              <div>
                <span className="text-xs text-gray-400 font-bold uppercase tracking-wider block">{kpi.title}</span>
                <h3 className={`text-2xl sm:text-3xl font-mono font-black mt-1.5 ${kpi.color}`}>{kpi.val}</h3>
              </div>
              <span className="text-2xl p-2 bg-gray-50 rounded-xl shrink-0">{kpi.icon}</span>
            </div>
            <span className="text-xs text-gray-500 font-medium italic mt-2.5">{kpi.desc}</span>
          </div>
        ))}
      </div>

      {/* 1. TREN KUNJUNGAN HARIAN (PV & UV) - FULL WIDTH CARD */}
      <div className="bg-white rounded-3xl p-6 border border-gray-150 shadow-sm mb-6 space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b pb-3.5">
          <div>
            <h3 className="text-sm font-bold text-[#04342C] uppercase tracking-wider">📈 Tren Kunjungan Harian (PV & UV) - Nasional</h3>
            <p className="text-xs text-gray-500 font-normal mt-1">Statistik perbandingan load halaman website (Page Views) vs pengunjung unik (Unique Visitors) secara real-time.</p>
          </div>
          {/* Chart Legend */}
          <div className="flex gap-3 text-xs font-bold text-gray-600 shrink-0">
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-emerald-500"></span> Page Views</span>
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-amber-500"></span> Unique Visitors</span>
          </div>
        </div>

        <div className="relative w-full overflow-x-auto pt-4">
          <svg 
            viewBox={`0 0 ${chartWidth} ${chartHeight}`} 
            className="w-full min-w-[650px] h-[190px] overflow-visible"
          >
            {/* Horizontal grid lines */}
            {Array.from({ length: 4 }).map((_, i) => {
              const y = paddingY + (i * (chartHeight - paddingY * 2)) / 3;
              return (
                <line 
                  key={i} 
                  x1={paddingX} 
                  y1={y} 
                  x2={chartWidth - paddingX} 
                  y2={y} 
                  stroke="#f3f4f6" 
                  strokeWidth={1} 
                  strokeDasharray="4 4"
                />
              );
            })}

            {/* Page Views Line (Green) */}
            {dailyTrends.length > 1 && (
              <polyline
                fill="none"
                stroke="#10b981"
                strokeWidth={3.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                points={pointsPV}
                className="drop-shadow-[0_2px_4px_rgba(16,185,129,0.2)]"
              />
            )}

            {/* Unique Visitors Line (Amber/Gold) */}
            {dailyTrends.length > 1 && (
              <polyline
                fill="none"
                stroke="#f59e0b"
                strokeWidth={3}
                strokeLinecap="round"
                strokeLinejoin="round"
                points={pointsUV}
                className="drop-shadow-[0_2px_4px_rgba(245,158,11,0.2)]"
              />
            )}

            {/* Dynamic plotting coordinate circles */}
            {dailyTrends.map((t: any, idx: number) => {
              const x = paddingX + (idx * (chartWidth - paddingX * 2)) / divisor;
              const yPV = chartHeight - paddingY - (t.pv / maxPV) * (chartHeight - paddingY * 2);
              const yUV = chartHeight - paddingY - (t.uv / maxPV) * (chartHeight - paddingY * 2);
              
              return (
                <g key={idx} className="group">
                  {/* Circle Node Pageviews */}
                  <circle cx={x} cy={yPV} r={4.5} fill="#10b981" stroke="#fff" strokeWidth={1.5} className="cursor-pointer hover:r-6 transition-all" />
                  {/* Circle Node Visitors */}
                  <circle cx={x} cy={yUV} r={4} fill="#f59e0b" stroke="#fff" strokeWidth={1.5} className="cursor-pointer hover:r-6 transition-all" />
                  
                  {/* Hover text label */}
                  <text x={x} y={yPV - 10} textAnchor="middle" className="text-[8px] font-mono font-bold fill-emerald-600 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">{t.pv}</text>
                </g>
              );
            })}

            {/* X Axis Labels with Collision Prevention */}
            {dailyTrends.map((t: any, idx: number) => {
              const x = paddingX + (idx * (chartWidth - paddingX * 2)) / divisor;
              const totalItems = dailyTrends.length;
              let showLabel = true;
              
              if (totalItems > 15) {
                showLabel = idx % Math.ceil(totalItems / 8) === 0 || idx === totalItems - 1;
              } else if (totalItems > 8) {
                showLabel = idx % 2 === 0 || idx === totalItems - 1;
              }
              
              if (!showLabel) return null;

              return (
                <text 
                  key={idx} 
                  x={x} 
                  y={chartHeight - 4} 
                  textAnchor="middle" 
                  className="text-[8px] font-bold fill-gray-400 font-mono"
                >
                  {t.label}
                </text>
              );
            })}
          </svg>
        </div>
      </div>

      {/* 2. SOURCES & SALES CONVERSION FUNNEL - 1:2 SPLIT GRID ROW */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        
        {/* ACQUISITION SOURCES DIAGRAM CARD (col-span-1) */}
        <div className="bg-white rounded-3xl p-5 border border-gray-100 shadow-sm space-y-4">
          <div className="border-b pb-3">
            <h3 className="text-xs font-bold text-primary uppercase tracking-wider">🔗 Sumber Rujukan Pengunjung</h3>
            <p className="text-[9px] text-gray-400 font-light mt-0.5">Analisis asal-usul link referral & rujukan website.</p>
          </div>

          <div className="space-y-3.5 pt-2">
            {trafficSources.map((src: any, idx: number) => {
              const total = trafficSources.reduce((sum: number, s: any) => sum + s.value, 0);
              const pct = total > 0 ? Math.round((src.value / total) * 100) : 0;
              
              return (
                <div key={idx} className="space-y-1.5">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-bold text-gray-700 flex items-center gap-1.5">
                      <span>{src.name === 'Direct' ? '🏪 Direct / Langsung' : src.name === 'WhatsApp' ? '💬 WhatsApp Chat' : src.name === 'Instagram' ? '📸 Instagram Bio' : src.name === 'TikTok' ? '🎵 TikTok Link' : src.name === 'Affiliate' ? '🎗️ Program Afiliasi' : '🔗 Link Referral'}</span>
                    </span>
                    <span className="font-mono text-gray-400 font-bold">{src.value} ({pct}%)</span>
                  </div>
                  <div className="w-full bg-gray-100 h-2.5 rounded-full overflow-hidden border p-0.5">
                    <div 
                      className={`h-full rounded-full transition-all duration-700 ${src.name === 'Direct' ? 'bg-primary' : src.name === 'WhatsApp' ? 'bg-green-500' : src.name === 'Instagram' ? 'bg-pink-500' : src.name === 'Affiliate' ? 'bg-gold' : 'bg-blue-400'}`}
                      style={{ width: `${pct}%` }}
                    ></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* SALES CONVERSION FUNNEL CHART (col-span-2) */}
        <div className="lg:col-span-2 bg-white rounded-3xl p-5 border border-gray-100 shadow-sm space-y-4">
          <div className="border-b pb-3">
            <h3 className="text-xs font-bold text-primary uppercase tracking-wider">🎯 Corong Konversi Pembelian (Sales Funnel)</h3>
            <p className="text-[9px] text-gray-400 font-light mt-0.5">Melihat drop-off pembeli dari landing page hingga transaksi berbayar.</p>
          </div>

          <div className="space-y-3 pt-2">
            {conversionFunnel.map((step: any, idx: number) => {
              const barColors = [
                'bg-gradient-to-r from-emerald-600 to-emerald-500',
                'bg-gradient-to-r from-emerald-500 to-teal-500',
                'bg-gradient-to-r from-teal-500 to-cyan-500',
                'bg-gradient-to-r from-amber-500 to-gold',
                'bg-gradient-to-r from-gold to-yellow-600 shadow-[0_0_8px_rgba(212,175,55,0.3)]'
              ];
              
              return (
                <div key={idx} className="flex items-center gap-4">
                  <span className="w-32 text-[10px] font-bold text-gray-600 text-left shrink-0">{step.step}</span>
                  <div className="flex-1 bg-gray-50 rounded-xl h-9 border border-gray-200/50 flex items-center relative overflow-hidden p-1 shadow-inner">
                    <div 
                      className={`h-full rounded-lg transition-all duration-700 ${barColors[idx]}`}
                      style={{ width: `${step.percentage}%` }}
                    ></div>
                    <span className="absolute right-3 font-mono text-xs font-black text-gray-700 drop-shadow-sm">
                      {step.count} ({step.percentage}%)
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>

      {/* 3. DEMOGRAPHICS & DEVICE PROFILES - 2:1 SPLIT GRID ROW */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        
        {/* DEMOGRAPHICS BREAKDOWN CARD (col-span-2) */}
        <div className="lg:col-span-2 bg-white rounded-3xl p-5 border border-gray-100 shadow-sm space-y-4">
          <div className="border-b pb-3">
            <h3 className="text-xs font-bold text-primary uppercase tracking-wider">👥 Segmentasi Gender & Kelompok Usia</h3>
            <p className="text-[9px] text-gray-400 font-light mt-0.5">Analisis pembagian karakteristik demografi audiens loyalitas Anda.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            {/* Gender Card */}
            <div className="bg-gray-50/50 p-4.5 rounded-2xl border border-gray-100 flex flex-col justify-between">
              <div>
                <span className="text-[10px] font-black uppercase text-gray-400 tracking-wider block mb-4">🚻 Segmentasi Gender</span>
                <div className="space-y-4">
                  {analyticsData.genderDistribution?.map((gen: any, idx: number) => {
                    const total = analyticsData.genderDistribution.reduce((sum: number, g: any) => sum + g.value, 0);
                    const pct = total > 0 ? Math.round((gen.value / total) * 100) : 0;
                    const icons: Record<string, string> = { 'Perempuan': '👩', 'Laki-laki': '👨', 'Anonim': '👤' };
                    const barColors: Record<string, string> = { 'Perempuan': 'bg-pink-500', 'Laki-laki': 'bg-blue-500', 'Anonim': 'bg-gray-400' };
                    
                    return (
                      <div key={idx} className="space-y-1.5">
                        <div className="flex justify-between items-center text-xs">
                          <span className="font-bold text-gray-700 flex items-center gap-1.5">
                            <span>{icons[gen.name] || '👤'}</span>
                            <span>{gen.name}</span>
                          </span>
                          <span className="font-mono text-gray-500 font-bold">{pct}%</span>
                        </div>
                        <div className="w-full bg-gray-200/60 h-2 rounded-full overflow-hidden">
                          <div 
                            className={`h-full rounded-full transition-all duration-700 ${barColors[gen.name] || 'bg-primary'}`}
                            style={{ width: `${pct}%` }}
                          ></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
              <span className="text-[9px] text-gray-400 font-light mt-4 italic">Fokus pemasaran: Mayoritas penikmat Rengganis adalah Perempuan.</span>
            </div>

            {/* Age Card */}
            <div className="bg-gray-50/50 p-4.5 rounded-2xl border border-gray-100 flex flex-col justify-between">
              <div>
                <span className="text-[10px] font-black uppercase text-gray-400 tracking-wider block mb-4">🎂 Distribusi Kelompok Usia</span>
                <div className="space-y-3">
                  {analyticsData.ageDistribution?.map((age: any, idx: number) => {
                    const total = analyticsData.ageDistribution.reduce((sum: number, a: any) => sum + a.value, 0);
                    const pct = total > 0 ? Math.round((age.value / total) * 100) : 0;
                    
                    return (
                      <div key={idx} className="flex items-center gap-3">
                        <span className="w-10 text-[10px] font-black text-gray-500 font-mono">{age.name}</span>
                        <div className="flex-1 bg-gray-200/60 h-4 rounded-lg overflow-hidden relative flex items-center px-1.5">
                          <div 
                            className="h-2.5 rounded-md bg-gradient-to-r from-emerald-600 to-emerald-500 transition-all duration-700"
                            style={{ width: `${pct}%` }}
                          ></div>
                          <span className="absolute right-2 font-mono text-[9px] font-bold text-gray-600">{pct}%</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
              <span className="text-[9px] text-gray-400 font-light mt-4 italic">Segmen Milenial (25-34) mendominasi pembelian digital stempel.</span>
            </div>
          </div>
        </div>

        {/* DEVICE PROFILE & SIMULATOR CARD (col-span-1) */}
        <div className="bg-white rounded-3xl p-5 border border-gray-100 shadow-sm flex flex-col justify-between">
          <div className="space-y-4">
            <div className="border-b pb-3">
              <h3 className="text-xs font-bold text-primary uppercase tracking-wider">📱 Profil Perangkat Pengunjung</h3>
              <p className="text-[9px] text-gray-400 font-light mt-0.5">Analisis persentase device category & OS.</p>
            </div>

            {/* Device list */}
            <div className="grid grid-cols-3 gap-2 text-center">
              {deviceDistribution.map((dev: any, idx: number) => {
                const total = deviceDistribution.reduce((sum: number, d: any) => sum + d.value, 0);
                const pct = total > 0 ? Math.round((dev.value / total) * 100) : 0;
                
                return (
                  <div key={idx} className="bg-gray-50 border p-2.5 rounded-2xl border-gray-150/40">
                    <span className="text-lg block">{dev.name.includes('Mobile') ? '📱' : dev.name.includes('Desktop') ? '💻' : '📁'}</span>
                    <span className="text-[9px] text-gray-400 font-bold block mt-1 uppercase tracking-wider truncate">{dev.name.split(' ')[0]}</span>
                    <span className="text-sm font-mono font-black text-primary mt-0.5 block">{pct}%</span>
                  </div>
                );
              })}
            </div>

            {/* OS List */}
            <div className="space-y-2 pt-2">
              <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider block">Sistem Operasi (OS) Terbanyak</span>
              <div className="grid grid-cols-2 gap-2 text-xs font-bold font-mono">
                {osDistribution.slice(0, 4).map((os: any, idx: number) => (
                  <div key={idx} className="flex justify-between items-center bg-gray-50 border p-2 rounded-xl border-gray-100">
                    <span className="text-gray-600 font-sans text-[10px]">{os.name}</span>
                    <span className="text-primary">{os.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* SIMULATOR ACTION PAD */}
          <div className="bg-[#0B251A] rounded-2xl p-4 border border-gold/30 space-y-3 mt-4">
            <div>
              <span className="text-[9px] font-bold text-gold uppercase tracking-wider block font-sans">⚡ Simulasi Event Analitik</span>
              <p className="text-[9px] text-white/70 font-light mt-0.5">Uji coba instan funnel drop-off secara live.</p>
            </div>
            
            <div className="grid grid-cols-3 gap-1.5 text-[10px] font-bold">
              <button 
                onClick={() => triggerMockEvent('add_to_cart')}
                className="py-2 bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-700 hover:to-emerald-600 text-white rounded-lg active:scale-95 transition-all text-center block"
              >
                + Cart 🛒
              </button>
              <button 
                onClick={() => triggerMockEvent('checkout_init')}
                className="py-2 bg-gradient-to-r from-teal-600 to-teal-500 hover:from-teal-700 hover:to-teal-600 text-white rounded-lg active:scale-95 transition-all text-center block"
              >
                + Checkout 📝
              </button>
              <button 
                onClick={() => triggerMockEvent('order_success')}
                className="py-2 bg-gradient-to-r from-gold to-amber-500 hover:from-goldHover hover:to-gold text-emerald-950 rounded-lg active:scale-95 transition-all text-center block"
              >
                + Success 💰
              </button>
            </div>
          </div>
        </div>

      </div>

      {/* 4. DEDICATED FULL-WIDTH REGIONAL & CITY DISTRIBUTION CARD */}
      <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm mb-6">
        <div className="border-b pb-4 mb-5">
          <h3 className="text-xs font-bold text-primary uppercase tracking-wider">📍 Wilayah & Asal Kota Pengunjung (Nasional)</h3>
          <p className="text-[9px] text-gray-400 font-light mt-0.5">Analisis cakupan geografis transaksi dan sebaran pembeli Dawet Rengganis di seluruh kota besar di Indonesia secara real-time.</p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-4">
          {analyticsData.regionalDistribution?.map((city: any, idx: number) => {
            const total = analyticsData.regionalDistribution.reduce((sum: number, c: any) => sum + c.value, 0);
            const pct = total > 0 ? Math.round((city.value / total) * 100) : 0;
            
            return (
              <div 
                key={idx} 
                className="bg-gray-50/70 hover:bg-white hover:shadow-md transition-all duration-300 border p-3.5 rounded-2xl border-gray-150/40 flex flex-col justify-between min-h-[90px] group"
              >
                <div className="flex justify-between items-start gap-1">
                  <span className="text-[11px] font-black text-gray-700 truncate group-hover:text-primary transition-colors">{city.name}</span>
                  <span className="px-1.5 py-0.5 rounded bg-primary/10 text-primary font-mono text-[8px] font-black">{pct}%</span>
                </div>
                <div className="mt-3 space-y-1.5">
                  <div className="w-full bg-gray-200/50 h-1.5 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-emerald-600 to-emerald-500 rounded-full transition-all duration-700"
                      style={{ width: `${pct}%` }}
                    ></div>
                  </div>
                  <div className="flex justify-between items-center text-[9px] text-gray-400 font-bold font-mono">
                    <span>Transaksi</span>
                    <span>{city.value} pax</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

    </AdminLayout>
  );
}
