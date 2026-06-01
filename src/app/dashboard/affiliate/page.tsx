'use client';
import { AdminLayout } from '@/components/AdminLayout';
import { useEffect, useState } from 'react';
import { db } from '@/lib/db';

export default function ManageAffiliates() {
  const [withdrawals, setWithdrawals] = useState<any[]>([]);
  const [affiliates, setAffiliates] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'withdrawals' | 'affiliates'>('withdrawals');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      // Fetch all withdrawals
      const wdrRes = await fetch('/api/affiliate/manage?action=get_all_withdrawals');
      const wdrData = await wdrRes.json();
      if (wdrData.success) {
        setWithdrawals(wdrData.withdrawals || []);
      }

      // Fetch all affiliates listing
      const affRes = await fetch('/api/affiliate/manage?action=get_all_affiliates');
      const affData = await affRes.json();
      if (affData.success) {
        setAffiliates(affData.affiliates || []);
      }
    } catch (err) {
      console.error('Gagal memuat data administrasi afiliasi:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateWdrStatus = async (withdrawalId: string, status: 'approved' | 'rejected', name: string, amount: number) => {
    const confirmation = confirm(`Apakah Anda yakin ingin ${status === 'approved' ? 'MENYETUJUI' : 'MENOLAK'} pencairan dana Rp ${amount.toLocaleString('id-ID')} untuk ${name}?`);
    if (!confirmation) return;

    try {
      const res = await fetch('/api/affiliate/manage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_withdrawal_status',
          withdrawalId,
          status
        })
      });

      const data = await res.json();
      if (data.success) {
        showToast(`🟢 Pengajuan pencairan dana sebesar Rp ${amount.toLocaleString('id-ID')} untuk ${name} berhasil di-${status === 'approved' ? 'setujui' : 'tolak'}!`);
        loadData();
      } else {
        showToast(`🔴 Gagal memperbarui status: ${data.error}`);
      }
    } catch (err: any) {
      showToast(`🔴 Terjadi kesalahan sistem: ${err.message}`);
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 5000);
  };

  const pendingWithdrawals = withdrawals.filter(w => w.status === 'pending');
  const processedWithdrawals = withdrawals.filter(w => w.status !== 'pending');

  return (
    <AdminLayout title="Manajemen Kemitraan Afiliasi">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 bg-primary text-ivory border-2 border-gold px-6 py-4 rounded-2xl shadow-2xl max-w-md animate-bounce text-sm font-sans whitespace-pre-line">
          {toastMessage}
        </div>
      )}

      {/* Tabs Selector */}
      <div className="bg-white rounded-3xl p-2 border border-gray-100 shadow-sm mb-8 flex max-w-md">
        <button
          onClick={() => setActiveTab('withdrawals')}
          className={`flex-1 py-3 rounded-2xl text-xs font-bold transition-all ${
            activeTab === 'withdrawals'
              ? 'bg-primary text-white shadow-md'
              : 'text-gray-500 hover:text-primary hover:bg-gray-50'
          }`}
        >
          💸 Pengajuan Withdraw ({pendingWithdrawals.length})
        </button>
        <button
          onClick={() => setActiveTab('affiliates')}
          className={`flex-1 py-3 rounded-2xl text-xs font-bold transition-all ${
            activeTab === 'affiliates'
              ? 'bg-primary text-white shadow-md'
              : 'text-gray-500 hover:text-primary hover:bg-gray-50'
          }`}
        >
          👥 Daftar Pasukan Agen ({affiliates.length})
        </button>
      </div>

      {isLoading ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-gray-100 shadow-sm">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-400 font-light text-sm">Memuat data kemitraan afiliasi...</p>
        </div>
      ) : activeTab === 'withdrawals' ? (
        <div className="space-y-6">
          
          {/* 1. PENDING REQUESTS SECTION */}
          <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-primary uppercase tracking-wider block border-b pb-2">🚨 Pengajuan Pending Menunggu Verifikasi ({pendingWithdrawals.length})</h3>
            
            {pendingWithdrawals.length === 0 ? (
              <p className="text-gray-400 font-light text-center py-6 text-xs">Semua pengajuan withdraw telah selesai diproses! Bersih ✨</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {pendingWithdrawals.map((w) => {
                  const affName = w.affiliates?.name || 'Unknown';
                  const affPhone = w.affiliates?.phone || '-';
                  const cleanedPhone = affPhone.replace(/[^0-9]/g, '').replace(/^0/, '62');
                  const waClarifyText = encodeURIComponent(
                    `Halo *${affName}*,\n\nKami dari tim admin *Dawet Rengganis* ingin mengonfirmasi detail tujuan penarikan komisi Anda sebesar *Rp ${Number(w.amount).toLocaleString('id-ID')}* via *${String(w.payment_method).toUpperCase()}* (${w.account_details}).\n\nApakah data tujuan transfer ini sudah sesuai? Terima kasih! 🌿`
                  );
                  return (
                    <div key={w.id} className="bg-gray-50 rounded-2xl p-5 border border-gray-150/20 flex flex-col justify-between space-y-4">
                      <div>
                        <div className="flex justify-between items-start">
                          <div>
                            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Mitra Afiliasi</span>
                            <span className="font-bold text-gray-800 text-sm block mt-0.5">{affName}</span>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <span className="text-xs text-gray-500 font-light">{affPhone}</span>
                              {affPhone !== '-' && (
                                <a
                                  href={`https://wa.me/${cleanedPhone}?text=${waClarifyText}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-[10px] font-bold text-[#25D366] hover:text-[#128C7E] transition-all bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100"
                                >
                                  💬 Tanya WA
                                </a>
                              )}
                            </div>
                          </div>
                          <span className="text-lg font-mono font-bold text-primary">Rp {Number(w.amount).toLocaleString('id-ID')}</span>
                        </div>
                        
                        <div className="mt-4 pt-3 border-t border-gray-200">
                          <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider block">Metode & Tujuan Transfer</span>
                          <span className="text-xs font-bold text-gray-700 block mt-0.5 uppercase">{w.payment_method}</span>
                          <p className="text-xs text-gray-650 bg-white p-2.5 rounded-xl border border-gray-200 mt-1 font-light break-all leading-normal select-all">
                            {w.account_details}
                          </p>
                        </div>
                        <div className="mt-2 text-[10px] text-gray-400 font-mono select-all bg-white border border-gray-200 px-2 py-1 rounded">
                          ID Pencairan: {w.id}
                        </div>
                        <span className="text-[9px] text-gray-400 font-light block mt-2">Diajukan: {new Date(w.created_at).toLocaleString('id-ID')}</span>
                      </div>

                      {/* Approval Buttons */}
                      <div className="grid grid-cols-2 gap-3 pt-3 border-t border-gray-100">
                        <button
                          onClick={() => handleUpdateWdrStatus(w.id, 'approved', affName, Number(w.amount))}
                          className="py-2.5 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white text-xs font-bold rounded-xl transition-all shadow-sm flex items-center justify-center gap-1.5"
                        >
                          ✅ Setujui & Cairkan
                        </button>
                        <button
                          onClick={() => handleUpdateWdrStatus(w.id, 'rejected', affName, Number(w.amount))}
                          className="py-2.5 bg-red-50 hover:bg-red-100 active:scale-95 text-red-600 border border-red-200 text-xs font-bold rounded-xl transition-all shadow-sm"
                        >
                          ❌ Tolak
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* 2. PROCESSED LEDGER HISTORY */}
          <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-primary uppercase tracking-wider block border-b pb-2">📋 Riwayat Pengajuan Selesai Diproses</h3>
            
            {processedWithdrawals.length === 0 ? (
              <p className="text-gray-400 font-light text-center py-6 text-xs">Belum ada riwayat transaksi selesai.</p>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-gray-100">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="bg-[#04342C] text-white text-sm font-bold uppercase">
                      <th className="p-4 rounded-l-xl">Tanggal Diajukan</th>
                      <th className="p-4">ID Pencairan</th>
                      <th className="p-4">Nama Mitra</th>
                      <th className="p-4">Metode</th>
                      <th className="p-4">Detail Tujuan</th>
                      <th className="p-4 text-right">Jumlah</th>
                      <th className="p-4 text-center">Status</th>
                      <th className="p-4 text-center rounded-r-xl">Konfirmasi WA</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-gray-700 text-sm">
                    {processedWithdrawals.map((w, idx) => {
                      const affName = w.affiliates?.name || 'Unknown';
                      const affPhone = w.affiliates?.phone || '';
                      const cleanedPhone = affPhone.replace(/[^0-9]/g, '').replace(/^0/, '62');
                      
                      const waNotifyText = w.status === 'approved'
                        ? encodeURIComponent(
                            `Halo *${affName}*,\n\nKabar gembira! Pengajuan penarikan komisi Anda sebesar *Rp ${Number(w.amount).toLocaleString('id-ID')}* telah berhasil dicairkan dan ditransfer via *${String(w.payment_method).toUpperCase()}* (${w.account_details}).\n\nSilakan periksa saldo e-wallet / rekening Anda. Terima kasih atas kerja kerasnya mempromosikan Dawet Rengganis! Semangat terus! 🌿✨`
                          )
                        : encodeURIComponent(
                            `Halo *${affName}*,\n\nKami mengonfirmasi bahwa pengajuan penarikan komisi Anda sebesar *Rp ${Number(w.amount).toLocaleString('id-ID')}* ditolak karena informasi tujuan transfer yang kurang valid atau saldo tidak mencukupi.\n\nHarap hubungi kami kembali untuk memperbarui informasi rekening Anda. Terima kasih!`
                          );

                      return (
                        <tr key={idx} className="hover:bg-gray-50/50 transition-colors text-sm">
                          <td className="p-4 text-sm font-light text-gray-550">{new Date(w.created_at).toLocaleString('id-ID')}</td>
                          <td className="p-4 text-xs font-mono select-all text-gray-500 max-w-[120px] truncate" title={w.id}>{w.id}</td>
                          <td className="p-4 font-bold text-gray-800 text-sm">{affName}</td>
                          <td className="p-4 font-bold text-sm uppercase text-gray-500">{w.payment_method}</td>
                          <td className="p-4 text-sm text-gray-600 max-w-xs truncate">{w.account_details}</td>
                          <td className="p-4 text-right font-mono font-bold text-primary text-base">Rp {Number(w.amount).toLocaleString('id-ID')}</td>
                          <td className="p-4 text-center">
                            <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                              w.status === 'approved' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                            }`}>
                              {w.status === 'approved' ? 'Disetujui' : 'Ditolak'}
                            </span>
                          </td>
                          <td className="p-4 text-center">
                            {affPhone ? (
                              <a
                                href={`https://wa.me/${cleanedPhone}?text=${waNotifyText}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#25D366] hover:bg-[#128C7E] text-xs font-bold rounded-xl transition-all shadow-sm active:scale-95"
                              >
                                💬 Kirim WA
                              </a>
                            ) : (
                              <span className="text-gray-400 italic text-xs">No WA kosong</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

        </div>
      ) : (
        /* TAB 2: LIST OF AFFILIATES */
        <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-primary uppercase tracking-wider block border-b pb-2">👥 Pasukan Keagenan Afiliasi Dawet Rengganis</h3>
          
          {affiliates.length === 0 ? (
            <p className="text-gray-400 font-light text-center py-6 text-xs">Belum ada mitra agen terdaftar.</p>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-gray-100">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="bg-[#04342C] text-white text-sm font-bold uppercase">
                    <th className="p-4 rounded-l-xl">Tanggal Daftar</th>
                    <th className="p-4">ID Agen</th>
                    <th className="p-4">Nama Lengkap</th>
                    <th className="p-4">Kontak Agen</th>
                    <th className="p-4">Sosial Media & Platform</th>
                    <th className="p-4 text-center">Kode Referral</th>
                    <th className="p-4 text-center">Kode Kupon</th>
                    <th className="p-4 text-right">Saldo Dompet</th>
                    <th className="p-4 text-center rounded-r-xl">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-gray-700 text-sm">
                  {affiliates.map((aff, idx) => (
                    <tr key={idx} className="hover:bg-gray-50/50 transition-colors text-sm">
                      <td className="p-4 text-sm font-light text-gray-550">{new Date(aff.created_at).toLocaleDateString('id-ID')}</td>
                      <td className="p-4 text-xs font-mono select-all text-gray-500 max-w-[120px] truncate" title={aff.id}>{aff.id}</td>
                      <td className="p-4 font-bold text-gray-800 text-sm">{aff.name}</td>
                      <td className="p-4 text-sm">
                        <div className="font-semibold text-gray-700">{aff.phone}</div>
                        <div className="text-gray-400 font-light">{aff.email}</div>
                      </td>
                      <td className="p-4 text-sm">
                        {aff.platform ? (
                          <div className="space-y-1">
                            <div className="flex gap-1.5 flex-wrap">
                              {aff.platform.split(', ').map((p: string) => (
                                <span key={p} className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-100 uppercase">
                                  {p === 'tiktok' ? '🎵 TikTok' : p === 'instagram' ? '📸 IG' : p === 'shopee' ? '🛍️ Shopee' : '📺 YT Shorts'}
                                </span>
                              ))}
                            </div>
                            <div className="text-xs text-gray-500 font-mono select-all bg-gray-50 p-1.5 rounded-lg border leading-normal break-all">
                              {aff.username || '-'}
                            </div>
                          </div>
                        ) : (
                          <span className="text-gray-400 font-light italic">Belum diset</span>
                        )}
                      </td>
                      <td className="p-4 text-center font-mono font-bold text-primary text-sm">{aff.code}</td>
                      <td className="p-4 text-center font-mono font-bold text-goldHover text-sm">{aff.coupon_code}</td>
                      <td className="p-4 text-right font-mono font-bold text-primary text-base">Rp {Number(aff.wallet_balance).toLocaleString('id-ID')}</td>
                      <td className="p-4 text-center">
                        <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 capitalize">
                          {aff.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </AdminLayout>
  );
}
