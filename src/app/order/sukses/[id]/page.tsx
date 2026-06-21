'use client';
import { Button } from '@/components/Button';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { db, Order, Member, BrandingSettings } from '@/lib/db';
import { generateInvoicePDF } from '@/lib/generateInvoicePDF';
import { isPushSupported, getNotificationPermissionState, subscribeUserToPush } from '@/lib/pushNotifications';
import { sendTelegramNotification, sendTelegramPhoto } from '@/lib/telegram';

export default function OrderSuccess({ params }: { params: { id: string } }) {
  const [order, setOrder] = useState<Order | null>(null);
  const [member, setMember] = useState<Member | null>(null);
  const [branding, setBranding] = useState<BrandingSettings>({
    logoText: 'Dawet Rengganis', logoLetter: 'R',
    address: 'Jl Bratang Gede No.30, Surabaya', hours: '08.00 - 21.00'
  });

  // Uploader & Payment Status States
  const [proofFile, setProofFile] = useState<string | null>(null);
  const [proofFileObject, setProofFileObject] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isUploaded, setIsUploaded] = useState(false);
  const [copied, setCopied] = useState(false);
  const [paymentType, setPaymentType] = useState<'qris' | 'transfer'>('qris');
  const [selectedBankIdx, setSelectedBankIdx] = useState(0);

  // Push Notification States
  const [pushSupported, setPushSupported] = useState(false);
  const [pushSubscribed, setPushSubscribed] = useState(false);

  // Receipt Confirmation & Complaint States
  const [confirmSuccess, setConfirmSuccess] = useState(false);
  const [waNumber, setWaNumber] = useState('6285231954540');

  useEffect(() => {
    const loadData = async () => {
      const activeOrder = await db.getOrderById(params.id);
      if (activeOrder) {
        setOrder(activeOrder);
        // Check if order already has a proof uploaded (e.g. stored in notes)
        if (activeOrder.notes && activeOrder.notes.includes('[Struk:')) {
          setIsUploaded(true);
        }
      }

      // Load delivery config for WhatsApp complaint number asynchronously
      const deliveryCfg = await db.getDeliveryConfig();
      if (deliveryCfg && deliveryCfg.whatsappNumber) {
        setWaNumber(deliveryCfg.whatsappNumber);
      }
    };
    loadData();
    setMember(db.getCurrentMember());
    setBranding(db.getBranding());

    // Check push support
    if (isPushSupported()) {
      setPushSupported(true);
      const isSubbed = localStorage.getItem('rengganis_push_subscribed') === 'true' && getNotificationPermissionState() === 'granted';
      setPushSubscribed(isSubbed);
    }

    console.log('[Mock Fonnte API] WhatsApp Notification Sent: Order Confirmed for Order ID ' + params.id);
  }, [params.id]);

  const handleSubscribePush = async () => {
    const ok = await subscribeUserToPush({ memberId: member?.id });
    if (ok) {
      setPushSubscribed(true);
    } else {
      alert('Gagal mengaktifkan notifikasi. Pastikan Anda memberikan izin notifikasi di browser Anda.');
    }
  };

  const getStatusIcon = () => {
    if (!order) return '✓';
    switch (order.orderStatus) {
      case 'siap':
        return '🥤';
      case 'dikirim':
        return '🛵';
      case 'selesai':
        return '🎉';
      case 'diproses':
        return '👩‍🍳';
      default:
        return '✓';
    }
  };

  const getStatusHeading = () => {
    if (!order) return 'Pesanan Berhasil!';
    switch (order.orderStatus) {
      case 'siap':
        return 'Pesanan Siap Diambil!';
      case 'dikirim':
        return 'Pesanan Sedang Dikirim!';
      case 'selesai':
        return 'Pesanan Selesai!';
      case 'diproses':
        return 'Pesanan Sedang Diproses!';
      default:
        return 'Pesanan Berhasil!';
    }
  };

  const getStatusDescription = () => {
    if (!order) return null;
    switch (order.orderStatus) {
      case 'siap':
        return (
          <>
            🥤 <strong>Order Anda Siap Diambil di Kedai!</strong> Halo Kak <strong>{order.customerName}</strong>, pesanan Dawet Rengganis Anda nomor <strong className="text-primary">{order.orderNumber}</strong> sudah siap di kedai kami. Kami tunggu kedatangan Kakak di kedai ya! Matur nuwun. 🍃
          </>
        );
      case 'dikirim':
        return (
          <>
            🛵 <strong>Pesanan Sedang Dikirim!</strong> Halo Kak <strong>{order.customerName}</strong>, pesanan Dawet Rengganis Anda nomor <strong className="text-primary">{order.orderNumber}</strong> saat ini sedang diantar oleh kurir kami menuju alamat Anda. Silakan klik tombol <strong>Ya, Sudah Diterima</strong> di bawah ini jika pesanan telah sampai dengan aman. Matur nuwun! 🍃
          </>
        );
      case 'selesai':
        return (
          <>
            🎉 <strong>Pesanan Selesai!</strong> Halo Kak <strong>{order.customerName}</strong>, pesanan Anda nomor <strong className="text-primary">{order.orderNumber}</strong> telah selesai dan terkonfirmasi diterima dengan baik. Terima kasih banyak telah berbelanja di Dawet Rengganis! Semoga segar selalu. 🍃
          </>
        );
      case 'diproses':
        return (
          <>
            👩‍🍳 <strong>Pesanan Sedang Diproses!</strong> Halo Kak <strong>{order.customerName}</strong>, pembayaran untuk pesanan nomor <strong className="text-primary">{order.orderNumber}</strong> telah berhasil dikonfirmasi. Saat ini pesanan Anda sedang kami siapkan/buat dengan bahan-bahan segar terbaik. Kami akan mengabari Kakak segera setelah pesanan siap/dikirim! 🍃
          </>
        );
      default:
        return (
          <>
            ✨ <strong>Pesanan Berhasil Diterima!</strong> Admin Rengganis sedang menyiapkan rincian belanja Anda dan akan segera memverifikasi pembayaran Anda. Setelah dikonfirmasi, pesanan Anda akan langsung diproses dan statusnya akan diperbarui di halaman pelacakan ini.
          </>
        );
    }
  };

  const handleConfirmReceipt = async () => {
    if (!order) return;
    try {
      const updatedOrder: Order = {
        ...order,
        orderStatus: 'selesai',
        paymentStatus: 'paid'
      };
      await db.updateOrder(updatedOrder);
      setOrder(updatedOrder);
      setConfirmSuccess(true);

      // Trigger Telegram notification to admin about completed order
      try {
        const caption = `✅ <b>PESANAN SELESAI / DITERIMA</b>\n\n` +
          `<b>No Order</b>: #${order.orderNumber}\n` +
          `<b>Pelanggan</b>: ${order.customerName}\n` +
          `<b>Metode</b>: ${order.fulfillmentType === 'pickup' ? 'Ambil di Kedai (Pickup)' : 'Kirim Kurir (Delivery)'}\n` +
          `<b>Total Transaksi</b>: Rp ${order.totalAmount.toLocaleString('id-ID')}\n\n` +
          `Pelanggan telah mengonfirmasi bahwa pesanan sudah diterima/diambil dengan baik. Matur nuwun! 🥤🍃`;
        
        await sendTelegramNotification(caption);
      } catch (err) {
        console.error('[Telegram Order Completed Alert Error]', err);
      }

      // Trigger push notify broadcast to backend if member is logged in
      if (member) {
        await fetch('/api/push/notify', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            action: 'update_status',
            orderDetails: {
              id: order.id,
              orderNumber: order.orderNumber,
              orderStatus: 'selesai',
              memberId: member.id
            }
          })
        });
      }
    } catch (err) {
      console.error('[Confirm Receipt Error]', err);
      alert('Gagal mengonfirmasi penerimaan barang. Silakan coba lagi.');
    }
  };

  const handleReportComplaint = () => {
    if (!order) return;
    const text = `Halo Admin Rengganis, saya ingin mengajukan komplain terkait Pesanan *${order.orderNumber}*.

Detail Akun:
- Nama: ${order.customerName}
- Telepon: ${order.customerPhone}

Detail Masalah (mohon isi/edit di bawah ini):
[Tuliskan masalah Anda di sini, misalnya: cup pecah / dawet tumpah / menu tidak lengkap]

(Saya akan melampirkan foto/video bukti setelah ini)`;

    const waUrl = `https://wa.me/${waNumber}?text=${encodeURIComponent(text)}`;
    if (typeof window !== 'undefined') {
      window.open(waUrl, '_blank');
    }
  };

  const handleDownloadPDF = async () => {
    if (!order) return;
    await generateInvoicePDF(order, branding);
  };

  const handleCopyAccount = (accountNo: string) => {
    navigator.clipboard.writeText(accountNo.replace(/-/g, ''));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setProofFile(e.target.files[0].name);
      setProofFileObject(e.target.files[0]);
    }
  };

  const handleUploadProof = async () => {
    if (!order || !proofFile) return;
    setIsUploading(true);

    // Simulate short network delay for upload
    setTimeout(async () => {
      const updatedNotes = `${order.notes || ''} [Struk: ${proofFile}]`.trim();
      const updatedOrder: Order = {
        ...order,
        notes: updatedNotes
      };
      
      await db.updateOrder(updatedOrder);
      setOrder(updatedOrder);
      setIsUploading(false);
      setIsUploaded(true);

      // Send Telegram notification to admin about uploaded proof
      try {
        const caption = `💸 <b>BUKTI PEMBAYARAN DIUNGGAH</b>\n\n` +
          `<b>No Order</b>: #${order.orderNumber}\n` +
          `<b>Pelanggan</b>: ${order.customerName}\n` +
          `<b>Total Bayar</b>: Rp ${order.totalAmount.toLocaleString('id-ID')}\n` +
          `<b>Nama Struk</b>: <code>${proofFile}</code>\n\n` +
          `Admin mohon cek mutasi uang masuk di rekening/QRIS. Jika sudah masuk, silakan proses order di dashboard admin.\n\n` +
          `<a href="https://dawetrengganis.com/dashboard/orders">Kelola & Konfirmasi Order</a>`;
        
        if (proofFileObject) {
          sendTelegramPhoto(proofFileObject, caption);
        } else {
          sendTelegramNotification(caption);
        }
      } catch (err) {
        console.error('[Telegram Proof Upload Alert Error]', err);
      }
    }, 1200);
  };

  return (
    <main className="min-h-screen bg-ivory py-10 px-6 flex items-center">
      <div className="max-w-xl mx-auto bg-white rounded-3xl shadow-sm p-8 sm:p-10 border border-gray-100 text-center">
        
        {/* State 1: Order Placed but Proof NOT Uploaded Yet (And it is a manual payment method) */}
        {order?.orderStatus === 'diterima' && order?.paymentStatus === 'pending' && !isUploaded && order?.paymentMethod !== 'wallet' ? (
          <div className="animate-in fade-in duration-300">
            <div className="w-20 h-20 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6 text-4xl shadow-sm border border-emerald-100">
              🛒
            </div>
            <h1 className="text-2xl sm:text-3xl font-serif font-bold text-primaryHover mb-2">Order Anda Diterima!</h1>
            <p className="text-gray-500 text-xs sm:text-sm mb-6">
              Order ID: <strong className="text-primary">{order?.orderNumber || params.id}</strong>
            </p>
            
            <p className="text-gray-600 font-light text-xs sm:text-sm leading-relaxed mb-8 bg-amber-50 border border-amber-200/50 p-4 rounded-2xl text-left">
              📌 <strong>Penting:</strong> Pesanan Anda telah tercatat dengan status <span className="font-bold text-amber-700">Pending</span>. Silakan selesaikan pembayaran dan <strong>unggah bukti struk</strong> di bawah ini agar pesanan Anda dapat segera dikonfirmasi dan disiapkan oleh Admin Rengganis.
            </p>

            {/* Inline Payment Details Selector */}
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
                <div className="text-center bg-gray-50 rounded-2xl p-6 border mb-5 animate-in fade-in duration-200">
                  <p className="text-xs text-gray-500 font-light mb-4">Scan Barcode QRIS resmi Rengganis di bawah ini.</p>
                  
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
                  
                  <span className="text-[10px] text-gray-400 font-semibold block uppercase tracking-wider">Total Tagihan</span>
                  <p className="font-serif font-black text-xl text-goldHover mt-0.5">Rp {order?.totalAmount.toLocaleString('id-ID')}</p>
                </div>
              )}
 
              {/* Transfer Details Card */}
              {paymentType === 'transfer' && (
                <div className="bg-gray-50 rounded-2xl p-6 border mb-5 animate-in fade-in duration-200">
                  <p className="text-xs text-gray-500 font-light mb-4 text-center">Transfer ke salah satu rekening resmi Rengganis di bawah ini.</p>
                  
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
                    <p className="font-serif font-black text-xl text-goldHover mt-0.5">Rp {order?.totalAmount.toLocaleString('id-ID')}</p>
                  </div>
                </div>
              )}
            </div>

            {/* Proof Uploader inside Success Page Wizard */}
            <div className="border-t border-gray-100 pt-5 text-left mb-8">
              <label className="block text-xs font-bold text-primary uppercase tracking-wider mb-2">
                📸 Upload Bukti Pembayaran
              </label>
              <p className="text-[10px] text-gray-500 font-light mb-3">
                Screenshot bukti transfer atau scan struk sukses untuk mempercepat verifikasi.
              </p>
              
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
                  <span className="text-[10px] text-gray-400 font-light block">Format gambar JPG, PNG, atau GIF</span>
                </div>
              </div>

              {proofFile && (
                <button
                  type="button"
                  onClick={handleUploadProof}
                  disabled={isUploading}
                  className="w-full bg-primary hover:bg-primaryHover text-white font-bold text-sm py-3.5 rounded-xl transition-all shadow-md shadow-primary/20 flex items-center justify-center gap-2"
                >
                  {isUploading ? 'Mengunggah...' : 'Kirim Bukti Pembayaran 🚀'}
                </button>
              )}
            </div>
          </div>
        ) : (
          /* State 2: Order Placed and Proof HAS BEEN Uploaded (Or paid via wallet) */
          <div className="animate-in fade-in duration-500">
            <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6 text-4xl shadow-sm">
              {getStatusIcon()}
            </div>
            <h1 className="text-2xl sm:text-3xl font-serif font-bold text-primaryHover mb-2 animate-pulse">
              {getStatusHeading()}
            </h1>
            <p className="text-gray-500 text-xs sm:text-sm mb-4">
              Order Number: <strong className="text-primary">{order?.orderNumber || params.id}</strong>
            </p>
            
            {order && (
              <div className="mb-6 flex flex-col items-center">
                <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Status Pesanan</span>
                <span className={`mt-1 text-xs font-extrabold px-3 py-1 rounded-full border ${
                  order.orderStatus === 'selesai'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : order.orderStatus === 'dikirim'
                    ? 'bg-blue-50 text-blue-700 border-blue-200 animate-pulse'
                    : order.orderStatus === 'siap'
                    ? 'bg-amber-50 text-amber-700 border-amber-200 animate-pulse'
                    : order.orderStatus === 'diproses'
                    ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                    : 'bg-gray-50 text-gray-600 border-gray-200'
                }`}>
                  {order.orderStatus.toUpperCase()}
                </span>
              </div>
            )}
            
            {order && (order.orderStatus === 'dikirim' || order.orderStatus === 'siap') && !confirmSuccess && (
              <div className="mb-6 p-5 bg-gradient-to-br from-[#EAF4EE] to-[#F0F9F4] border-2 border-primary/20 rounded-3xl text-left animate-in zoom-in-95 duration-300">
                <h4 className="font-bold text-[#04342C] text-sm flex items-center gap-1.5">
                  <span>🎉</span> Konfirmasi Penerimaan Dawet
                </h4>
                <p className="text-xs text-gray-500 font-light mt-1 leading-relaxed">
                  {order.fulfillmentType === 'pickup' 
                    ? 'Apakah pesanan Dawet Rengganis Anda sudah diambil/diterima di kedai dengan aman dan sesuai pesanan?' 
                    : 'Apakah pesanan Dawet Rengganis Anda sudah diterima di tempat dengan aman dan sesuai pesanan?'
                  }
                </p>
                <div className="grid grid-cols-2 gap-3 mt-4">
                  <button
                    type="button"
                    onClick={handleConfirmReceipt}
                    className="bg-primary hover:bg-primaryHover text-white font-bold text-xs py-3 rounded-xl transition-all shadow-sm text-center flex items-center justify-center gap-1 active:scale-[0.98]"
                  >
                    ✔️ {order.fulfillmentType === 'pickup' ? 'Ya, Sudah Diambil' : 'Ya, Sudah Diterima'}
                  </button>
                  <button
                    type="button"
                    onClick={handleReportComplaint}
                    className="bg-white hover:bg-gray-50 border border-gray-250 text-gray-700 font-bold text-xs py-3 rounded-xl transition-all text-center flex items-center justify-center gap-1 active:scale-[0.98]"
                  >
                    ⚠️ Laporkan Masalah
                  </button>
                </div>
              </div>
            )}
            
            {confirmSuccess && (
              <div className="mb-6 p-5 bg-emerald-50 border-2 border-emerald-200 rounded-3xl text-left animate-in fade-in duration-300">
                <h4 className="font-bold text-emerald-800 text-sm flex items-center gap-1.5">
                  <span>💚</span> Konfirmasi Sukses!
                </h4>
                <p className="text-xs text-emerald-600 font-light mt-1 leading-relaxed">
                  Terima kasih! Pesanan Anda telah ditandai sebagai selesai. Stempel digital loyalty Anda otomatis ditambahkan ke membership jika terdaftar. Selamat menikmati Dawet Rengganis!
                </p>
              </div>
            )}

            <div className="text-gray-600 text-xs sm:text-sm mb-8 font-light leading-relaxed bg-[#EAF4EE] border border-primary/20 p-5 rounded-3xl text-left">
              {getStatusDescription()}
            </div>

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
          </div>
        )}

        {/* Push Notification Promotion Card */}
        {pushSupported && !pushSubscribed && (
          <div className="bg-[#EAF4EE] border border-primary/20 rounded-2xl p-5 mb-8 text-left animate-in fade-in duration-300">
            <div className="flex items-start gap-3">
              <span className="text-xl mt-0.5">🔔</span>
              <div>
                <h4 className="font-bold text-sm text-[#04342C]">Pantau Status Pesananmu via Notifikasi!</h4>
                <p className="text-xs text-gray-500 font-light mt-0.5 leading-relaxed">
                  Dapatkan notifikasi push langsung di layar HP/browser kamu ketika status pesananmu berubah menjadi Diproses, Siap Diambil, atau Dikirim.
                </p>
                <button
                  type="button"
                  onClick={handleSubscribePush}
                  className="mt-3 bg-primary hover:bg-primaryHover text-white font-bold text-xs py-2.5 px-4 rounded-xl transition-all shadow-sm active:scale-95"
                >
                  🔔 Aktifkan Notifikasi Pesanan
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Membership Details Card */}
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
            <p className="text-xs sm:text-sm text-primaryHover">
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
          <span className="text-primary font-medium hover:text-goldHover cursor-pointer transition-colors hover:underline text-sm">
            Kembali ke Beranda
          </span>
        </Link>
      </div>
    </main>
  );
}
