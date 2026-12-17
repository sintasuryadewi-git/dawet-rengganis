'use client';
import React, { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { db } from '@/lib/db';
import { getSupabaseBrowser } from '@/lib/supabaseBrowser';
import Link from 'next/link';

interface AdminLayoutProps {
  children: React.ReactNode;
  title: string;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({ children, title }) => {
  const router = useRouter();
  const pathname = usePathname();
  const [logoText, setLogoText] = useState('Rengganis');
  const [peran, setPeran] = useState<string | null>(null);
  const [email, setEmail] = useState('');

  // Hak akses sudah diperiksa di server sebelum halaman ini dikirim, jadi
  // di sini tidak ada lagi gerbang kedua. Peran hanya dipakai untuk
  // menyembunyikan menu yang pasti berujung "Akses ditolak".
  useEffect(() => {
    try {
      const brand = db.getBranding();
      if (brand && brand.logoText) setLogoText(brand.logoText);
    } catch (err) {
      console.error('Gagal mengambil data branding', err);
    }
    fetch('/api/hr/me')
      .then((r) => r.json())
      .then((j) => { if (j.success) { setPeran(j.peran ?? null); setEmail(j.email ?? ''); } })
      .catch(() => {});
  }, []);

  const handleLogout = async () => {
    try { await getSupabaseBrowser().auth.signOut(); } catch { /* sesi sudah habis */ }
    router.push('/hr/login');
  };

  const navItems = [
    { name: 'Ringkasan', path: '/dashboard', icon: '📊', izin: ['owner', 'admin'] },
    { name: 'Visitor Analytics', path: '/dashboard/analytics', icon: '📈', izin: ['owner', 'admin'] },
    { name: 'AI Canvassing', path: '/dashboard/canvassing', icon: '🎯', izin: ['owner', 'admin'] },
    { name: 'Daftar Pesanan', path: '/dashboard/orders', icon: '🛍️', izin: ['owner', 'admin'] },
    { name: 'Kelola Afiliasi', path: '/dashboard/affiliate', icon: '💸', izin: ['owner', 'admin'] },
    { name: 'Loyalty Stempel', path: '/dashboard/stempel', icon: '🏵️', izin: ['owner', 'admin'] },
    { name: 'Database Member', path: '/dashboard/members', icon: '👥', izin: ['owner', 'admin'] },
    { name: 'Katalog Produk', path: '/dashboard/products', icon: '🥤', izin: ['owner', 'admin'] },
    { name: 'Manajemen Promo', path: '/dashboard/promo', icon: '🎟️', izin: ['owner', 'admin'] },
    { name: 'Biaya Pengiriman', path: '/dashboard/settings', icon: '🚚', izin: ['owner', 'admin'] },
    { name: 'Media & Branding', path: '/dashboard/branding', icon: '🎨', izin: ['owner', 'admin'] },
    { name: 'Pendaftar Mitra', path: '/dashboard/mitra', icon: '🤝', izin: ['owner', 'admin'] },
    { name: 'Pesanan & Top-Up Mitra', path: '/dashboard/mitra-pesanan', icon: '📦', izin: ['owner', 'admin', 'manager'] },
    { name: 'Mitra per Wilayah', path: '/dashboard/mitra-wilayah', icon: '🗺️', izin: ['owner', 'admin', 'manager'] },
    { name: 'Ringkasan Kemitraan', path: '/dashboard/mitra-ringkasan', icon: '📑', izin: ['owner', 'admin', 'manager'] },
    { name: 'Materi & Event Mitra', path: '/dashboard/mitra-materi', icon: '🎬', izin: ['owner', 'admin', 'manager'] },
    { name: 'Kelola Karyawan', path: '/dashboard/karyawan', icon: '🧑‍🍳', izin: ['owner', 'admin'] },
    { name: 'Jadwal Shift', path: '/dashboard/jadwal', icon: '🗓️', izin: ['owner', 'admin'] },
    { name: 'Payroll (SIAP)', path: '/dashboard/payroll', icon: '💵', izin: ['owner', 'admin'] },
    { name: 'Validasi SOP', path: '/dashboard/validasi', icon: '✅', izin: ['owner', 'admin', 'manager'] },
    { name: 'Pengajuan Izin & Cuti', path: '/dashboard/izin', icon: '📝', izin: ['owner', 'admin', 'manager'] },
    { name: 'Koreksi Absensi', path: '/dashboard/absensi', icon: '🕗', izin: ['owner', 'admin'] },
    { name: 'Pengaturan HR', path: '/dashboard/pengaturan-hr', icon: '⚙️', izin: ['owner', 'admin'] },
  ];

  // Sebelum perannya terbaca, seluruh menu ditampilkan: menyembunyikan
  // dulu lalu memunculkan membuat daftar melompat di depan mata.
  const menu = peran
    ? navItems.filter((i) => !i.izin || i.izin.includes(peran))
    : navItems;

  return (
    <div className="min-h-screen bg-white flex flex-col md:flex-row">
      {/* Sidebar Navigation */}
      <aside className="w-full md:w-64 bg-primary text-white flex flex-col justify-between p-6 shadow-lg relative shrink-0">
        <div className="absolute inset-0 opacity-5 bg-[url('https://www.transparenttextures.com/patterns/batik-subtle.png')] pointer-events-none"></div>
        
        <div className="relative z-10">
          <div className="mb-8 text-center md:text-left">
            <span className="font-serif italic text-gold text-base">Dashboard Pengelola</span>
            <h2 className="text-3xl font-serif font-extrabold text-white mt-1.5">{logoText}</h2>
            {email && (
              <p className="text-[11px] text-white/60 mt-2 break-all">
                {email}{peran ? ` · ${peran}` : ''}
              </p>
            )}
          </div>

          <nav className="space-y-1.5">
            {menu.map((item) => {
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
