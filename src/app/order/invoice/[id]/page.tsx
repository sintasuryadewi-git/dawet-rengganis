'use client';
import { useEffect, useState } from 'react';
import { db, Order, BrandingSettings } from '@/lib/db';
import { generateInvoicePDF } from '@/lib/generateInvoicePDF';
import Link from 'next/link';

export default function OrderInvoicePage({ params }: { params: { id: string } }) {
  const [order, setOrder] = useState<Order | null>(null);
  const [branding, setBranding] = useState<BrandingSettings>({
    logoText: 'Dawet Rengganis',
    logoLetter: 'R',
    address: 'Jl Bratang Gede No.30, Surabaya',
    hours: '08.00 - 21.00'
  });

  useEffect(() => {
    const loadData = async () => {
      const activeOrder = await db.getOrderById(params.id);
      if (activeOrder) {
        setOrder(activeOrder);
      }
      setBranding(db.getBranding());
    };
    loadData();
  }, [params.id]);

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = async () => {
    if (!order) return;
    await generateInvoicePDF(order, branding);
  };

  if (!order) {
    return (
      <main className="min-h-screen bg-ivory flex items-center justify-center p-6 text-center">
        <div className="max-w-md bg-white rounded-3xl p-8 shadow-sm border">
          <p className="text-gray-500 font-light mb-4">Nota tidak ditemukan atau sedang dimuat...</p>
          <Link href="/">
            <span className="text-primary font-bold hover:underline cursor-pointer">Kembali ke Beranda</span>
          </Link>
        </div>
      </main>
    );
  }

  const discountCoupon = order.couponDiscount || 0;
  const discountShipping = order.shippingDiscountAmount || 0;

  return (
    <main className="min-h-screen bg-neutral-100 py-10 px-4 print:py-0 print:px-0 print:bg-white flex flex-col items-center">
      {/* Premium Receipt Page */}
      <div className="max-w-xl w-full bg-white rounded-3xl shadow-lg border border-gray-100 p-8 relative overflow-hidden print:shadow-none print:border-0 print:p-0">
        
        {/* Elegant Batik Pattern Overlay */}
        <div className="absolute inset-0 opacity-5 bg-[url('https://www.transparenttextures.com/patterns/batik-subtle.png')] pointer-events-none print:hidden"></div>

        {/* Print controls */}
        <div className="flex justify-between items-center mb-8 pb-6 border-b border-gray-100 print:hidden relative z-10">
          <Link href="/riwayat-order">
            <span className="text-xs text-gray-500 hover:text-primary transition-colors cursor-pointer flex items-center gap-1">
              &larr; Portal Member
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadPDF}
              className="bg-primary hover:bg-primaryHover text-white font-bold text-xs py-2 px-4 rounded-xl transition-all shadow-md shadow-primary/20 flex items-center gap-1.5"
            >
              📥 Unduh PDF
            </button>
            <button
              onClick={handlePrint}
              className="bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs py-2 px-4 rounded-xl transition-all flex items-center gap-1.5"
            >
              🖨️ Cetak
            </button>
          </div>
        </div>

        {/* Invoice Header */}
        <div className="text-center mb-8 relative z-10">
          <div className="w-20 h-20 rounded-full overflow-hidden relative shadow bg-white mx-auto mb-3 border border-gray-150 flex items-center justify-center">
            <img 
              src="/icon.jpg" 
              alt="Logo Rengganis" 
              className="w-full h-full object-cover"
            />
          </div>
          <h1 className="font-serif font-black text-2xl text-primaryHover tracking-wide">
            {branding.logoText}
          </h1>
          <p className="text-[10px] text-gold font-extrabold uppercase tracking-wide mt-1">
            Dawet No.1 di Surabaya - Lebih Dari Minuman, Ini Warisan!
          </p>
          <p className="text-[11px] text-gray-500 font-light max-w-xs mx-auto mt-2 leading-relaxed">
            {branding.address}
          </p>
          <p className="text-[10px] text-gray-400 mt-0.5">WhatsApp: 0852-3195-4540</p>
        </div>

        {/* Divider line */}
        <div className="border-b-2 border-dashed border-gray-200 my-6"></div>

        {/* Meta Info */}
        <div className="grid grid-cols-2 gap-4 text-xs mb-6 font-semibold relative z-10">
          <div>
            <p className="text-[10px] text-gray-400 uppercase tracking-wider font-bold">Ditujukan Kepada</p>
            <p className="text-primary mt-1 text-sm font-bold">{order.customerName}</p>
            <p className="text-gray-600 font-normal mt-0.5">{order.customerPhone}</p>
            {order.fulfillmentType === 'delivery' && (
              <p className="text-gray-500 font-light text-[11px] leading-relaxed mt-1">{order.deliveryAddress}</p>
            )}
          </div>
          <div className="text-right">
            <p className="text-[10px] text-gray-400 uppercase tracking-wider font-bold">Detail Nota</p>
            <p className="text-primary mt-1 font-bold">No. {order.orderNumber}</p>
            <p className="text-gray-600 font-normal mt-0.5">
              {new Date(order.createdAt).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })} WIB
            </p>
            <p className="text-[10px] text-gray-500 font-light mt-1">
              Metode: <strong className="capitalize font-semibold text-primary">{order.fulfillmentType}</strong>
            </p>
          </div>
        </div>

        {/* Elegant LUNAS Stamp */}
        <div className="absolute top-[280px] right-[10%] opacity-20 transform rotate-12 select-none pointer-events-none border-4 border-emerald-600 rounded-2xl px-6 py-2 text-center text-emerald-600 font-serif font-black text-2xl tracking-widest uppercase">
          {order.paymentStatus === 'paid' ? 'LUNAS' : 'PENDING'}
        </div>

        {/* Itemized Table */}
        <div className="mb-6 relative z-10">
          <p className="text-[10px] text-gray-400 uppercase tracking-wider mb-3 font-bold">Rincian Belanja</p>
          <div className="space-y-3">
            {order.items.map((item, idx) => (
              <div key={idx} className="flex justify-between items-start text-xs font-semibold pb-3 border-b border-gray-100 last:border-0 last:pb-0">
                <div>
                  <p className="text-primaryHover text-sm font-bold">{item.productName}</p>
                  <p className="text-gray-500 text-[11px] font-normal mt-0.5">
                    Rp {item.productPrice.toLocaleString('id-ID')} x {item.quantity} cup
                    {item.freeQuantity && item.freeQuantity > 0 ? (
                      <span className="bg-emerald-50 text-emerald-800 border border-emerald-100 rounded px-1 ml-1 text-[9px] font-bold">
                        + {item.freeQuantity} Cup Bonus (Promo)
                      </span>
                    ) : null}
                  </p>
                </div>
                <p className="text-primary text-sm font-bold">Rp {item.subtotal.toLocaleString('id-ID')}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Divider line */}
        <div className="border-b-2 border-dashed border-gray-200 my-6"></div>

        {/* Summary pricing */}
        <div className="text-xs space-y-2 relative z-10 font-semibold mb-6">
          <div className="flex justify-between items-center text-gray-600">
            <span>Subtotal Pesanan</span>
            <span>Rp {order.subtotal.toLocaleString('id-ID')}</span>
          </div>
          {discountCoupon > 0 && (
            <div className="flex justify-between items-center text-emerald-600">
              <span>Potongan Kupon ({order.couponCode})</span>
              <span>- Rp {discountCoupon.toLocaleString('id-ID')}</span>
            </div>
          )}
          <div className="flex justify-between items-center text-gray-600">
            <span>Biaya Kirim {order.fulfillmentType === 'delivery' ? `(${order.deliveryZone})` : '(Pickup)'}</span>
            <span>Rp {(order.shippingCost + discountShipping).toLocaleString('id-ID')}</span>
          </div>
          {discountShipping > 0 && (
            <div className="flex justify-between items-center text-emerald-600">
              <span>Diskon Ongkir Member</span>
              <span>- Rp {discountShipping.toLocaleString('id-ID')}</span>
            </div>
          )}
          
          <div className="border-t border-gray-200 my-3 pt-3 flex justify-between items-center text-sm font-black text-primary">
            <span>TOTAL AKHIR</span>
            <span className="text-lg text-goldHover">Rp {order.totalAmount.toLocaleString('id-ID')}</span>
          </div>

          <div className="flex justify-between items-center text-[10px] text-gray-500 font-light pt-2">
            <span>Metode Pembayaran</span>
            <span className="font-bold uppercase tracking-wider text-primary">
              {order.paymentMethod === 'wallet' ? '💳 Rengganis Wallet (Saldo)' : '📱 QRIS E-Wallet'}
            </span>
          </div>
        </div>

        {/* Divider line */}
        <div className="border-b-2 border-dashed border-gray-200 my-6"></div>

        {/* Footer closing notes */}
        <div className="text-center text-[10px] text-gray-400 font-light leading-relaxed relative z-10 max-w-xs mx-auto">
          <p className="italic font-medium text-gray-500 mb-1">Matur Nuwun</p>
          <p>Terima kasih telah menikmati cita rasa kebanggaan keraton Nusantara. Segar alami, resep turun-temurun Dawet Rengganis.</p>
        </div>

      </div>
    </main>
  );
}
