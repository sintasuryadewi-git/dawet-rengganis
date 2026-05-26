'use client';
import { Button } from '@/components/Button';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { db, Order, Member } from '@/lib/db';
import Link from 'next/link';

export default function OrderHistoryPage() {
  const router = useRouter();
  const [member, setMember] = useState<Member | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);

  useEffect(() => {
    const active = db.getCurrentMember();
    if (!active) {
      router.push('/membership/login');
      return;
    }
    setMember(active);
    
    // Fetch all orders matching member phone asynchronously
    const loadOrders = async () => {
      const allOrders = await db.getOrders();
      const memberOrders = allOrders.filter(o => o.customerPhone === active.phone);
      // Sort descending by date
      memberOrders.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setOrders(memberOrders);
    };
    loadOrders();
  }, [router]);

  const handleLogout = () => {
    db.setCurrentMember(null);
    router.push('/');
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

      <section className="max-w-4xl mx-auto px-6 py-10">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-serif font-bold text-primaryHover">Riwayat Order</h1>
            <p className="text-sm text-gray-500 font-light mt-1">Daftar semua pesanan Anda yang terdaftar pada nomor {member.phone}</p>
          </div>
          <Link href="/">
            <Button variant="outline" className="text-sm py-2 px-4 rounded-lg">Pesan Baru</Button>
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
                className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm relative overflow-hidden transition-all hover:shadow-md"
              >
                {/* Status indicator line on the left */}
                <div className={`absolute left-0 top-0 bottom-0 w-2 ${
                  order.orderStatus === 'selesai' ? 'bg-primary' : 'bg-gold'
                }`}></div>

                <div className="pl-4">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4 pb-4 border-b border-gray-100">
                    <div>
                      <p className="text-xs text-gray-400">Order ID & Tanggal</p>
                      <h3 className="font-semibold text-primary">{order.orderNumber}</h3>
                      <p className="text-xs text-gray-500 mt-0.5">{new Date(order.createdAt).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })} WIB</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {getStatusBadge(order.orderStatus)}
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                        order.paymentStatus === 'paid' ? 'bg-green-50 text-green-700 border-green-100' : 'bg-amber-50 text-amber-700 border-amber-100'
                      }`}>
                        {order.paymentStatus === 'paid' ? 'Lunas' : 'Belum Bayar'}
                      </span>
                    </div>
                  </div>

                  <div className="mb-4">
                    <p className="text-xs text-gray-400 uppercase tracking-wider mb-2">Item yang Dipesan</p>
                    {order.items.map((item, idx) => (
                      <div key={idx} className="flex justify-between items-center mb-1 text-sm font-medium">
                        <p className="text-foreground">{item.productName} <span className="text-gray-400 font-light">x{item.quantity}</span></p>
                        <p className="text-foreground">Rp {item.subtotal.toLocaleString('id-ID')}</p>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-gray-100 text-sm">
                    <div>
                      <p className="text-xs text-gray-400">Informasi Pengiriman</p>
                      <p className="font-medium mt-1 text-gray-700 capitalize">Metode: {order.fulfillmentType}</p>
                      {order.fulfillmentType === 'delivery' && (
                        <p className="text-xs text-gray-600 font-light mt-0.5">{order.deliveryAddress}</p>
                      )}
                    </div>
                    <div className="text-right md:self-end">
                      <p className="text-xs text-gray-400">Total Pembayaran</p>
                      <p className="font-bold text-lg text-goldHover">Rp {order.totalAmount.toLocaleString('id-ID')}</p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
