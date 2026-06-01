'use client';
import { AdminLayout } from '@/components/AdminLayout';
import { useEffect, useState } from 'react';
import { db, Member, WalletTransaction } from '@/lib/db';

export default function ManageMembers() {
  const [members, setMembers] = useState<Member[]>([]);
  const [search, setSearch] = useState('');
  const [walletModal, setWalletModal] = useState<{ type: 'topup' | 'deduct'; member: Member } | null>(null);
  const [walletAmount, setWalletAmount] = useState('');
  const [walletNote, setWalletNote] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  
  // Tab control: 'members' or 'topups'
  const [activeTab, setActiveTab] = useState<'members' | 'topups'>('members');
  const [pendingTopups, setPendingTopups] = useState<WalletTransaction[]>([]);

  const loadMembers = async () => {
    setMembers(await db.getMembers());
    // Filter pending top-up requests
    const allTx = db.getWalletTransactions();
    setPendingTopups(allTx.filter(tx => tx.type === 'topup' && tx.status === 'pending'));
  };

  useEffect(() => {
    loadMembers();
  }, []);

  const filteredMembers = members.filter(m => 
    m.name.toLowerCase().includes(search.toLowerCase()) || 
    m.phone.includes(search) || 
    m.email.toLowerCase().includes(search.toLowerCase())
  );

  const presetAmounts = [20000, 50000, 100000, 200000];

  const handleWalletAction = async () => {
    if (!walletModal) return;
    const amount = parseInt(walletAmount);
    if (isNaN(amount) || amount <= 0) {
      alert('Masukkan nominal yang valid.');
      return;
    }

    const finalAmount = walletModal.type === 'topup' ? amount : -amount;
    const txType = walletModal.type === 'topup' ? 'topup' as const : 'deduct' as const;
    const note = walletNote.trim() || (walletModal.type === 'topup' ? 'Top-up oleh admin' : 'Koreksi saldo oleh admin');

    await db.updateMemberBalance(walletModal.member.id, finalAmount, note, txType);

    setToast(`${walletModal.type === 'topup' ? '✅ Top-up' : '✅ Koreksi'} Rp ${amount.toLocaleString('id-ID')} untuk ${walletModal.member.name} berhasil!`);
    setWalletModal(null);
    setWalletAmount('');
    setWalletNote('');
    await loadMembers();
    setTimeout(() => setToast(null), 4000);
  };

  const handleApproveTopup = async (txId: string, memberName: string, amount: number) => {
    const success = await db.approveTopup(txId);
    if (success) {
      setToast(`✅ Top-up Rp ${amount.toLocaleString('id-ID')} untuk ${memberName} BERHASIL DISETUJUI!`);
      await loadMembers();
      setTimeout(() => setToast(null), 5000);
    }
  };

  const handleRejectTopup = async (txId: string, memberName: string) => {
    const success = await db.rejectTopup(txId);
    if (success) {
      setToast(`❌ Top-up untuk ${memberName} DITOLAK!`);
      await loadMembers();
      setTimeout(() => setToast(null), 4000);
    }
  };

  const handleDeleteMember = async (member: Member) => {
    const confirmed = window.confirm(
      `⚠️ PERINGATAN CRITICAL!\n\nApakah Anda yakin ingin menghapus member "${member.name}"?\n\nSemua data riwayat transaksi, pesanan, dan saldo Rengganis Wallet (Rp ${(member.balance || 0).toLocaleString('id-ID')}) akan hilang selamanya. Member harus melakukan registrasi/profiling ulang jika ingin masuk kembali.`
    );
    if (!confirmed) return;

    await db.deleteMember(member.id);
    setToast(`🗑️ Member ${member.name} berhasil dihapus secara permanen.`);
    await loadMembers();
    setTimeout(() => setToast(null), 4000);
  };

  return (
    <AdminLayout title="Database Anggota (Membership)">
      {/* Toast */}
      {toast && (
        <div className="fixed top-6 right-6 z-50 bg-primary text-white px-6 py-3 rounded-2xl shadow-xl text-sm font-semibold animate-bounce">
          {toast}
        </div>
      )}

      {/* Admin Tab Switcher */}
      <div className="flex bg-gray-100 rounded-2xl p-1 mb-8 max-w-md">
        <button
          onClick={() => setActiveTab('members')}
          className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'members' ? 'bg-white text-primary shadow-sm' : 'text-gray-500'
          }`}
        >
          👥 Database Member ({members.length})
        </button>
        <button
          onClick={() => setActiveTab('topups')}
          className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all relative ${
            activeTab === 'topups' ? 'bg-white text-primary shadow-sm' : 'text-gray-500'
          }`}
        >
          💰 Persetujuan Top-Up
          {pendingTopups.length > 0 && (
            <span className="absolute -top-1 -right-1 bg-red-500 text-white w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-black animate-pulse">
              {pendingTopups.length}
            </span>
          )}
        </button>
      </div>

      {activeTab === 'members' ? (
        <>
          {/* Search and stats bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white rounded-3xl p-6 border border-gray-100 shadow-sm mb-8">
            <div className="flex-1 max-w-md">
              <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 block">Cari Member:</label>
              <input 
                type="text"
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary text-sm bg-gray-50"
                placeholder="Masukkan nama, nomor WhatsApp, atau email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="bg-primary/5 border border-primary/10 px-6 py-4 rounded-2xl text-center self-start sm:self-center">
              <p className="text-xs text-gray-400 font-medium uppercase tracking-wider">Total Terdaftar</p>
              <h3 className="text-3xl font-bold text-primary mt-1">{members.length} Member</h3>
            </div>
          </div>

          {/* Members Table */}
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
            {filteredMembers.length === 0 ? (
              <p className="text-center py-12 text-gray-400 text-sm font-light">Tidak ada data anggota ditemukan.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#04342C] text-white text-sm font-bold uppercase tracking-wider">
                      <th className="py-4 px-5 font-semibold rounded-l-xl">Nama Lengkap</th>
                      <th className="py-4 px-5 font-semibold">No. WhatsApp</th>
                      <th className="py-4 px-5 font-semibold">Email</th>
                      <th className="py-4 px-5 font-semibold">Saldo Wallet</th>
                      <th className="py-4 px-5 font-semibold">Bergabung</th>
                      <th className="py-4 px-5 text-center font-semibold rounded-r-xl">Aksi Wallet</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-sm">
                    {filteredMembers.map((member) => (
                      <tr key={member.id} className="hover:bg-gray-50/50 transition-colors text-sm">
                        <td className="py-4 px-5 font-semibold text-primary text-base">{member.name}</td>
                        <td className="py-4 px-5 text-gray-700 font-mono text-sm">{member.phone}</td>
                        <td className="py-4 px-5 text-gray-650 text-sm">{member.email}</td>
                        <td className="py-4 px-5">
                          <span className="font-bold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg text-sm border border-emerald-100">
                            Rp {(member.balance || 0).toLocaleString('id-ID')}
                          </span>
                        </td>
                        <td className="py-4 px-5 text-gray-550 text-sm">
                          {new Date(member.createdAt).toLocaleDateString('id-ID', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric'
                          })}
                        </td>
                        <td className="py-4 px-5">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => { setWalletModal({ type: 'topup', member }); setWalletAmount(''); setWalletNote(''); }}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3 py-2 rounded-lg transition-all shadow-sm hover:shadow-md"
                            >
                              💰 Top-Up
                            </button>
                            <button
                              onClick={() => { setWalletModal({ type: 'deduct', member }); setWalletAmount(''); setWalletNote(''); }}
                              className="bg-red-500 hover:bg-red-600 text-white text-xs font-bold px-3 py-2 rounded-lg transition-all shadow-sm hover:shadow-md"
                            >
                              ➖ Koreksi
                            </button>
                            <button
                              onClick={() => handleDeleteMember(member)}
                              className="bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-xs font-bold px-3 py-2 rounded-lg transition-all shadow-sm hover:shadow-md"
                            >
                              🗑️ Hapus
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      ) : (
        /* PENDING TOPUPS TAB */
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden animate-in fade-in duration-300">
          <div className="p-6 border-b border-gray-100">
            <h3 className="text-base font-bold text-primaryHover">Daftar Pengajuan Top-Up Saldo</h3>
            <p className="text-xs text-gray-500 font-light mt-0.5">Konfirmasi pengisian saldo setelah memverifikasi uang masuk di mutasi rekening bank Anda.</p>
          </div>

          {pendingTopups.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-gray-400 text-sm font-light">Tidak ada pengajuan top-up tertunda saat ini. 🍃</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {pendingTopups.map((tx) => (
                <div key={tx.id} className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-6 hover:bg-gray-50/50 transition-colors">
                  <div className="space-y-1">
                    <span className="text-[10px] bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-full font-bold">
                      Pending Approval
                    </span>
                    <h4 className="font-bold text-sm text-primary mt-2">{tx.memberName}</h4>
                    <p className="text-xs text-gray-500 font-light">Mutasi ID: {tx.id.toUpperCase()}</p>
                    <p className="text-xs text-gray-500 font-light">Catatan: {tx.note}</p>
                    <p className="text-[10px] text-gray-400">Diajukan: {new Date(tx.timestamp).toLocaleString('id-ID')}</p>
                    {tx.proofUrl && (
                      <p className="text-xs text-emerald-700 font-semibold mt-2 flex items-center gap-1">
                        📁 Bukti Struk: <span className="underline italic cursor-pointer font-mono">{tx.proofUrl}</span>
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col items-end gap-3 justify-end shrink-0">
                    <div className="text-right">
                      <span className="text-[10px] text-gray-400 font-bold block uppercase tracking-wider">Nominal Top-Up</span>
                      <p className="font-serif font-black text-xl text-goldHover">Rp {tx.amount.toLocaleString('id-ID')}</p>
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => handleRejectTopup(tx.id, tx.memberName)}
                        className="bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 font-bold text-xs py-2 px-4 rounded-xl transition-all"
                      >
                        Tolak
                      </button>
                      <button
                        onClick={() => handleApproveTopup(tx.id, tx.memberName, tx.amount)}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-2 px-4 rounded-xl transition-all shadow-md shadow-emerald-600/10"
                      >
                        Setujui & Approve Saldo ✓
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Wallet Modal */}
      {walletModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
            {/* Modal Header */}
            <div className={`px-6 py-4 ${walletModal.type === 'topup' ? 'bg-emerald-600' : 'bg-red-500'} text-white`}>
              <h3 className="text-base font-bold">
                {walletModal.type === 'topup' ? '💰 Top-Up Saldo Wallet' : '➖ Koreksi Saldo Wallet'}
              </h3>
              <p className="text-white/80 text-xs mt-0.5">
                Member: <span className="font-bold text-white">{walletModal.member.name}</span> — Saldo saat ini: <span className="font-bold text-white">Rp {(walletModal.member.balance || 0).toLocaleString('id-ID')}</span>
              </p>
            </div>

            <div className="p-6 space-y-5">
              {/* Preset Amounts */}
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-2">Pilih Nominal Cepat:</label>
                <div className="grid grid-cols-2 gap-2">
                  {presetAmounts.map(amt => (
                    <button
                      key={amt}
                      onClick={() => setWalletAmount(String(amt))}
                      className={`py-2.5 rounded-xl text-xs font-bold border-2 transition-all ${
                        walletAmount === String(amt)
                          ? walletModal.type === 'topup'
                            ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                            : 'border-red-400 bg-red-50 text-red-600'
                          : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300'
                      }`}
                    >
                      Rp {amt.toLocaleString('id-ID')}
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom Amount */}
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-2">Atau Masukkan Nominal:</label>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-gray-400">Rp</span>
                  <input
                    type="number"
                    min="1000"
                    step="1000"
                    value={walletAmount}
                    onChange={(e) => setWalletAmount(e.target.value)}
                    placeholder="Masukkan jumlah..."
                    className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary text-sm bg-gray-50"
                  />
                </div>
              </div>

              {/* Note */}
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-2">Catatan (Opsional):</label>
                <input
                  type="text"
                  value={walletNote}
                  onChange={(e) => setWalletNote(e.target.value)}
                  placeholder="Mis: Top-up hadiah ulang tahun..."
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary text-sm bg-gray-50"
                />
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setWalletModal(null)}
                  className="flex-1 py-3 rounded-xl border border-gray-200 text-gray-500 text-sm font-bold hover:bg-gray-50 transition-all"
                >
                  Batal
                </button>
                <button
                  onClick={handleWalletAction}
                  className={`flex-1 py-3 rounded-xl text-white text-sm font-bold transition-all shadow-md hover:shadow-lg ${
                    walletModal.type === 'topup'
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : 'bg-red-500 hover:bg-red-600'
                  }`}
                >
                  {walletModal.type === 'topup' ? '✅ Konfirmasi Top-Up' : '✅ Konfirmasi Koreksi'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
