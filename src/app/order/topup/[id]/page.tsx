'use client';
import { Button } from '@/components/Button';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { db, WalletTransaction, Member, BrandingSettings } from '@/lib/db';
import { useRouter } from 'next/navigation';

export default function TopupCheckoutPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const [transaction, setTransaction] = useState<WalletTransaction | null>(null);
  const [member, setMember] = useState<Member | null>(null);
  const [proofFile, setProofFile] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isUploaded, setIsUploaded] = useState(false);
  const [paymentType, setPaymentType] = useState<'qris' | 'transfer'>('qris');
  const [selectedBankIdx, setSelectedBankIdx] = useState(0);
  
  const [branding, setBranding] = useState<BrandingSettings>({
    logoText: 'Dawet Rengganis', logoLetter: 'R',
    address: 'Jl Bratang Gede No.30, Surabaya', hours: '08.00 - 21.00',
    qrisImageUrl: '', bankAccounts: []
  });

  useEffect(() => {
    const activeTx = db.getWalletTransactions().find(t => t.id === params.id);
    setBranding(db.getBranding());
    if (activeTx) {
      setTransaction(activeTx);
      const activeMember = db.getCurrentMember();
      if (activeMember) {
        setMember(activeMember);
      }
      if (activeTx.status === 'success' || activeTx.proofUrl) {
        setIsUploaded(true);
      }
    } else {
      router.push('/riwayat-order');
    }
  }, [params.id, router]);

  const handleCopyAccount = (accountNo: string) => {
    navigator.clipboard.writeText(accountNo.replace(/-/g, ''));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setProofFile(e.target.files[0].name);
    }
  };

  const handleUploadProof = () => {
    if (!transaction || !proofFile) return;
    setIsUploading(true);

    setTimeout(() => {
      // Update transaction in database
      const allTx = localStorage.getItem('rengganis_wallet_history');
      if (allTx) {
        const parsed = JSON.parse(allTx) as WalletTransaction[];
        const index = parsed.findIndex(t => t.id === transaction.id);
        if (index !== -1) {
          parsed[index].proofUrl = proofFile;
          localStorage.setItem('rengganis_wallet_history', JSON.stringify(parsed));
          setTransaction(parsed[index]);
        }
      }
      setIsUploading(false);
      setIsUploaded(true);
      console.log(`[Mock Fonnte API] Top-up Proof Received for ID: ${params.id}. WhatsApp sent to Admin.`);
    }, 1200);
  };

  if (!transaction) {
    return (
      <main className="min-h-screen bg-ivory flex items-center justify-center">
        <p className="text-gray-500 font-light">Memuat transaksi...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-ivory py-10 px-6 flex items-center">
      <div className="max-w-xl mx-auto bg-white rounded-3xl shadow-xl p-8 sm:p-10 border border-gray-100 text-center relative overflow-hidden">
        
        {/* Batik design visual accent at top border */}
        <div className="absolute top-0 left-0 right-0 h-4 bg-primary flex overflow-hidden opacity-90">
          <div className="w-full h-full bg-[url('/Users/bmitax/Documents/dawet-rengganis/public/images/batik.jpg')] bg-repeat-x bg-contain"></div>
        </div>

        {!isUploaded ? (
          <div className="animate-in fade-in duration-300 pt-4">
            <div className="w-20 h-20 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6 text-4xl shadow-inner border border-emerald-100">
              🪙
            </div>
            <h1 className="text-2xl sm:text-3xl font-serif font-bold text-primaryHover mb-2">Checkout Top-Up Wallet</h1>
            <p className="text-gray-500 text-xs sm:text-sm mb-6">
              Transaksi ID: <strong className="text-primary">{transaction.id.toUpperCase()}</strong>
            </p>
            
            <p className="text-gray-600 font-light text-xs sm:text-sm leading-relaxed mb-6 bg-amber-50 border border-amber-200/50 p-4 rounded-2xl text-left">
              📌 <strong>Penting:</strong> Saldo Wallet sebesar <strong className="text-primary">Rp {transaction.amount.toLocaleString('id-ID')}</strong> akan ditambahkan setelah Anda mentransfer nominal pas dan <strong>mengunggah bukti struk</strong> di bawah ini agar disetujui oleh Admin Rengganis.
            </p>

            {/* Payment Details Selector */}
            <div className="mb-6 text-left">
              <label className="block text-xs font-bold text-primary uppercase tracking-wider mb-3">Pilih Metode Pembayaran</label>
              <div className="grid grid-cols-2 gap-3 mb-5">
                <button
                  type="button"
                  onClick={() => setPaymentType('qris')}
                  className={`py-3 rounded-xl border text-xs font-bold transition-all ${
                    paymentType === 'qris'
                      ? 'bg-primary text-white border-primary shadow-sm'
                      : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  📸 Barcode QRIS BCA
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentType('transfer')}
                  className={`py-3 rounded-xl border text-xs font-bold transition-all ${
                    paymentType === 'transfer'
                      ? 'bg-primary text-white border-primary shadow-sm'
                      : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  🏦 Transfer Bank BCA
                </button>
              </div>

              {/* QRIS Scan Screen */}
              {paymentType === 'qris' && (
                <div className="text-center bg-gray-50 rounded-2xl p-6 border mb-5">
                  <p className="text-xs text-gray-500 font-light mb-4">Scan Barcode QRIS resmi Rengganis.</p>
                  
                  {branding.qrisImageUrl ? (
                    <div className="w-48 h-48 bg-white mx-auto flex items-center justify-center border border-gray-200 mb-4 rounded-2xl p-3 shadow-inner relative overflow-hidden">
                      <img 
                        src={branding.qrisImageUrl} 
                        alt="QRIS Rengganis" 
                        className="w-full h-full object-contain"
                      />
                    </div>
                  ) : (
                    <div className="w-44 h-44 bg-white mx-auto flex items-center justify-center border border-gray-200 mb-4 rounded-xl p-2.5 shadow-inner">
                      <svg viewBox="0 0 100 100" className="w-full h-full text-primary">
                        <path d="M5,5 h30 v30 h-30 z M13,13 h14 v14 h-14 z" fill="currentColor"/>
                        <path d="M65,5 h30 v30 h-30 z M73,13 h14 v14 h-14 z" fill="currentColor"/>
                        <path d="M5,65 h30 v30 h-30 z M13,73 h14 v14 h-14 z" fill="currentColor"/>
                        <path d="M45,5 h10 v10 h-10 z M55,15 h5 v5 h-5 z M45,25 h15 v5 h-15 z M45,45 h5 v5 h-5 z M55,45 h10 v5 h-10 z M65,45 h5 v5 h-5 z" fill="currentColor"/>
                        <path d="M55,55 h5 v10 h-5 z M65,55 h10 v5 h-10 z M75,65 h20 v10 h-20 z M55,75 h15 v15 h-15 z M75,85 h10 v5 h-10 z" fill="currentColor"/>
                        <rect x="38" y="38" width="24" height="24" rx="4" fill="white" stroke="#e0e0e0" strokeWidth="1" />
                        <text x="50" y="52" fontSize="7" fontWeight="bold" fontFamily="serif" textAnchor="middle" fill="#144d2d">BCA</text>
                      </svg>
                    </div>
                  )}

                  <span className="text-[10px] text-gray-400 font-semibold block uppercase tracking-wider">Nominal Top-Up</span>
                  <p className="font-serif font-black text-xl text-goldHover mt-0.5">Rp {transaction.amount.toLocaleString('id-ID')}</p>
                </div>
              )}

              {/* Transfer Details Card */}
              {paymentType === 'transfer' && (
                <div className="bg-gray-50 rounded-2xl p-6 border mb-5">
                  <p className="text-xs text-gray-500 font-light mb-4 text-center">Transfer tepat ke salah satu rekening resmi Rengganis di bawah ini.</p>
                  
                  {/* Select Bank Account Tab bar if multi-bank */}
                  {branding.bankAccounts && branding.bankAccounts.length > 1 && (
                    <div className="flex flex-wrap gap-1.5 bg-white p-1 rounded-xl mb-4 border border-gray-100 text-[10px] font-bold">
                      {branding.bankAccounts.map((acc, index) => (
                        <button
                          key={acc.id}
                          type="button"
                          onClick={() => setSelectedBankIdx(index)}
                          className={`flex-1 py-1.5 px-2 rounded-lg transition-all ${
                            selectedBankIdx === index ? 'bg-primary text-white shadow-sm' : 'text-gray-500 hover:text-primary'
                          }`}
                        >
                          {acc.bankName.split(' ')[0]}
                        </button>
                      ))}
                    </div>
                  )}

                  {branding.bankAccounts && branding.bankAccounts.length > 0 ? (
                    <div className="bg-white rounded-xl p-4 border border-gray-100 flex justify-between items-center mb-4">
                      <div>
                        <span className="text-[9px] text-gray-400 uppercase tracking-wider block font-bold">Bank Penerima</span>
                        <span className="font-bold text-sm text-primary">{branding.bankAccounts[selectedBankIdx]?.bankName || 'Bank Transfer'}</span>
                        <span className="text-[9px] text-gray-400 uppercase tracking-wider block font-bold mt-2">Nomor Rekening</span>
                        <span className="font-mono font-bold text-base text-primaryHover">{branding.bankAccounts[selectedBankIdx]?.accountNumber || '123456789'}</span>
                        <span className="text-[9px] text-gray-400 uppercase tracking-wider block font-bold mt-2">Nama Pemilik</span>
                        <span className="font-semibold text-xs text-gray-700">{branding.bankAccounts[selectedBankIdx]?.accountHolder || 'Rengganis'}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopyAccount(branding.bankAccounts?.[selectedBankIdx]?.accountNumber || '')}
                        className="bg-gold/10 hover:bg-gold/25 border border-gold/30 text-primaryHover text-xs font-bold py-2 px-3 rounded-xl transition-all"
                      >
                        {copied ? 'Tersalin! ✓' : 'Salin'}
                      </button>
                    </div>
                  ) : (
                    <p className="text-xs text-red-500 text-center bg-white p-4 rounded-xl border border-red-100">
                      ⚠️ Belum ada rekening bank yang dikonfigurasi oleh admin.
                    </p>
                  )}

                  <div className="text-center">
                    <span className="text-[10px] text-gray-400 font-semibold block uppercase tracking-wider">Total Transfer Pas</span>
                    <p className="font-serif font-black text-xl text-goldHover mt-0.5">Rp {transaction.amount.toLocaleString('id-ID')}</p>
                  </div>
                </div>
              )}
            </div>

            {/* Proof Uploader */}
            <div className="border-t border-gray-100 pt-5 text-left mb-6">
              <label className="block text-xs font-bold text-primary uppercase tracking-wider mb-2">
                📸 Upload Bukti Pembayaran Top-Up
              </label>
              <div className="relative border-2 border-dashed border-gray-300 rounded-2xl p-5 text-center hover:bg-gray-50 transition-colors mb-4">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  disabled={isUploading}
                />
                <div className="space-y-1">
                  <span className="text-2xl block">{proofFile ? '✅' : '📁'}</span>
                  <span className={`text-xs font-bold block ${proofFile ? 'text-emerald-700' : 'text-primary'}`}>
                    {proofFile ? proofFile : 'Klik untuk Pilih File Bukti Transaksi'}
                  </span>
                </div>
              </div>

              {proofFile && (
                <button
                  type="button"
                  onClick={handleUploadProof}
                  disabled={isUploading}
                  className="w-full bg-primary hover:bg-primaryHover text-white font-bold text-sm py-3.5 rounded-xl transition-all shadow-md shadow-primary/20 flex items-center justify-center"
                >
                  {isUploading ? 'Mengirim...' : 'Kirim Bukti Pembayaran Top-Up 🚀'}
                </button>
              )}
            </div>
          </div>
        ) : (
          /* State: Proof HAS BEEN uploaded and top-up is pending approval */
          <div className="animate-in fade-in duration-500 pt-4">
            <div className="w-20 h-20 bg-green-50 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6 text-4xl shadow-sm border border-green-100">
              ✓
            </div>
            <h1 className="text-2xl sm:text-3xl font-serif font-bold text-primaryHover mb-2">Top-Up Berhasil Dikirim!</h1>
            <p className="text-gray-500 text-xs sm:text-sm mb-4">
              Transaksi ID: <strong className="text-primary">{transaction.id.toUpperCase()}</strong>
            </p>
            
            <p className="text-gray-600 text-xs sm:text-sm mb-8 font-light leading-relaxed bg-[#EAF4EE] border border-primary/20 p-5 rounded-3xl text-left">
              ✨ <strong>Menunggu Persetujuan Admin Rengganis!</strong> Permintaan pengisian saldo Wallet sebesar <strong>Rp {transaction.amount.toLocaleString('id-ID')}</strong> telah kami terima.
              <br /><br />
              Admin Rengganis sedang memverifikasi uang masuk di rekening. Begitu uang masuk terkonfirmasi, admin akan menyetujui transaksi dan saldo Wallet Anda akan bertambah otomatis. Kami juga akan segera mengirimkan konfirmasi WhatsApp ke nomor Anda. Terima kasih!
            </p>
          </div>
        )}

        <Link href="/riwayat-order">
          <span className="text-primary font-medium hover:text-goldHover cursor-pointer transition-colors hover:underline text-sm block mt-4">
            Kembali ke Riwayat & Saldo Wallet
          </span>
        </Link>
      </div>
    </main>
  );
}
