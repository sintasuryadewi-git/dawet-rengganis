'use client';
import { Button } from '@/components/Button';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { db, Order, Member, WalletTransaction } from '@/lib/db';
import Link from 'next/link';

export default function OrderHistoryPage() {
  const router = useRouter();
  const [member, setMember] = useState<Member | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [topupAmount, setTopupAmount] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [shippingConfig, setShippingConfig] = useState<any>({ type: 'none', value: 0 });
  const [activeTab, setActiveTab] = useState<'orders' | 'wallet'>('orders');
  const [walletHistory, setWalletHistory] = useState<WalletTransaction[]>([]);

  useEffect(() => {
    const active = db.getCurrentMember();
    if (!active) {
      router.push('/membership/login');
      return;
    }

    const refreshMember = async () => {
      const allMembers = await db.getMembers();
      const latest = allMembers.find(m => m.id === active.id);
      if (latest) {
        setMember(latest);
        db.setCurrentMember(latest);
      } else {
        setMember(active);
      }
    };
    refreshMember();

    setShippingConfig(db.getShippingDiscountConfig());
    
    const loadOrders = async () => {
      const allOrders = await db.getOrders();
      const memberOrders = allOrders.filter(o => o.customerPhone === active.phone);
      memberOrders.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setOrders(memberOrders);
    };
    loadOrders();

    if (active) {
      setWalletHistory(db.getWalletTransactions(active.id));
    }
  }, [router]);

  const handleLogout = () => {
    db.setCurrentMember(null);
    router.push('/');
  };

  // Redirect to top-up checkout instead of immediate auto-increasing wallet balance!
  const handleTopupSubmit = async () => {
    const amount = Number(topupAmount);
    if (isNaN(amount) || amount < 10000) {
      alert('Minimal top-up adalah Rp 10.000');
      return;
    }
    
    // Create a pending wallet transaction in database first
    const tx = await db.requestTopup(member!.id, amount, `Top-up request dari portal member`);
    
    // Redirect directly to the checkout topup screen
    router.push(`/order/topup/${tx.id}`);
  };

  const getStatusBadge = (status: Order['orderStatus']) => {
    const styles = {
      diterima: "bg-blue-50 text-blue-700 border-blue-200",
      diproses: "bg-amber-50 text-amber-700 border-amber-200",
      siap: "bg-purple-50 text-purple-700 border-purple-200",
      dikirim: "bg-teal-50 text-teal-700 border-teal-200",
      selesai: "bg-green-50 text-green-700 border-green-200"
    };
    return (
      <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${styles[status]} capitalize`}>
        {status}
      </span>
    );
  };

  if (!member) {
    return (
      <main className="min-h-screen bg-ivory flex items-center justify-center">
        <p className="text-gray-500 font-light">Memeriksa autentikasi...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-ivory pb-20">
      {/* Navigation Header */}
      <header className="bg-white border-b border-gray-100 py-4 px-6 sticky top-0 z-50 backdrop-blur">
        <div className="max-w-4xl mx-auto flex justify-between items-center">
          <Link href="/">
            <span className="font-serif font-bold text-xl text-primary hover:text-primaryHover transition-colors cursor-pointer">
              Dawet Rengganis
            </span>
          </Link>
          <div className="flex items-center gap-4 text-sm font-medium">
            <span className="text-gray-600">Rahayu, <strong className="text-primary">{member.name}</strong></span>
            <button 
              onClick={handleLogout}
              className="text-red-600 hover:text-red-700 font-medium"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* LEFT SIDE: Member Card & Wallet Controls */}
          <div className="space-y-6 lg:col-span-1">
            {/* Wallet Success Toast */}
            {successMessage && (
              <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-2xl animate-bounce font-medium shadow-sm">
                🎉 {successMessage}
              </div>
            )}

            {/* Rengganis Digital Member Card */}
            <div className="bg-gradient-to-br from-primary via-primaryHover to-emerald-950 text-white rounded-[2rem] p-6 shadow-xl relative overflow-hidden border border-emerald-800">
              <div className="absolute top-0 right-0 opacity-10 bg-[url('https://www.transparenttextures.com/patterns/batik-subtle.png')] w-full h-full pointer-events-none"></div>
              
              <div className="flex justify-between items-start mb-8 relative z-10">
                <div>
                  <span className="text-[10px] bg-gold/20 text-gold border border-gold/30 px-3 py-1 rounded-full font-bold uppercase tracking-widest">
                    Rengganis Member
                  </span>
                  <h3 className="font-serif font-bold text-xl mt-3">{member.name}</h3>
                  <p className="text-xs text-white/70 font-light mt-0.5">{member.email}</p>
                </div>
                <span className="text-3xl">🥤</span>
              </div>

              <div className="relative z-10 pt-4 border-t border-white/10">
                <span className="text-[10px] text-white/50 uppercase tracking-wider block">Saldo Rengganis Wallet</span>
                <span className="text-3xl font-black text-gold">
                  Rp {(member.balance || 0).toLocaleString('id-ID')}
                </span>
                <div className="flex justify-between items-center mt-6 text-xs text-white/60">
                  <span>ID: RM-{member.id.substr(0, 8).toUpperCase()}</span>
                  <span>{member.phone}</span>
                </div>
              </div>
            </div>

            {/* Wallet Top-Up Panel */}
            <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-sm">
              <h4 className="font-serif font-bold text-primaryHover text-base mb-2">Top-Up Rengganis Wallet</h4>
              <p className="text-xs text-gray-500 font-light mb-4">Pilih nominal instan atau masukkan nilai kustom di bawah ini untuk mengisi dompet digital.</p>
              
              <div className="grid grid-cols-2 gap-2 mb-4">
                {[20000, 50000, 100000, 200000].map((preset) => (
                  <button
                    key={preset}
                    onClick={() => setTopupAmount(String(preset))}
                    className={`py-2.5 rounded-xl border text-xs font-bold transition-all ${
                      topupAmount === String(preset)
                        ? 'bg-primary text-white border-primary shadow-sm'
                        : 'border-gray-200 text-primary bg-white hover:bg-primary/5 hover:border-primary/30'
                    }`}
                  >
                    Rp {preset.toLocaleString('id-ID')}
                  </button>
                ))}
              </div>

              <div className="space-y-3">
                <div className="flex gap-2">
                  <div className="relative flex-1 flex items-center">
                    <span className="absolute left-3 text-xs font-bold text-gray-400">Rp</span>
                    <input
                      type="number"
                      placeholder="Contoh: 75000"
                      value={topupAmount}
                      onChange={(e) => setTopupAmount(e.target.value)}
                      className="w-full pl-8 pr-3 py-2.5 rounded-xl border bg-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent border-gray-200 text-xs font-bold"
                    />
                  </div>
                  <button
                    onClick={handleTopupSubmit}
                    className="bg-primary hover:bg-primaryHover text-white font-bold text-xs px-5 py-2.5 rounded-xl transition-all shadow-md shadow-primary/10"
                  >
                    Top-Up
                  </button>
                </div>
              </div>
            </div>

            {/* Active Member Benefits Card */}
            <div className="bg-gradient-to-br from-gold/5 to-amber-500/10 border border-gold/20 rounded-3xl p-6 shadow-sm">
              <h4 className="font-serif font-bold text-amber-900 text-sm mb-2 flex items-center gap-1.5">
                ✨ Keuntungan Member Aktif
              </h4>
              <ul className="text-xs text-amber-800 space-y-2.5 leading-relaxed font-medium">
                <li className="flex items-start gap-1.5">
                  <span>✓</span>
                  <span>Kemudahan checkout tanpa repot scan QRIS manual di setiap order.</span>
                </li>
                {shippingConfig.type !== 'none' ? (
                  <li className="flex items-start gap-1.5 p-2 bg-amber-500/10 rounded-xl border border-gold/30">
                    <span>🛵</span>
                    <span>
                      <strong>Diskon Ongkir Aktif:</strong> Potongan{' '}
                      {shippingConfig.type === 'percentage'
                        ? `${shippingConfig.value}%`
                        : `Rp ${shippingConfig.value.toLocaleString('id-ID')}`}{' '}
                      untuk pesanan dengan minimal belanja Rp {shippingConfig.minPurchase?.toLocaleString('id-ID') || 0}.
                    </span>
                  </li>
                ) : (
                  <li className="flex items-start gap-1.5 text-gray-500 font-light">
                    <span>🛵</span>
                    <span>Diskon ongkir khusus wallet sedang dinonaktifkan oleh toko saat ini.</span>
                  </li>
                )}
              </ul>
            </div>
          </div>

          {/* RIGHT SIDE: Tabs + Content */}
          <div className="space-y-6 lg:col-span-2">
            {/* Tab Switcher */}
            <div className="flex items-center gap-0 bg-gray-100 rounded-2xl p-1 mb-2">
              <button
                onClick={() => setActiveTab('orders')}
                className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all ${activeTab === 'orders' ? 'bg-white text-primary shadow-sm' : 'text-gray-500'}`}
              >
                📦 Riwayat Pesanan
              </button>
              <button
                onClick={() => setActiveTab('wallet')}
                className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all ${activeTab === 'wallet' ? 'bg-white text-primary shadow-sm' : 'text-gray-500'}`}
              >
                💳 Riwayat Wallet
              </button>
            </div>

            {activeTab === 'wallet' ? (
              /* WALLET HISTORY TAB */
              <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
                <div className="p-5 border-b border-gray-100">
                  <h2 className="font-serif font-bold text-lg text-primaryHover">Riwayat Transaksi Wallet</h2>
                  <p className="text-xs text-gray-500 font-light mt-0.5">Semua aktivitas top-up, pembelian, dan koreksi saldo Anda.</p>
                </div>
                {walletHistory.length === 0 ? (
                  <div className="p-12 text-center">
                    <p className="text-gray-400 text-sm font-light">Belum ada riwayat transaksi wallet.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {walletHistory.map((tx) => (
                      <div key={tx.id} className="flex items-center justify-between p-4 hover:bg-gray-50/50 transition-colors">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg ${
                            tx.type === 'topup' ? 'bg-emerald-50' : tx.type === 'purchase' ? 'bg-blue-50' : 'bg-red-50'
                          }`}>
                            {tx.type === 'topup' ? '💰' : tx.type === 'purchase' ? '🛒' : '➖'}
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-gray-800">
                              {tx.type === 'topup' ? 'Top-Up Saldo' : tx.type === 'purchase' ? 'Pembelian' : 'Koreksi Saldo'}
                              {tx.status === 'pending' && (
                                <span className="ml-2 text-[9px] bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full font-bold">
                                  Menunggu Konfirmasi
                                </span>
                              )}
                              {tx.status === 'cancelled' && (
                                <span className="ml-2 text-[9px] bg-red-50 text-red-700 border border-red-200 px-2 py-0.5 rounded-full font-bold">
                                  Ditolak
                                </span>
                              )}
                            </p>
                            <p className="text-[11px] text-gray-400 font-light">{tx.note}</p>
                            <p className="text-[10px] text-gray-400 mt-0.5">
                              {new Date(tx.timestamp).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })} WIB
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className={`text-sm font-bold ${
                            tx.amount >= 0 ? 'text-emerald-600' : 'text-red-500'
                          }`}>
                            {tx.amount >= 0 ? '+' : ''}Rp {Math.abs(tx.amount).toLocaleString('id-ID')}
                          </p>
                          {tx.status === 'success' && (
                            <p className="text-[10px] text-gray-400 font-medium">
                              Saldo: Rp {tx.balanceAfter.toLocaleString('id-ID')}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
            /* ORDERS HISTORY TAB */
            <>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h1 className="text-2xl font-serif font-bold text-primaryHover">Riwayat Pemesanan</h1>
                <p className="text-xs text-gray-500 font-light mt-0.5">Daftar transaksi Anda menggunakan nomor {member.phone}</p>
              </div>
              <Link href="/">
                <Button variant="outline" className="text-xs py-2 px-4 rounded-lg font-bold">Pesan Baru</Button>
              </Link>
            </div>

            {orders.length === 0 ? (
              <div className="bg-white rounded-3xl p-12 text-center border border-gray-100 shadow-sm">
                <p className="text-gray-500 mb-6 font-light">Anda belum pernah melakukan pemesanan.</p>
                <Link href="/">
                  <Button variant="primary">Pesan Dawet Sekarang</Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-6">
                {orders.map((order) => (
                  <div
                    key={order.id}
                    className="bg-white rounded-3xl p-5 border border-gray-100 shadow-sm relative overflow-hidden transition-all hover:shadow-md"
                  >
                    {/* Status indicator line on the left */}
                    <div className={`absolute left-0 top-0 bottom-0 w-2.5 ${
                      order.orderStatus === 'selesai' ? 'bg-primary' : 'bg-gold'
                    }`}></div>

                    <div className="pl-4">
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4 pb-4 border-b border-gray-100">
                        <div>
                          <p className="text-[10px] text-gray-400">Order ID & Tanggal</p>
                          <h3 className="font-bold text-sm text-primary">{order.orderNumber}</h3>
                          <p className="text-[11px] text-gray-500 mt-0.5">{new Date(order.createdAt).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })} WIB</p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {getStatusBadge(order.orderStatus)}
                          <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                            order.paymentStatus === 'paid' ? 'bg-green-50 text-green-700 border-green-100' : 'bg-amber-50 text-amber-700 border-amber-100'
                          }`}>
                            {order.paymentStatus === 'paid' ? 'Lunas' : 'Belum Bayar'}
                          </span>
                          <span className="text-[10px] bg-gray-100 border text-gray-600 px-2 py-0.5 rounded-full font-bold">
                            💳 {order.paymentMethod === 'wallet' ? 'Wallet' : 'QRIS'}
                          </span>
                        </div>
                      </div>

                      <div className="mb-4">
                        <p className="text-[10px] text-gray-400 uppercase tracking-wider mb-2 font-bold">Item yang Dipesan</p>
                        {order.items.map((item, idx) => (
                          <div key={idx} className="flex justify-between items-center mb-1.5 text-xs font-semibold">
                            <p className="text-foreground">
                              {item.productName}{' '}
                              <span className="text-gray-400 font-light">x{item.quantity}</span>
                              {item.freeQuantity && item.freeQuantity > 0 ? (
                                <span className="text-[10px] bg-emerald-50 text-emerald-800 border border-emerald-100 px-1.5 py-0.5 rounded ml-1 font-bold">
                                  + {item.freeQuantity} Free
                                </span>
                              ) : null}
                            </p>
                            <p className="text-foreground">Rp {item.subtotal.toLocaleString('id-ID')}</p>
                          </div>
                        ))}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-gray-100 text-xs">
                        <div>
                          <p className="text-[10px] text-gray-400">Detail Pengiriman</p>
                          <p className="font-semibold mt-1 text-gray-700 capitalize">Metode: {order.fulfillmentType}</p>
                          {order.fulfillmentType === 'delivery' && (
                            <p className="text-[11px] text-gray-500 font-light mt-0.5 leading-relaxed">{order.deliveryAddress}</p>
                          )}
                        </div>
                        <div className="flex flex-col items-end gap-3 justify-end">
                          <div className="text-right">
                            <p className="text-[10px] text-gray-400">Total Pembayaran</p>
                            <p className="font-black text-base text-goldHover">Rp {order.totalAmount.toLocaleString('id-ID')}</p>
                          </div>
                          <a
                            href={`/order/invoice/${order.id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="bg-gold/10 hover:bg-gold/20 text-primaryHover border border-gold/30 font-bold text-xs py-1.5 px-3 rounded-xl transition-all flex items-center gap-1 shadow-sm"
                          >
                            🖨️ Cetak Nota Resmi
                          </a>
                        </div>
                      </div>

                    </div>
                  </div>
                ))}
              </div>
            )}
            </>
            )}
          </div>

        </div>
      </section>
    </main>
  );
}
