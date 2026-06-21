'use client';
import { AdminLayout } from '@/components/AdminLayout';
import { useEffect, useState } from 'react';
import { db, Order } from '@/lib/db';

export default function ManageOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    const list = await db.getOrders();
    // sort by latest
    list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    setOrders(list);
  };

  const handleUpdateStatus = async (id: string, newStatus: Order['orderStatus']) => {
    // Optimistic UI update — instantly reflect in the dropdown & card styling
    const orderSnapshot = orders.find(o => o.id === id);
    if (!orderSnapshot) return;
    
    setOrders(prev => prev.map(o => o.id === id ? { ...o, orderStatus: newStatus } : o));
    showToast(`Status pesanan ${orderSnapshot.orderNumber} berhasil diupdate ke "${newStatus}"!`);

    // Persist to database in background (no re-fetch needed)
    try {
      const updated = { ...orderSnapshot, orderStatus: newStatus };
      await db.updateOrder(updated);

      // Trigger push notification to buyer
      try {
        await fetch('/api/push/notify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'update_status',
            orderDetails: {
              id: orderSnapshot.id,
              orderNumber: orderSnapshot.orderNumber,
              orderStatus: newStatus,
              customerPhone: orderSnapshot.customerPhone
            }
          })
        });
      } catch (pushErr) {
        console.error('[Push Notify Error]', pushErr);
      }
    } catch (err) {
      console.error('[Order Status Update Error]', err);
      // Rollback on failure
      setOrders(prev => prev.map(o => o.id === id ? { ...o, orderStatus: orderSnapshot.orderStatus } : o));
      showToast(`⚠️ Gagal update status pesanan ${orderSnapshot.orderNumber}. Silakan coba lagi.`);
    }
  };

  const handleUpdatePayment = async (id: string, newPayment: Order['paymentStatus']) => {
    // Optimistic UI update
    const orderSnapshot = orders.find(o => o.id === id);
    if (!orderSnapshot) return;

    setOrders(prev => prev.map(o => o.id === id ? { ...o, paymentStatus: newPayment } : o));
    showToast(`Status pembayaran ${orderSnapshot.orderNumber} berhasil diupdate ke "${newPayment}"!`);

    // Persist to database in background
    try {
      const updated = { ...orderSnapshot, paymentStatus: newPayment };
      await db.updateOrder(updated);
    } catch (err) {
      console.error('[Payment Status Update Error]', err);
      // Rollback on failure
      setOrders(prev => prev.map(o => o.id === id ? { ...o, paymentStatus: orderSnapshot.paymentStatus } : o));
      showToast(`⚠️ Gagal update status pembayaran ${orderSnapshot.orderNumber}. Silakan coba lagi.`);
    }
  };

  const handleSendWA = async (order: Order, type: 'process' | 'shipping' | 'ready') => {
    // Generate text message based on type
    let messageText = '';
    const updated = { ...order };
    const origin = typeof window !== 'undefined' && !window.location.hostname.includes('localhost') 
      ? window.location.origin 
      : 'https://dawetrengganis.com';
    const trackUrl = `${origin}/order/sukses/${order.id}`;

    let newStatus: Order['orderStatus'] | null = null;
    let newPaymentStatus: Order['paymentStatus'] | null = null;

    if (type === 'process') {
      messageText = `Halo Kak *${order.customerName}*, terima kasih! Pembayaran Anda untuk pesanan *${order.orderNumber}* sebesar *Rp ${order.totalAmount.toLocaleString('id-ID')}* sudah *KAMI TERIMA* dengan baik. Pesanan Anda saat ini sedang dalam proses. Matur nuwun! 🥤🍃`;
      updated.waConfirmPayCount = (order.waConfirmPayCount || 0) + 1;
      updated.paymentStatus = 'paid';
      updated.orderStatus = 'diproses';
      newStatus = 'diproses';
      newPaymentStatus = 'paid';
    } else if (type === 'shipping') {
      messageText = `Halo Kak *${order.customerName}*, pesanan Dawet Rengganis Anda nomor *${order.orderNumber}* saat ini *SEDANG DIKIRIM* oleh kurir kami menuju alamat Anda. Kakak bisa pantau status & konfirmasi penerimaan di sini: ${trackUrl} Mohon ditunggu ya! 🛵🍃`;
      updated.waShippingCount = (order.waShippingCount || 0) + 1;
      updated.orderStatus = 'dikirim';
      newStatus = 'dikirim';
    } else if (type === 'ready') {
      messageText = `Halo Kak *${order.customerName}*, pesanan Dawet Rengganis Anda nomor *${order.orderNumber}* sudah *SIAP DIAMBIL* di outlet kami. Kakak bisa lihat detail pesanannya di sini: ${trackUrl} Terima kasih! 🥤🍃`;
      updated.waReadyPickupCount = (order.waReadyPickupCount || 0) + 1;
      updated.orderStatus = 'siap';
      newStatus = 'siap';
    }

    // Update in database first so counters are accurate
    await db.updateOrder(updated);
    
    // Update UI state directly to prevent stale database cache/fetch reversion
    setOrders(prev => prev.map(o => o.id === order.id ? updated : o));

    // Trigger push notification to buyer in background for auto-updated status
    if (newStatus) {
      try {
        fetch('/api/push/notify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'update_status',
            orderDetails: {
              id: order.id,
              orderNumber: order.orderNumber,
              orderStatus: newStatus,
              customerPhone: order.customerPhone
            }
          })
        }).catch(err => console.error('[Push Auto-Notify Error]', err));
      } catch (pushErr) {
        console.error('[Push Auto-Notify Exception]', pushErr);
      }
    }

    // Format phone number to clean numeric format (ensuring Indonesian country code format if starting with 0)
    let formattedPhone = order.customerPhone.replace(/[^0-9]/g, '');
    if (formattedPhone.startsWith('0')) {
      formattedPhone = '62' + formattedPhone.slice(1);
    }

    // Open WhatsApp URL redirect in a new tab
    const waUrl = `https://wa.me/${formattedPhone}?text=${encodeURIComponent(messageText)}`;
    if (typeof window !== 'undefined') {
      window.open(waUrl, '_blank');
    }

    let toastMsg = `🟢 Membuka WhatsApp untuk ${order.customerName}`;
    if (newStatus) {
      toastMsg += ` & status diperbarui ke "${newStatus}"`;
    }
    if (newPaymentStatus) {
      toastMsg += ` & pembayaran ke "${newPaymentStatus}"`;
    }
    showToast(toastMsg);
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 5000);
  };

  const handleResetOrders = async () => {
    if (confirm('⚠️ PERINGATAN: Apakah Anda yakin ingin menghapus/reset SEMUA data daftar pesanan? Tindakan ini akan menghapus semua data pesanan dari Supabase dan LocalStorage, tidak dapat dibatalkan!')) {
      await db.clearOrders();
      await loadOrders();
      showToast('🔴 Seluruh data daftar pesanan berhasil di-reset!');
    }
  };

  const handleDeleteOrder = async (id: string, orderNumber: string) => {
    if (confirm(`Apakah Anda yakin ingin menghapus data pesanan ${orderNumber}? Tindakan ini tidak dapat dibatalkan!`)) {
      try {
        await db.deleteOrder(id);
        await loadOrders();
        showToast(`🗑️ Pesanan ${orderNumber} berhasil dihapus.`);
      } catch (err) {
        console.error('[Delete Order Error]', err);
        showToast('⚠️ Gagal menghapus pesanan. Silakan coba lagi.');
      }
    }
  };

  const handleCompleteAndLock = async (id: string, orderNumber: string) => {
    if (confirm(`⚠️ PERINGATAN: Apakah Anda yakin ingin MENYELESAIKAN & MENGUNCI pesanan ${orderNumber}? Setelah dikunci, status pesanan dan pembayaran tidak dapat diubah lagi.`)) {
      try {
        const orderSnapshot = orders.find(o => o.id === id);
        if (!orderSnapshot) return;

        const updated = {
          ...orderSnapshot,
          orderStatus: 'selesai' as const,
          paymentStatus: 'paid' as const
        };

        // Update UI state directly
        setOrders(prev => prev.map(o => o.id === id ? updated : o));
        showToast(`🔒 Pesanan ${orderNumber} telah selesai dan transaksi dikunci.`);

        await db.updateOrder(updated);

        // Optional: Trigger Telegram notification
        try {
          const caption = `✅ <b>PESANAN SELESAI / DITERIMA (ADMIN LOCK)</b>\n\n` +
            `<b>No Order</b>: #${updated.orderNumber}\n` +
            `<b>Pelanggan</b>: ${updated.customerName}\n` +
            `<b>Metode</b>: ${updated.fulfillmentType === 'pickup' ? 'Ambil di Kedai (Pickup)' : 'Kirim Kurir (Delivery)'}\n` +
            `<b>Total Transaksi</b>: Rp ${updated.totalAmount.toLocaleString('id-ID')}\n\n` +
            `Admin telah menandai pesanan ini selesai dan mengunci transaksi. 🥤🍃`;
          
          await fetch('/api/notify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message: caption }),
          });
        } catch (teleErr) {
          console.error('[Telegram Admin Completed Alert Error]', teleErr);
        }
      } catch (err) {
        console.error('[Complete and Lock Error]', err);
        showToast('⚠️ Gagal menyelesaikan pesanan. Silakan coba lagi.');
      }
    }
  };

  const filteredOrders = orders.filter(o => {
    const matchesStatus = filterStatus === 'all' || o.orderStatus === filterStatus;
    const matchesSearch = o.orderNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          o.customerName.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  return (
    <AdminLayout title="Manajemen Pesanan">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 bg-primary text-ivory border-2 border-gold px-6 py-4 rounded-2xl shadow-2xl max-w-md animate-bounce text-sm font-sans whitespace-pre-line">
          {toastMessage}
        </div>
      )}

      {/* Filters & Actions */}
      <div className="bg-white rounded-3xl p-5 border border-gray-150 shadow-sm mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="text-sm font-bold text-gray-450 uppercase tracking-wider px-3">Filter Status:</span>
          {['all', 'diterima', 'diproses', 'siap', 'dikirim', 'selesai', 'dibatalkan', 'refund'].map((status) => (
            <button
              key={status}
              onClick={() => setFilterStatus(status)}
              className={`px-4.5 py-2.5 rounded-xl text-sm font-bold capitalize transition-all ${
                filterStatus === status 
                  ? 'bg-primary text-ivory shadow-md scale-105' 
                  : 'bg-gray-50 text-gray-700 hover:bg-gray-100'
              }`}
            >
              {status}
            </button>
          ))}
        </div>

        <button
          onClick={handleResetOrders}
          className="bg-red-50 hover:bg-red-100 active:scale-95 text-red-600 border border-red-200 px-5 py-3 rounded-xl text-sm font-bold transition-all shadow-sm flex items-center gap-1.5 shrink-0"
        >
          🗑️ Reset Semua Pesanan
        </button>
      </div>

      {/* Search Input Bar */}
      <div className="bg-white rounded-3xl p-4.5 border border-gray-150 shadow-sm mb-8 flex items-center gap-3">
        <span className="text-lg pl-2">🔍</span>
        <input
          type="text"
          placeholder="Cari nomor order (contoh: RG-123456) atau nama pembeli..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="flex-1 text-sm bg-transparent border-none outline-none text-gray-700 placeholder-gray-450 font-sans focus:ring-0"
        />
        {searchQuery && (
          <button 
            onClick={() => setSearchQuery('')}
            className="text-xs font-bold text-gray-400 hover:text-gray-600 px-3 py-1.5 bg-gray-50 hover:bg-gray-100 rounded-xl transition-all border border-gray-200"
          >
            Bersihkan
          </button>
        )}
      </div>

      {/* Orders List */}
      {filteredOrders.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-gray-150 shadow-sm">
          <p className="text-gray-500 font-normal text-base">
            {searchQuery 
              ? `Tidak ditemukan pesanan yang cocok dengan pencarian "${searchQuery}".` 
              : `Tidak ditemukan pesanan dengan status "${filterStatus}".`
            }
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {filteredOrders.map((order) => (
            <div 
              key={order.id} 
              className={`rounded-3xl p-6.5 border shadow-sm relative overflow-hidden transition-all duration-300 ${
                order.orderStatus === 'dibatalkan' 
                  ? 'border-red-250 bg-red-50/40' 
                  : order.orderStatus === 'refund' 
                  ? 'border-amber-250 bg-amber-50/40' 
                  : order.orderStatus === 'selesai' 
                  ? 'border-emerald-250 bg-emerald-50/40' 
                  : 'bg-white border-gray-150'
              }`}
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4 pb-4 border-b border-gray-150">
                <div>
                  <span className="text-sm text-gray-450 font-medium">Order Ref & Tanggal</span>
                  <div className="flex items-center gap-2.5 mt-1">
                    <h3 className="font-extrabold text-[#04342C] text-xl">{order.orderNumber}</h3>
                    <span className="text-xs bg-gray-150 px-3 py-1 rounded-full text-gray-700 font-bold capitalize">
                      {order.fulfillmentType}
                    </span>
                  </div>
                  <p className="text-sm text-gray-450 mt-1.5 font-normal">{new Date(order.createdAt).toLocaleString('id-ID')} WIB</p>
                </div>

                {/* Status Controls */}
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex flex-col">
                    <label className="text-[10px] text-gray-400 font-semibold mb-1 uppercase tracking-wider">Status Order</label>
                    <select
                      className="px-3 py-1.5 rounded-xl border border-gray-200 text-xs font-medium bg-white focus:outline-none focus:ring-1 focus:ring-primary disabled:bg-gray-100 disabled:text-gray-400"
                      value={order.orderStatus}
                      onChange={(e) => handleUpdateStatus(order.id, e.target.value as any)}
                      disabled={order.orderStatus === 'selesai'}
                    >
                      <option value="diterima">Diterima</option>
                      <option value="diproses">Diproses</option>
                      <option value="siap">Siap Diambil</option>
                      <option value="dikirim">Dikirim</option>
                      <option value="selesai">Selesai</option>
                      <option value="dibatalkan">Dibatalkan</option>
                      <option value="refund">Refund</option>
                    </select>
                  </div>

                  <div className="flex flex-col">
                    <label className="text-[10px] text-gray-400 font-semibold mb-1 uppercase tracking-wider">Pembayaran</label>
                    <select
                      className="px-3 py-1.5 rounded-xl border border-gray-200 text-xs font-medium bg-white focus:outline-none focus:ring-1 focus:ring-primary disabled:bg-gray-100 disabled:text-gray-400"
                      value={order.paymentStatus}
                      onChange={(e) => handleUpdatePayment(order.id, e.target.value as any)}
                      disabled={order.orderStatus === 'selesai'}
                    >
                      <option value="pending">Pending</option>
                      <option value="paid">Lunas (Paid)</option>
                      <option value="cancelled">Dibatalkan</option>
                      <option value="expired">Expired</option>
                    </select>
                  </div>

                  {order.orderStatus === 'selesai' ? (
                    <div className="flex items-center gap-1.5 bg-emerald-100/70 border border-emerald-300 text-emerald-800 px-4 py-2 rounded-xl shadow-sm text-xs font-bold uppercase tracking-wider h-[38px] mt-[14px]">
                      🔒 Selesai & Terkunci
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 border border-gray-200 hover:bg-gray-50 bg-white px-3 py-1.5 rounded-xl cursor-pointer active:scale-95 transition-all shadow-sm h-[38px] mt-[14px]">
                      <input
                        type="checkbox"
                        id={`check-selesai-${order.id}`}
                        checked={false}
                        onChange={() => handleCompleteAndLock(order.id, order.orderNumber)}
                        className="rounded text-primary focus:ring-primary w-4 h-4 cursor-pointer"
                      />
                      <label htmlFor={`check-selesai-${order.id}`} className="text-xs font-bold text-gray-700 cursor-pointer select-none">
                        ✔️ Selesaikan & Kunci
                      </label>
                    </div>
                  )}

                  <div className="flex flex-col justify-end">
                    <span className="text-[10px] text-transparent select-none font-semibold mb-1 uppercase tracking-wider block">Aksi</span>
                    <button
                      onClick={() => handleDeleteOrder(order.id, order.orderNumber)}
                      className="px-3.5 py-1.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 active:scale-95 text-red-600 text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-sm"
                    >
                      🗑️ Hapus
                    </button>
                  </div>
                </div>
              </div>

              {/* Order Items & Info */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-4">
                <div className="md:col-span-2">
                  <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider mb-2">Item Rincian</p>
                  {order.items.map((item, idx) => (
                    <div key={idx} className="flex justify-between items-center text-sm mb-1.5">
                      <p className="text-gray-700 font-medium">{item.productName} <span className="text-gray-400 font-light">x{item.quantity}</span></p>
                      <p className="text-gray-900 font-semibold">Rp {item.subtotal.toLocaleString('id-ID')}</p>
                    </div>
                  ))}
                  {order.notes && (
                    <p className="text-xs text-amber-700 bg-amber-50 p-2.5 rounded-xl border border-amber-100 mt-3 font-light">
                      <strong>Catatan Cust:</strong> &ldquo;{order.notes}&rdquo;
                    </p>
                  )}
                </div>

                <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100 flex flex-col justify-between">
                  <div>
                    <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider mb-2">Penerima & Alamat</p>
                    <p className="text-xs font-semibold text-gray-800">{order.customerName}</p>
                    <p className="text-xs text-gray-600 mt-0.5">{order.customerPhone}</p>
                    {order.fulfillmentType === 'delivery' && (
                      <p className="text-[10px] text-gray-500 font-light mt-1.5 leading-relaxed">{order.deliveryAddress}</p>
                    )}
                    
                    {/* Affiliate Attribution Info */}
                    {order.affiliateCode ? (
                      <div className="pt-2.5 mt-2.5 border-t border-gray-200">
                        <span className="text-[9px] text-[#144d2d] font-bold uppercase tracking-wider block">🔗 Referensi Afiliasi</span>
                        <span className="text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100 mt-0.5 inline-block uppercase">
                          {order.affiliateCode} ({order.affiliateChannel || 'other'})
                        </span>
                      </div>
                    ) : (
                      <div className="pt-2.5 mt-2.5 border-t border-gray-200">
                        <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider block">🔗 Referensi Afiliasi</span>
                        <span className="text-[10px] text-gray-400 italic font-light mt-0.5 inline-block">
                          Organik (Bukan Afiliasi)
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="pt-3 mt-3 border-t border-gray-200 flex justify-between items-end">
                    <span className="text-xs text-gray-400">Total Transaksi:</span>
                    <span className="font-bold text-sm text-goldHover">Rp {order.totalAmount.toLocaleString('id-ID')}</span>
                  </div>
                </div>
              </div>

              {/* Manual WA Notif Triggers - Enhanced Premium Dark Green CTAs */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-5 mt-4 border-t border-gray-100 bg-gray-50/50 p-4 rounded-2xl">
                <div className="text-left">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Notifikasi Manual</span>
                  <p className="text-[11px] text-gray-500 font-light mt-0.5">Kirim status pesanan terbaru langsung ke WhatsApp pembeli secara instan.</p>
                </div>
                
                <div className="flex flex-wrap items-center gap-2.5">
                  {order.orderStatus === 'selesai' ? (
                    <span className="text-xs text-gray-400 font-semibold italic bg-gray-100 px-4 py-2.5 rounded-xl border border-gray-200 shadow-sm">
                      🔒 Transaksi Selesai & Kirim Notifikasi Dinonaktifkan
                    </span>
                  ) : (
                    <>
                      <button
                        onClick={() => handleSendWA(order, 'process')}
                        className="flex-1 sm:flex-none bg-[#144d2d] hover:bg-[#0c311c] active:scale-95 text-white text-xs font-bold px-5 py-3 rounded-xl transition-all shadow-md shadow-emerald-950/10 flex items-center justify-center gap-2"
                      >
                        💬 Kirim Konfirmasi Bayar {order.waConfirmPayCount && order.waConfirmPayCount > 0 ? `(${order.waConfirmPayCount}x)` : ''}
                      </button>
                      {order.fulfillmentType === 'delivery' && (
                        <button
                          onClick={() => handleSendWA(order, 'shipping')}
                          className="flex-1 sm:flex-none bg-[#144d2d] hover:bg-[#0c311c] active:scale-95 text-white text-xs font-bold px-5 py-3 rounded-xl transition-all shadow-md shadow-emerald-950/10 flex items-center justify-center gap-2"
                        >
                          🛵 Kirim Status via WA {order.waShippingCount && order.waShippingCount > 0 ? `(${order.waShippingCount}x)` : ''}
                        </button>
                      )}
                      {order.fulfillmentType === 'pickup' && (
                        <button
                          onClick={() => handleSendWA(order, 'ready')}
                          className="flex-1 sm:flex-none bg-gold hover:bg-goldHover text-primary hover:text-primaryHover active:scale-95 text-xs font-bold px-5 py-3 rounded-xl transition-all shadow-md shadow-amber-950/10 flex items-center justify-center gap-2"
                        >
                          🥤 Kirim Status Siap Ambil {order.waReadyPickupCount && order.waReadyPickupCount > 0 ? `(${order.waReadyPickupCount}x)` : ''}
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </AdminLayout>
  );
}
