'use client';
import React, { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { db } from '@/lib/db';
import Link from 'next/link';

interface AdminLayoutProps {
  children: React.ReactNode;
  title: string;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({ children, title }) => {
  const router = useRouter();
  const pathname = usePathname();
  const [loading, setLoading] = useState(true);
  const [logoText, setLogoText] = useState('Rengganis');

  useEffect(() => {
    const admin = db.getCurrentAdmin();
    if (!admin) {
      router.push('/dashboard/login');
    } else {
      setLoading(false);
      try {
        const brand = db.getBranding();
        if (brand && brand.logoText) {
          setLogoText(brand.logoText);
        }
      } catch (err) {
        console.error('Gagal mengambil data branding', err);
      }
    }
  }, [router]);

  const handleLogout = () => {
    db.setCurrentAdmin(null);
    router.push('/dashboard/login');
  };

  const navItems = [
    { name: 'Ringkasan', path: '/dashboard', icon: '📊' },
    { name: 'Visitor Analytics', path: '/dashboard/analytics', icon: '📈' },
    { name: 'AI Canvassing', path: '/dashboard/canvassing', icon: '🎯' },
    { name: 'Daftar Pesanan', path: '/dashboard/orders', icon: '🛍️' },
    { name: 'Kelola Afiliasi', path: '/dashboard/affiliate', icon: '💸' },
    { name: 'Loyalty Stempel', path: '/dashboard/stempel', icon: '🏵️' },
    { name: 'Database Member', path: '/dashboard/members', icon: '👥' },
    { name: 'Katalog Produk', path: '/dashboard/products', icon: '🥤' },
    { name: 'Manajemen Promo', path: '/dashboard/promo', icon: '🎟️' },
    { name: 'Biaya Pengiriman', path: '/dashboard/settings', icon: '🚚' },
    { name: 'Media & Branding', path: '/dashboard/branding', icon: '🎨' },
    { name: 'Pendaftar Mitra', path: '/dashboard/mitra', icon: '🤝' },
    { name: 'Pesanan & Top-Up Mitra', path: '/dashboard/mitra-pesanan', icon: '📦' },
    { name: 'Mitra per Wilayah', path: '/dashboard/mitra-wilayah', icon: '🗺️' },
    { name: 'Ringkasan Kemitraan', path: '/dashboard/mitra-ringkasan', icon: '📑' },
    { name: 'Materi & Event Mitra', path: '/dashboard/mitra-materi', icon: '🎬' },
    { name: 'Kelola Karyawan', path: '/dashboard/karyawan', icon: '🧑‍🍳' },
    { name: 'Jadwal Shift', path: '/dashboard/jadwal', icon: '🗓️' },
    { name: 'Payroll (SIAP)', path: '/dashboard/payroll', icon: '💵' },
    { name: 'Validasi SOP', path: '/dashboard/validasi', icon: '✅' },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <p className="text-gray-500 font-light">Memeriksa hak akses admin...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white flex flex-col md:flex-row">
      {/* Sidebar Navigation */}
      <aside className="w-full md:w-64 bg-primary text-white flex flex-col justify-between p-6 shadow-lg relative shrink-0">
        <div className="absolute inset-0 opacity-5 bg-[url('https://www.transparenttextures.com/patterns/batik-subtle.png')] pointer-events-none"></div>
        
        <div className="relative z-10">
          <div className="mb-8 text-center md:text-left">
            <span className="font-serif italic text-gold text-base">Dashboard Pengelola</span>
            <h2 className="text-3xl font-serif font-extrabold text-white mt-1.5">{logoText}</h2>
          </div>

          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const isActive = pathname === item.path;
              return (
                <Link key={item.path} href={item.path}>
                  <div className={`flex items-center gap-3.5 px-4.5 py-3.5 rounded-xl text-base font-bold transition-all cursor-pointer ${
                    isActive 
                      ? 'bg-[#0c4e40] text-white border-l-4 border-gold shadow-md' 
                      : 'hover:bg-primaryHover text-white/90 hover:text-white'
                  }`}>
                    <span className="text-lg">{item.icon}</span>
                    <span>{item.name}</span>
                  </div>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="relative z-10 mt-8 pt-6 border-t border-white/10 space-y-3">
          <Link href="/">
            <div className="flex items-center gap-3 px-4 py-2.5 text-sm text-white/85 hover:text-white transition-colors cursor-pointer font-semibold">
              <span className="text-base">🌐</span>
              <span>Website Customer</span>
            </div>
          </Link>
          <button 
            onClick={handleLogout}
            className="w-full flex items-center gap-3.5 px-4.5 py-3.5 text-base font-bold bg-red-800/45 text-red-100 hover:bg-red-800 hover:text-white rounded-xl transition-all"
          >
            <span className="text-lg">🚪</span>
            <span>Keluar Admin</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 p-6 md:p-8 overflow-y-auto max-w-[1360px] mx-auto w-full">
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8 pb-4 border-b border-gray-100">
          <div>
            <h1 className="text-4xl md:text-5xl font-serif font-black text-[#04342C] tracking-tight">{title}</h1>
            <p className="text-base text-gray-600 font-normal mt-2">Kelola operasional dan kembangkan Dawet Rengganis.</p>
          </div>
          <div className="bg-white border border-gray-150 px-4.5 py-2.5 rounded-xl flex items-center gap-3 shadow-sm self-start md:self-center shrink-0">
            <div className="w-3 h-3 rounded-full bg-green-500 animate-ping"></div>
            <span className="text-sm font-bold text-gray-800">Sistem Online (Simulasi)</span>
          </div>
        </header>

        {children}
      </main>
    </div>
  );
};
