'use client';
import { Button } from '@/components/Button';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { db } from '@/lib/db';
import Link from 'next/link';

export default function MockPayment() {
  const router = useRouter();
  const [amount, setAmount] = useState(25000);
  const [pendingOrder, setPendingOrder] = useState<any>(null);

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

  const handleSimulateSuccess = async () => {
    if (!pendingOrder) return;
    
    // Save to orders db
    const createdOrder = await db.addOrder({
      ...pendingOrder,
      paymentStatus: 'paid',
      xenditInvoiceId: 'inv-' + Math.random().toString(36).substr(2, 9),
      xenditPaymentUrl: 'https://checkout.xendit.co/web/' + Math.random().toString(36).substr(2, 9)
    });

    // Clear cart and pending order
    localStorage.removeItem('rengganis_active_cart');
    localStorage.removeItem('rengganis_pending_order');
    
    // Redirect to success page
    router.push(`/order/sukses/${createdOrder.id}`);
  };

  return (
    <main className="min-h-screen bg-ivory py-10 px-6">
      <div className="max-w-xl mx-auto bg-white rounded-3xl shadow-sm p-8 border border-gray-100 text-center">
        <h1 className="text-2xl font-serif font-bold text-primaryHover mb-2">Selesaikan Pembayaran</h1>
        <p className="text-gray-600 mb-8">Scan QRIS di bawah ini melalui aplikasi e-Wallet atau m-Banking pilihanmu.</p>
        
        <div className="bg-gray-50 border-2 border-dashed border-gray-300 rounded-2xl p-8 mb-8 inline-block">
          {/* QRIS SVG Mock */}
          <div className="w-48 h-48 bg-white mx-auto flex items-center justify-center border border-gray-200 mb-4 rounded-xl p-2">
            <svg viewBox="0 0 100 100" className="w-full h-full text-primary">
              <path d="M5,5 h40 v40 h-40 z M15,15 h20 v20 h-20 z" fill="currentColor"/>
              <path d="M55,5 h40 v40 h-40 z M65,15 h20 v20 h-20 z" fill="currentColor"/>
              <path d="M5,55 h40 v40 h-40 z M15,65 h20 v20 h-20 z" fill="currentColor"/>
              <path d="M55,55 h15 v15 h-15 z M75,55 h20 v15 h-20 z M55,75 h20 v20 h-20 z M75,75 h20 v20 h-20 z" fill="currentColor"/>
            </svg>
          </div>
          <p className="font-bold text-2xl text-goldHover">Rp {amount.toLocaleString('id-ID')}</p>
        </div>
        
        <div className="text-left bg-primary/10 text-primaryHover p-4 rounded-xl text-sm mb-8 border border-primary/20">
          <strong>Mode Simulasi Premium:</strong> Xendit API & Fonnte WhatsApp sedang terintegrasi. Dengan menekan tombol di bawah, Anda mensimulasikan callback pembayaran sukses dan merekam transaksi secara lokal.
        </div>

        <Button fullWidth variant="primary" onClick={handleSimulateSuccess}>
          Simulasikan Bayar Sukses
        </Button>
      </div>
    </main>
  );
}
