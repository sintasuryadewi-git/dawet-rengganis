'use client';
import { Button } from '@/components/Button';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { db, Order, Member, BrandingSettings } from '@/lib/db';
import { generateInvoicePDF } from '@/lib/generateInvoicePDF';

export default function OrderSuccess({ params }: { params: { id: string } }) {
  const [order, setOrder] = useState<Order | null>(null);
  const [member, setMember] = useState<Member | null>(null);
  const [branding, setBranding] = useState<BrandingSettings>({
    logoText: 'Dawet Rengganis', logoLetter: 'R',
    address: 'Jl Bratang Gede No.30, Surabaya', hours: '08.00 - 21.00'
  });

  useEffect(() => {
    const loadData = async () => {
      const activeOrder = await db.getOrderById(params.id);
      if (activeOrder) {
        setOrder(activeOrder);
      }
    };
    loadData();
    setMember(db.getCurrentMember());
    setBranding(db.getBranding());
    console.log('[Mock Fonnte API] WhatsApp Notification Sent: Order Confirmed for Order ID ' + params.id);
  }, [params.id]);

  const handleDownloadPDF = async () => {
    if (!order) return;
    await generateInvoicePDF(order, branding);
  };

  return (
    <main className="min-h-screen bg-ivory py-10 px-6 flex items-center">
      <div className="max-w-xl mx-auto bg-white rounded-3xl shadow-sm p-10 border border-gray-100 text-center">
        <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6 text-4xl shadow-sm">
          ✓
        </div>
        <h1 className="text-3xl font-serif font-bold text-primaryHover mb-2 animate-pulse">Pesanan Berhasil!</h1>
        <p className="text-gray-500 mb-2">Order ID: <strong className="text-primary">{order?.orderNumber || params.id}</strong></p>
        <p className="text-gray-600 mb-8 font-light leading-relaxed">
          Pesanan Berhasil Diterima! Admin Rengganis sedang menyiapkan rincian belanja Anda dan akan segera menghubungi Anda di WhatsApp nomor <strong className="text-primary">{order?.customerPhone || '0812-xxxx'}</strong> untuk konfirmasi pembayaran Anda sudah kami terima.
        </p>

        {/* Cetak Nota Resmi Button Card */}
        <div className="mb-8 p-4 bg-gray-50 border border-gray-100 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-left">
            <h4 className="font-bold text-xs text-gray-500 uppercase tracking-wider">Cetak Nota Resmi Belanja</h4>
            <p className="text-[11px] text-gray-400 font-light mt-0.5">Dapatkan salinan bukti pembayaran resmi café untuk arsip Anda.</p>
          </div>
          <div className="flex gap-2 shrink-0">
            <button
              onClick={handleDownloadPDF}
              className="bg-primary hover:bg-primaryHover text-white font-bold text-xs py-2.5 px-4 rounded-xl transition-all shadow-md shadow-primary/20"
            >
              📥 Unduh PDF
            </button>
            <a
              href={`/order/invoice/${params.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs py-2.5 px-4 rounded-xl transition-all"
            >
              🖨️ Lihat Nota
            </a>
          </div>
        </div>

        {!member ? (
          <div className="bg-ivory border border-gold/30 rounded-2xl p-6 mb-8 text-left transition-all hover:shadow-md">
            <span className="bg-gold/20 text-gold border border-gold/30 px-2 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wider mb-2 inline-block">
              Keuntungan Member
            </span>
            <h3 className="font-serif font-bold text-lg text-primaryHover mb-1">Daftar Membership Rengganis</h3>
            <p className="text-xs text-gray-600 mb-4 font-light">
              Daftarkan nomor WhatsApp-mu sekarang agar pesanan ini tercatat dalam riwayat membership dan nikmati kemudahan checkout di order berikutnya!
            </p>
            <Link href={`/membership/daftar?phone=${order?.customerPhone || ''}&name=${order?.customerName || ''}`}>
              <Button fullWidth variant="outline">Daftar Membership Sekarang</Button>
            </Link>
          </div>
        ) : (
          <div className="bg-primary/10 border border-primary/20 rounded-2xl p-6 mb-8 text-left">
            <p className="text-sm text-primaryHover">
              ✨ Pesanan ini otomatis tercatat di akun membership kamu (<strong>{member.name}</strong>). Kamu bisa memantau status pesanan langsung di riwayat order.
            </p>
            <div className="mt-4">
              <Link href="/riwayat-order">
                <Button fullWidth variant="outline">Lihat Riwayat Order</Button>
              </Link>
            </div>
          </div>
        )}

        <Link href="/">
          <span className="text-primary font-medium hover:text-goldHover cursor-pointer transition-colors hover:underline">
            Kembali ke Beranda
          </span>
        </Link>
      </div>
    </main>
  );
}

