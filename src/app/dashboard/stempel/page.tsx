'use client';
import { AdminLayout } from '@/components/AdminLayout';
import { useState, useEffect } from 'react';
import { Input } from '@/components/Input';

export default function ManageStempel() {
  const [requests, setRequests] = useState<any[]>([]);
  const [searchPhone, setSearchPhone] = useState('');
  const [searchedMemberCard, setSearchedMemberCard] = useState<any | null>(null);
  const [searchedMemberProfile, setSearchedMemberProfile] = useState<any | null>(null);
  const [searchError, setSearchError] = useState('');
  const [searchLoading, setSearchLoading] = useState(false);
  const [config, setConfig] = useState<any>({ stamps_required: 25, reward_description: 'Gratis 1 Cup Dawet Reguler' });
  
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isLoadingQueue, setIsLoadingQueue] = useState(true);

  // Poll pending stamp requests every 3 seconds
  useEffect(() => {
    loadPendingRequests();
    fetchConfig();
    const interval = setInterval(() => {
      loadPendingRequests(false);
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  const fetchConfig = async () => {
    try {
      const res = await fetch('/api/stempel/manage?action=config');
      const data = await res.json();
      if (data.success && data.config) {
        setConfig(data.config);
      }
    } catch (err) {
      console.error('Gagal memuat loyalty config:', err);
    }
  };

  const loadPendingRequests = async (showLoading = true) => {
    if (showLoading) setIsLoadingQueue(true);
    try {
      const res = await fetch('/api/stempel/manage?action=pending');
      const data = await res.json();
      if (data.success) {
        setRequests(data.requests || []);
      }
    } catch (err) {
      console.error('Gagal memuat antrean request stempel:', err);
    } finally {
      if (showLoading) setIsLoadingQueue(false);
    }
  };

  const handleApprove = async (requestId: string, name: string, qty: number) => {
    try {
      const res = await fetch('/api/stempel/manage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'approve',
          requestId
        })
      });
      const data = await res.json();
      if (data.success) {
        showToast(`🟢 Disetujui! Penambahan +${qty} stempel untuk ${name} berhasil diproses.`);
        loadPendingRequests(false);
        // Refresh searched card details if currently opened
        if (searchedMemberProfile) {
          handleSearchMember(null, searchedMemberProfile.phone);
        }
      } else {
        showToast(`🔴 Gagal menyetujui: ${data.error}`);
      }
    } catch (err: any) {
      showToast(`🔴 Terjadi kesalahan: ${err.message}`);
    }
  };

  const handleReject = async (requestId: string, name: string) => {
    try {
      const res = await fetch('/api/stempel/manage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'reject',
          requestId
        })
      });
      const data = await res.json();
      if (data.success) {
        showToast(`🟡 Permohonan stempel untuk ${name} berhasil ditolak.`);
        loadPendingRequests(false);
      } else {
        showToast(`🔴 Gagal menolak: ${data.error}`);
      }
    } catch (err: any) {
      showToast(`🔴 Terjadi kesalahan: ${err.message}`);
    }
  };

  // Find Member details for manual rewards redemption
  const handleSearchMember = async (e: React.FormEvent | null, phoneOverride?: string) => {
    if (e) e.preventDefault();
    const phone = phoneOverride || searchPhone.trim();
    if (!phone) return;

    setSearchLoading(true);
    setSearchError('');
    setSearchedMemberCard(null);
    setSearchedMemberProfile(null);

    try {
      // 1. Fetch all members and find match by phone
      const memberRes = await fetch('/api/affiliate/manage?action=get_all_withdrawals'); // wait, we can just load all members from affiliate routes or custom helpers
      // Actually we have direct access to database members!
      // Let's create a quick API fetch or query.
      // Wait, we can fetch their card and profile from Supabase or local storage via '/api/stempel/manage?action=member_card' if we know the ID.
      // What if we add a member lookup in API or fetch a membership endpoint?
      // Wait! Let's check how the database handles members: we have `members` table.
      // Let's call the affiliate api or do a quick search.
      // Oh! In `/api/affiliate/manage`, we have POST action 'register' or memberId.
      // Let's search members! In `db.ts` we have `db.getMembers()`.
      // Let's make a call or fallback check.
      // Wait! Can we search member in our API stempel manage route?
      // Since stempel manage handles customer lookup, we can look up by phone!
      // Let's check: does `/api/stempel/manage` support lookup? Not yet.
      // Let's see: we can look up members by listing them locally, or let's update `/api/stempel/manage` to support `action=search_member&phone=xxx`!
      // That is extremely clean! Let's update `src/app/api/stempel/manage/route.ts` (GET) to support searching members by phone!
      // Let's do that! That is very cohesive and robust.
      // Wait, let's write `/dashboard/stempel/page.tsx` first, and then we will update the API to support member search.
      
      const searchRes = await fetch(`/api/stempel/manage?action=search_member&phone=${phone}`);
      const searchData = await searchRes.json();
      
      if (!searchData.success || !searchData.member) {
        setSearchError('Member dengan nomor WhatsApp ini tidak ditemukan.');
        setSearchLoading(false);
        return;
      }

      setSearchedMemberProfile(searchData.member);
      setSearchedMemberCard(searchData.card);
      if (searchData.config) {
        setConfig(searchData.config);
      }
    } catch (err: any) {
      setSearchError('Terjadi kesalahan jaringan saat mencari data member.');
    } finally {
      setSearchLoading(false);
    }
  };

  // Redeem free cup reward (deduct stamps)
  const handleRedeemReward = async () => {
    if (!searchedMemberProfile) return;
    const confirmRedeem = confirm(`Apakah Anda yakin ingin menukar ${config.stamps_required} stempel milik ${searchedMemberProfile.name} dengan reward "${config.reward_description}"?`);
    if (!confirmRedeem) return;

    try {
      const res = await fetch('/api/stempel/manage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'redeem',
          memberId: searchedMemberProfile.id
        })
      });

      const data = await res.json();
      if (data.success) {
        showToast(`🎉 Reward Berhasil Diklaim! ${config.stamps_required} Stempel milik ${searchedMemberProfile.name} telah dipotong.`);
        // Reload search details
        handleSearchMember(null, searchedMemberProfile.phone);
      } else {
        showToast(`🔴 Gagal klaim reward: ${data.error}`);
      }
    } catch (err: any) {
      showToast(`🔴 Terjadi kesalahan: ${err.message}`);
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 5000);
  };

  return (
    <AdminLayout title="Program Loyalty Stempel">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 bg-primary text-ivory border-2 border-gold px-6 py-4 rounded-2xl shadow-2xl max-w-md animate-bounce text-sm font-sans whitespace-pre-line">
          {toastMessage}
        </div>
      )}

      {/* Grid of Two Columns: Left Side Approvals, Right Side Manual Redemptions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* LEFT COLUMN (2 COLS): Pending Requests Live Queue */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-3xl p-6 border border-gray-150 shadow-sm space-y-4">
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="text-base font-bold text-[#04342C] uppercase tracking-wider">🏵️ Antrean Permintaan Stempel Masuk (Live)</h3>
              <div className="w-2.5 h-2.5 rounded-full bg-green-500 animate-ping"></div>
            </div>

            {isLoadingQueue && requests.length === 0 ? (
              <div className="text-center py-8 text-gray-400 font-light text-sm">Memuat antrean...</div>
            ) : requests.length === 0 ? (
              <div className="text-center py-10 space-y-2">
                <span className="text-3xl block">✨</span>
                <p className="text-gray-400 font-light text-sm">Belum ada permohonan stempel dari pelanggan saat ini.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 animate-fade-in">
                {requests.map((req) => {
                  const custName = req.members?.name || 'Non-Member';
                  const custPhone = req.members?.phone || '-';
                  return (
                    <div key={req.id} className="bg-gray-50 rounded-2xl p-5 border border-gray-150/20 flex flex-col justify-between space-y-4 relative overflow-hidden">
                      {/* Premium Red Unverified Accent Ribbon */}
                      <div className="absolute top-0 right-0 bg-red-600 text-white font-sans text-[8px] font-bold px-2 py-0.5 uppercase tracking-widest rounded-bl-lg">
                        Unverified
                      </div>

                      <div>
                        <div className="flex justify-between items-start">
                          <div>
                            <span className="text-xs text-gray-400 font-bold uppercase tracking-wider block">Pelanggan</span>
                            <span className="font-bold text-gray-800 text-base block mt-0.5">{custName}</span>
                            <span className="text-sm text-gray-550 font-light block">{custPhone}</span>
                          </div>
                          <span className="text-sm bg-[#EAF4EE] text-primary font-bold px-3 py-1.5 rounded-full shrink-0">
                            🏵️ +{req.stamps_requested} Stamp
                          </span>
                        </div>

                        {/* QR Code / Source tracking details */}
                        <div className="mt-3 p-2 bg-white rounded-xl border border-gray-150 text-[10px] text-gray-500 font-light space-y-1">
                          <p>
                            <strong>Status:</strong> <span className="text-red-650 font-bold">Pending (Unverified)</span>
                          </p>
                          <p>
                            <strong>Sumber:</strong>{' '}
                            {req.qr_code_id ? (
                              <span className="text-emerald-700 font-bold font-mono bg-emerald-50 px-1 py-0.5 rounded border border-emerald-100">
                                Scan QR Gelas ({req.qr_code_id})
                              </span>
                            ) : (
                              <span className="text-gray-600 font-medium">Ajukan Manual di Desk Outlet</span>
                            )}
                          </p>
                        </div>

                        <span className="text-[9px] text-gray-400 font-light block mt-3">
                          Diajukan: {new Date(req.created_at).toLocaleTimeString('id-ID')} WIB
                        </span>
                      </div>

                      {/* Approval Actions */}
                      <div className="grid grid-cols-2 gap-3 pt-3 border-t border-gray-100">
                        <button
                          onClick={() => handleApprove(req.id, custName, req.stamps_requested)}
                          className="py-2.5 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white text-xs font-bold rounded-xl transition-all shadow-sm flex items-center justify-center gap-1"
                        >
                          ✓ Setujui
                        </button>
                        <button
                          onClick={() => handleReject(req.id, custName)}
                          className="py-2.5 bg-red-50 hover:bg-red-100 active:scale-95 text-red-600 border border-red-200 text-xs font-bold rounded-xl transition-all shadow-sm"
                        >
                          Tolak
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN (1 COL): Manual Rewards Redemption Lookup */}
        <div className="space-y-6">
          <div className="bg-white rounded-3xl p-6 border border-gray-150 shadow-sm space-y-4">
            <h3 className="text-base font-bold text-[#04342C] uppercase tracking-wider block border-b pb-2">🎁 Klaim / Penukaran Reward Gratis</h3>
            
            <form onSubmit={(e) => handleSearchMember(e)} className="space-y-3">
              <div className="flex gap-2">
                <input
                  type="tel"
                  placeholder="No WhatsApp Member..."
                  value={searchPhone}
                  onChange={(e) => setSearchPhone(e.target.value)}
                  className="flex-1 px-4 py-2.5 rounded-xl border bg-white focus:outline-none focus:ring-1 focus:ring-primary border-gray-200 text-sm"
                />
                <button
                  type="submit"
                  disabled={searchLoading}
                  className="bg-primary hover:bg-primaryHover text-white px-5 py-2.5 rounded-xl text-sm font-bold transition-all shrink-0"
                >
                  {searchLoading ? 'Cari...' : 'Cari'}
                </button>
              </div>
              {searchError && (
                <p className="text-red-600 text-xs font-semibold leading-normal">⚠️ {searchError}</p>
              )}
            </form>

            {/* Found Member Card Details */}
            {searchedMemberProfile && searchedMemberCard && (
              <div className="bg-gray-50 rounded-2xl p-4 border border-gray-150/20 space-y-4 animate-fade-in">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-primary text-white rounded-full flex items-center justify-center font-bold text-sm shrink-0">
                    {searchedMemberProfile.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-gray-800 text-sm truncate">{searchedMemberProfile.name}</p>
                    <p className="text-xs text-gray-550 font-light truncate">{searchedMemberProfile.phone}</p>
                  </div>
                </div>

                <div className="bg-white p-3.5 rounded-xl border border-gray-200/50 flex justify-between items-center">
                  <div>
                    <span className="text-xs text-gray-400 font-bold uppercase tracking-wider block">Stempel Aktif</span>
                    <span className="text-xl font-mono font-bold text-primary block mt-0.5">
                      {searchedMemberCard.current_stamps || 0} / {config.stamps_required}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-gray-400 font-bold uppercase tracking-wider block text-right">Total Akumulasi</span>
                    <span className="text-xl font-mono font-bold text-gray-500 block mt-0.5 text-right">
                      {searchedMemberCard.total_earned || 0}
                    </span>
                  </div>
                </div>

                {/* Redeem Trigger Button */}
                {searchedMemberCard.current_stamps >= config.stamps_required ? (
                  <button
                    onClick={handleRedeemReward}
                    className="w-full py-3.5 bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-700 hover:to-amber-600 active:scale-[0.97] text-white font-bold text-sm rounded-xl shadow-md transition-all flex items-center justify-center gap-1.5"
                  >
                    🎉 Tukar Reward (Potong {config.stamps_required} Stamp)
                  </button>
                ) : (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-center">
                    <p className="text-amber-800 text-xs font-semibold leading-relaxed">
                      ⚠️ Stempel belum penuh ({searchedMemberCard.current_stamps}/{config.stamps_required}). Butuh {config.stamps_required - searchedMemberCard.current_stamps} stempel lagi untuk menukarkan kupon gratis.
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* NEW SECTION: GENERATE & PRINT BRAND STAMP QR CODE */}
          <div className="bg-white rounded-3xl p-6 border border-gray-150 shadow-sm space-y-4">
            <div className="border-b pb-2 flex justify-between items-center">
              <h3 className="text-base font-bold text-[#04342C] uppercase tracking-wider block">🖨️ Cetak QR Code Loyalitas</h3>
              <span className="text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full font-bold">Siap Cetak</span>
            </div>
            
            <p className="text-gray-500 text-[11px] font-light leading-relaxed">
              Cetak QR Code ini untuk ditempel di cup gelas Rengganis atau ditaruh di meja kasir. Pelanggan yang memindai QR Code ini akan diarahkan otomatis untuk mendapatkan stempel.
            </p>

            {/* QR Code Displays */}
            <div className="flex flex-col items-center justify-center p-4 bg-gray-50 rounded-2xl border border-gray-100 space-y-3">
              <div className="p-3 bg-white rounded-xl shadow-sm border border-gray-200/50 relative">
                {/* Dynamically generate QR code referencing client stempel portal using qrserver api */}
                <img 
                  src="https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=https://dawet-rengganis.vercel.app/stempel?claim=true"
                  alt="QR Code Loyalitas Rengganis"
                  className="w-40 h-40 object-contain mx-auto"
                />
              </div>
              <span className="text-[10px] text-gray-400 font-mono font-bold tracking-wider">URL: /stempel?claim=true</span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  const printWindow = window.open('', '_blank');
                  if (printWindow) {
                    printWindow.document.write(`
                      <html>
                        <head>
                          <title>Cetak QR Code Loyalitas Dawet Rengganis</title>
                          <style>
                            body { font-family: sans-serif; display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh; margin: 0; }
                            .card { border: 4px solid #0B251A; padding: 30px; border-radius: 20px; text-align: center; max-width: 320px; }
                            .logo-text { font-family: serif; font-weight: bold; color: #0B251A; font-size: 24px; margin-bottom: 5px; }
                            .sub-text { font-size: 12px; color: #666; margin-bottom: 20px; text-transform: uppercase; letter-spacing: 1px; }
                            img { width: 220px; height: 220px; }
                            .footer-text { margin-top: 20px; font-size: 11px; font-weight: bold; color: #a27b2c; }
                          </style>
                        </head>
                        <body>
                          <div class="card">
                            <div class="logo-text">Dawet Rengganis</div>
                            <div class="sub-text">Scan QR untuk Klaim Stempel</div>
                            <img src="https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=\${window.location.origin}/stempel?claim=true" />
                            <div class="footer-text">🏵️ RENGGANIS DIGITAL LOYALTY 🏵️</div>
                          </div>
                          <script>
                            window.onload = function() { window.print(); }
                          </script>
                        </body>
                      </html>
                    `);
                    printWindow.document.close();
                  }
                }}
                className="w-full py-2.5 bg-primary hover:bg-primaryHover text-white text-xs font-bold rounded-xl shadow-sm transition-all flex items-center justify-center gap-1.5"
              >
                <span>🖨️</span> Cetak / Print
              </button>
              <a
                href="https://api.qrserver.com/v1/create-qr-code/?size=500x500&data=https://dawet-rengganis.vercel.app/stempel?claim=true"
                target="_blank"
                rel="noreferrer"
                className="w-full py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold rounded-xl border border-gray-200 text-center block"
              >
                📥 Download
              </a>
            </div>
          </div>
        </div>

      </div>
    </AdminLayout>
  );
}
