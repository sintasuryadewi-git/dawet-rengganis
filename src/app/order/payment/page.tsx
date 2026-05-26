'use client';
import { Button } from '@/components/Button';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { db } from '@/lib/db';
import Link from 'next/link';

export default function ManualPaymentPage() {
  const router = useRouter();
  const [amount, setAmount] = useState(25000);
  const [pendingOrder, setPendingOrder] = useState<any>(null);
  
  const [paymentType, setPaymentType] = useState<'qris' | 'transfer'>('qris');
  const [copied, setCopied] = useState(false);
  const [proofFile, setProofFile] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('rengganis_pending_order');
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          setPendingOrder(parsed);
          setAmount(parsed.totalAmount);
        } catch (e) {
          // fallback
        }
      }
    }
  }, []);

  const handleCopyAccount = () => {
    navigator.clipboard.writeText('123456789');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setProofFile(e.target.files[0].name);
    }
  };

  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingOrder) return;
    if (!proofFile) {
      alert('Silakan unggah foto/screenshot bukti pembayaran terlebih dahulu.');
      return;
    }

    setSubmitting(true);

    // Save order to DB with pending status (manual verification)
    const createdOrder = await db.addOrder({
      ...pendingOrder,
      paymentStatus: 'pending', // Awaiting manual verification
      paymentMethod: 'qris', // Stores QRIS/Transfer manual
      notes: `${pendingOrder.notes || ''} [Struk: ${proofFile}]`
    });

    // Clear cart and pending order
    localStorage.removeItem('rengganis_active_cart');
    localStorage.removeItem('rengganis_pending_order');

    setSubmitting(false);
    
    // Redirect directly to success page
    router.push(`/order/sukses/${createdOrder.id}`);
  };

  if (!pendingOrder) {
    return (
      <main className="min-h-screen bg-ivory py-20 px-6 text-center">
        <div className="max-w-md mx-auto bg-white rounded-3xl p-8 shadow-sm border border-gray-100">
          <p className="text-gray-500 mb-6 font-light">Detail pesanan tidak ditemukan.</p>
          <Link href="/">
            <Button variant="primary">Kembali ke Menu</Button>
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-ivory py-10 px-4 pb-20">
      <div className="max-w-xl mx-auto bg-white rounded-3xl shadow-sm p-6 sm:p-8 border border-gray-100">
        
        <div className="text-center mb-6">
          <h1 className="text-2xl font-serif font-bold text-primaryHover mb-1">Selesaikan Pembayaran</h1>
          <p className="text-xs text-gray-500 font-light">Pilih metode pembayaran mandiri Rengganis di bawah ini</p>
        </div>

        {/* Payment Type Selector Toggle */}
        <div className="grid grid-cols-2 gap-4 mb-6">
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

        {/* QRIS BARCODE OPTION */}
        {paymentType === 'qris' && (
          <div className="text-center bg-gray-50 rounded-2xl p-6 border mb-6 animate-in fade-in duration-200">
            <p className="text-xs text-gray-500 font-light mb-4">Silakan scan Barcode QRIS BCA resmi Rengganis di bawah ini.</p>
            
            <div className="w-52 h-52 bg-white mx-auto flex items-center justify-center border border-gray-200 mb-4 rounded-xl p-2.5 shadow-inner">
              {/* Premium Simulated QRIS SVG Layout */}
              <svg viewBox="0 0 100 100" className="w-full h-full text-primary">
                {/* QRIS standard anchors */}
                <path d="M5,5 h30 v30 h-30 z M13,13 h14 v14 h-14 z" fill="currentColor"/>
                <path d="M65,5 h30 v30 h-30 z M73,13 h14 v14 h-14 z" fill="currentColor"/>
                <path d="M5,65 h30 v30 h-30 z M13,73 h14 v14 h-14 z" fill="currentColor"/>
                {/* Random barcode grids simulating real QRIS code */}
                <path d="M45,5 h10 v10 h-10 z M55,15 h5 v5 h-5 z M45,25 h15 v5 h-15 z M45,45 h5 v5 h-5 z M55,45 h10 v5 h-10 z M65,45 h5 v5 h-5 z" fill="currentColor"/>
                <path d="M55,55 h5 v10 h-5 z M65,55 h10 v5 h-10 z M75,65 h20 v10 h-20 z M55,75 h15 v15 h-15 z M75,85 h10 v5 h-10 z" fill="currentColor"/>
                {/* Logo center space */}
                <rect x="38" y="38" width="24" height="24" rx="4" fill="white" stroke="#e0e0e0" strokeWidth="1" />
                <text x="50" y="52" fontSize="7" fontWeight="bold" fontFamily="serif" textAnchor="middle" fill="#144d2d">BCA</text>
              </svg>
            </div>
            
            <span className="text-[10px] text-gray-400 font-semibold block uppercase tracking-wider">Total Tagihan Belanja</span>
            <p className="font-serif font-black text-2xl text-goldHover mt-0.5">Rp {amount.toLocaleString('id-ID')}</p>
          </div>
        )}

        {/* BANK TRANSFER MANUAL OPTION */}
        {paymentType === 'transfer' && (
          <div className="bg-gray-50 rounded-2xl p-6 border mb-6 animate-in fade-in duration-200">
            <p className="text-xs text-gray-500 font-light mb-5 text-center">Lakukan transfer manual secara presisi ke rekening bank di bawah ini.</p>
            
            <div className="bg-white rounded-xl p-4 border border-gray-100 flex justify-between items-center mb-5">
              <div>
                <span className="text-[9px] text-gray-400 uppercase tracking-wider block font-bold">Bank Penerima</span>
                <span className="font-bold text-sm text-primary">BCA (Bank Central Asia)</span>
                
                <span className="text-[9px] text-gray-400 uppercase tracking-wider block font-bold mt-2">Nomor Rekening</span>
                <span className="font-mono font-bold text-lg text-primaryHover">1234-567-89</span>
                
                <span className="text-[9px] text-gray-400 uppercase tracking-wider block font-bold mt-2">Nama Pemilik</span>
                <span className="font-semibold text-xs text-gray-700">Rengganis Dawet Surabaya</span>
              </div>
              <button
                type="button"
                onClick={handleCopyAccount}
                className="bg-gold/10 hover:bg-gold/25 border border-gold/30 text-primaryHover text-xs font-bold py-2 px-4 rounded-xl transition-all"
              >
                {copied ? 'Tersalin! ✓' : 'Salin Rekening'}
              </button>
            </div>

            <div className="text-center">
              <span className="text-[10px] text-gray-400 font-semibold block uppercase tracking-wider">Total Transfer Pas</span>
              <p className="font-serif font-black text-2xl text-goldHover mt-0.5">Rp {amount.toLocaleString('id-ID')}</p>
            </div>
          </div>
        )}

        {/* PROOF UPLOADER FORM */}
        <form onSubmit={handleSubmitPayment} className="space-y-6">
          <div className="border-t border-gray-100 pt-6">
            <label className="block text-xs font-bold text-primary uppercase tracking-wider mb-2">
              📸 Upload Struk Struk / Bukti Pembayaran
            </label>
            <p className="text-[10px] text-gray-500 font-light mb-4">
              Silakan ambil screenshot pembayaran sukses QRIS / struk transfer bank Anda lalu unggah di sini sebagai bukti transaksi sah.
            </p>
            
            <div className="relative border-2 border-dashed border-gray-300 rounded-2xl p-6 text-center hover:bg-gray-50 transition-colors">
              <input
                type="file"
                accept="image/*"
                required
                onChange={handleFileChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              <div className="space-y-1">
                <span className="text-2xl block">📁</span>
                <span className="text-xs font-bold text-primary block">
                  {proofFile ? proofFile : 'Klik untuk Pilih File Bukti Transaksi'}
                </span>
                <span className="text-[10px] text-gray-400 font-light block">Format gambar JPG, PNG, atau GIF</span>
              </div>
            </div>
          </div>

          <Button fullWidth variant="primary" type="submit" disabled={submitting || !proofFile}>
            {submitting ? 'Mengirim Data...' : 'Selesaikan Pemesanan & Kirim Bukti Transaksi ➔'}
          </Button>
        </form>

      </div>
    </main>
  );
}
