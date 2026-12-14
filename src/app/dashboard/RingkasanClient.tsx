'use client';
import { AdminLayout } from '@/components/AdminLayout';
import { useEffect, useState } from 'react';
import type { BerandaOwner } from '@/lib/dashboard-ringkasan';
import { rp } from '@/lib/mitra-bisnis';
import { db, Order, Member, Product } from '@/lib/db';
import Link from 'next/link';

export default function RingkasanClient({ beranda }: { beranda: BerandaOwner }) {
  const [stats, setStats] = useState({
    revenue: 0,
    ordersCount: 0,
    membersCount: 0,
    productsCount: 0
  });
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);

  useEffect(() => {
    const loadData = async () => {
      const orders = await db.getOrders();
      const members = await db.getMembers();
      const products = await db.getProducts();

      // calculate revenue from paid orders
      const paidRevenue = orders
        .filter(o => o.paymentStatus === 'paid')
        .reduce((sum, o) => sum + o.totalAmount, 0);

      setStats({
        revenue: paidRevenue,
        ordersCount: orders.length,
        membersCount: members.length,
        productsCount: products.length
      });

      // get last 5 orders
      const sorted = [...orders].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setRecentOrders(sorted.slice(0, 5));
    };
    loadData();
  }, []);

  return (
    <AdminLayout title="Ringkasan Bisnis">
      {/* ---- PERLU PERHATIANMU ---- */}
      <section className="mb-10">
        <h2 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-3">
          Perlu perhatianmu
        </h2>
        {beranda.perhatian.length === 0 ? (
          <div className="bg-white rounded-3xl p-6.5 border border-gray-150 shadow-sm">
            <p className="text-sm text-gray-600">
              Tidak ada antrean yang menunggu. Semua top-up terverifikasi, tidak ada klaim
              menggantung, dan semua pesanan mitra sudah jalan.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {beranda.perhatian.map((p) => (
              <Link key={p.label} href={p.tautan}
                className={`block rounded-3xl p-5 border shadow-sm transition-colors ${
                  p.mendesak
                    ? 'bg-[#FBE9E3] border-[#E7BCA8] hover:bg-[#F7DFD6]'
                    : 'bg-white border-gray-150 hover:bg-gray-50'}`}>
                <div className="flex items-baseline justify-between gap-3">
                  <p className={`text-sm font-bold ${p.mendesak ? 'text-[#8A3F10]' : 'text-gray-500'}`}>
                    {p.label}
                  </p>
                  <span className={`text-2xl font-extrabold ${p.mendesak ? 'text-[#9A3B28]' : 'text-[#04342C]'}`}>
                    {p.jumlah}
                  </span>
                </div>
                <p className={`text-xs mt-1 ${p.mendesak ? 'text-[#8A3F10]' : 'text-gray-500'}`}>
                  {p.keterangan}
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* ---- KEMITRAAN BULAN INI ---- */}
      <section className="mb-10">
        <div className="flex items-baseline justify-between gap-3 mb-3">
          <h2 className="text-sm font-bold text-gray-400 uppercase tracking-wider">
            Kemitraan &middot; {beranda.labelPeriode}
          </h2>
          <Link href="/dashboard/mitra-ringkasan" className="text-xs font-bold text-[#04342C] underline">
            Rekap lengkap
          </Link>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            ['Nilai pesanan mitra', rp(beranda.kemitraan.penjualan.nilai),
              `${beranda.kemitraan.penjualan.pesanan} pesanan`],
            ['Botol terkirim', beranda.kemitraan.penjualan.botol.toLocaleString('id-ID'),
              `${beranda.kemitraan.penjualan.mitraBertransaksi} mitra bertransaksi`],
            ['Saldo beredar', rp(beranda.kemitraan.saldo.saldoBeredar),
              'Titipan mitra, semua periode'],
            ['Mitra masih memesan', String(beranda.kemitraan.mitra.aktif),
              `${beranda.kemitraan.mitra.nonaktif} berhenti memesan`],
          ].map(([label, nilai, catatan]) => (
            <div key={label} className="bg-white rounded-3xl p-5 border border-gray-150 shadow-sm">
              <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">{label}</p>
              <h3 className="text-xl font-extrabold text-[#04342C] mt-1.5 leading-tight">{nilai}</h3>
              <p className="text-xs text-gray-500 mt-1">{catatan}</p>
            </div>
          ))}
        </div>
      </section>

      <h2 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-3">
        Penjualan langsung &middot; sepanjang waktu
      </h2>
      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
        <div className="bg-white rounded-3xl p-6.5 border border-gray-150 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-sm font-bold text-gray-400 uppercase tracking-wider">Total Omset (Lunas)</p>
            <h3 className="text-3xl font-extrabold text-[#04342C] mt-1.5">Rp {stats.revenue.toLocaleString('id-ID')}</h3>
          </div>
          <span className="text-3xl bg-primary/10 p-3.5 rounded-2xl">💰</span>
        </div>

        <div className="bg-white rounded-3xl p-6.5 border border-gray-150 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-sm font-bold text-gray-400 uppercase tracking-wider">Total Pesanan</p>
            <h3 className="text-3xl font-extrabold text-[#04342C] mt-1.5">{stats.ordersCount} Transaksi</h3>
          </div>
          <span className="text-3xl bg-primary/10 p-3.5 rounded-2xl">📦</span>
        </div>

        <div className="bg-white rounded-3xl p-6.5 border border-gray-150 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-sm font-bold text-gray-400 uppercase tracking-wider">Database Member</p>
            <h3 className="text-3xl font-extrabold text-[#04342C] mt-1.5">{stats.membersCount} Anggota</h3>
          </div>
          <span className="text-3xl bg-primary/10 p-3.5 rounded-2xl">👥</span>
        </div>

        <div className="bg-white rounded-3xl p-6.5 border border-gray-150 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-sm font-bold text-gray-400 uppercase tracking-wider">Menu Aktif</p>
            <h3 className="text-3xl font-extrabold text-[#04342C] mt-1.5">{stats.productsCount} Varian</h3>
          </div>
          <span className="text-3xl bg-primary/10 p-3.5 rounded-2xl">🥤</span>
        </div>
      </div>

      {/* Main Grid: Recent Orders & Quick Links */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Recent Orders */}
        <div className="lg:col-span-2 bg-white rounded-3xl p-6 border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-6 pb-4 border-b border-gray-100">
            <h3 className="text-lg font-serif font-bold text-primaryHover">Pesanan Terbaru</h3>
            <Link href="/dashboard/orders">
              <span className="text-xs font-semibold text-primary hover:underline cursor-pointer">Lihat Semua</span>
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <p className="text-center py-10 text-gray-400 font-light text-sm">Belum ada transaksi masuk.</p>
          ) : (
            <div className="divide-y divide-gray-100">
              {recentOrders.map((order) => (
                <div key={order.id} className="py-4 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-primary">{order.orderNumber}</span>
                      <span className="text-xs text-gray-400">({order.customerName})</span>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      {order.items.map(i => `${i.productName} (x${i.quantity})`).join(', ')}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-sm text-goldHover">Rp {order.totalAmount.toLocaleString('id-ID')}</p>
                    <span className={`inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      order.orderStatus === 'selesai' 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-amber-100 text-amber-800'
                    }`}>
                      {order.orderStatus}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick Menu Management & Info */}
        <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-lg font-serif font-bold text-primaryHover mb-4">Akses Cepat Pengelola</h3>
            <p className="text-xs text-gray-500 font-light mb-6">Kelola konten dan fitur aplikasi Anda dengan satu klik.</p>
            
            <div className="space-y-3">
              <Link href="/dashboard/orders">
                <div className="bg-gray-50 hover:bg-gold/10 p-3 rounded-2xl border border-gray-100 flex items-center gap-3 transition-colors cursor-pointer text-sm font-medium">
                  <span>🛎️</span>
                  <div className="flex-1">
                    <p className="text-primary">Proses Pesanan Baru</p>
                    <p className="text-[10px] text-gray-400">Update status, lacak, & kirim WA</p>
                  </div>
                </div>
              </Link>
              
              <Link href="/dashboard/products">
                <div className="bg-gray-50 hover:bg-gold/10 p-3 rounded-2xl border border-gray-100 flex items-center gap-3 transition-colors cursor-pointer text-sm font-medium">
                  <span>✏️</span>
                  <div className="flex-1">
                    <p className="text-primary">Tambah / Edit Produk</p>
                    <p className="text-[10px] text-gray-400">Ubah harga, deskripsi, & ketersediaan</p>
                  </div>
                </div>
              </Link>

              <Link href="/dashboard/settings">
                <div className="bg-gray-50 hover:bg-gold/10 p-3 rounded-2xl border border-gray-100 flex items-center gap-3 transition-colors cursor-pointer text-sm font-medium">
                  <span>⚙️</span>
                  <div className="flex-1">
                    <p className="text-primary">Pengaturan Ongkos Kirim</p>
                    <p className="text-[10px] text-gray-400">Kelola zona & tarif pengiriman</p>
                  </div>
                </div>
              </Link>
            </div>
          </div>

          <div className="mt-8 bg-primary/5 p-4 rounded-2xl border border-primary/10 text-xs text-primaryHover text-center">
            <strong>Dawet Rengganis v1.0</strong><br/>
            Sistem pengelola berbasis data simulasi lokal.
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
