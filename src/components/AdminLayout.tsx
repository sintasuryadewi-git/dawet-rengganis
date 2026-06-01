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
            <span className="font-serif italic text-gold text-sm">Dashboard Pengelola</span>
            <h2 className="text-2xl font-serif font-bold text-white mt-1">{logoText}</h2>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const isActive = pathname === item.path;
              return (
                <Link key={item.path} href={item.path}>
                  <div className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all cursor-pointer ${
                    isActive 
                      ? 'bg-[#0c4e40] text-white border-l-4 border-gold shadow-md' 
                      : 'hover:bg-primaryHover text-white/80 hover:text-white'
                  }`}>
                    <span>{item.icon}</span>
                    <span>{item.name}</span>
                  </div>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="relative z-10 mt-8 pt-6 border-t border-white/10 space-y-3">
          <Link href="/">
            <div className="flex items-center gap-3 px-4 py-2 text-xs text-white/70 hover:text-white transition-colors cursor-pointer font-medium">
              <span>🌐</span>
              <span>Website Customer</span>
            </div>
          </Link>
          <button 
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 text-sm font-semibold bg-red-800/40 text-red-100 hover:bg-red-800 hover:text-white rounded-xl transition-all"
          >
            <span>🚪</span>
            <span>Keluar Admin</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 p-6 md:p-10 overflow-y-auto max-w-6xl mx-auto w-full">
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-serif font-bold text-primaryHover">{title}</h1>
            <p className="text-sm text-gray-500 font-light mt-1">Kelola operasional dan kembangkan Dawet Rengganis.</p>
          </div>
          <div className="bg-white border border-gray-100 px-4 py-2 rounded-xl flex items-center gap-3 shadow-sm self-start">
            <div className="w-2.5 h-2.5 rounded-full bg-green-500 animate-ping"></div>
            <span className="text-xs font-semibold text-gray-700">Sistem Online (Simulasi)</span>
          </div>
        </header>

        {children}
      </main>
    </div>
  );
};
