import React from 'react';
import { AffiliateProfile } from './types';
import { User, Send } from './ui-exports';

interface AffiliateHeaderStripProps {
  profile: AffiliateProfile;
  onLogout: () => void;
}

export default function AffiliateHeaderStrip({ profile, onLogout }: AffiliateHeaderStripProps) {
  const activeDate = profile.activeSince ? new Date(profile.activeSince) : new Date();
  const formattedDate = activeDate.toLocaleDateString('id-ID', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <header className="w-full bg-white rounded-2xl p-5 md:p-6 border border-gray-100 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-5 relative overflow-hidden transition-all duration-300 hover:shadow-md">
      {/* Background soft glow */}
      <div className="absolute right-0 top-0 w-32 h-32 bg-emerald-50 rounded-full blur-3xl opacity-60 pointer-events-none" />
      
      <div className="flex items-center gap-4 z-10">
        <div className="w-14 h-14 bg-gradient-to-br from-primary to-primaryHover text-white rounded-xl flex items-center justify-center text-2xl font-serif font-bold shadow-md shadow-primary/20 shrink-0 transform transition-transform duration-300 hover:rotate-3">
          {profile.name ? profile.name.charAt(0).toUpperCase() : 'A'}
        </div>
        <div className="space-y-1">
          <div className="flex items-center flex-wrap gap-2.5">
            <h1 className="text-xl md:text-2xl font-serif font-bold text-[#04342C]">
              {profile.name}
            </h1>
            <span className="text-[10px] font-bold tracking-wider uppercase px-2.5 py-0.5 rounded-full bg-emerald-50 text-primary border border-emerald-100 flex items-center gap-1 animate-pulse">
              ● Aktif
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500 font-light">
            <span className="flex items-center gap-1">
              <User className="w-3.5 h-3.5 text-gray-400" />
              Kode: <strong className="font-mono text-primary font-bold">{profile.code}</strong>
            </span>
            <span className="hidden md:inline text-gray-300">|</span>
            <span>Mulai bergabung: {formattedDate}</span>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 z-10">
        <button
          onClick={() => {
            const el = document.getElementById('riwayat-ledger-section');
            if (el) {
              el.scrollIntoView({ behavior: 'smooth' });
            }
          }}
          className="flex-1 md:flex-initial inline-flex items-center justify-center gap-2 bg-[#F3C477]/10 hover:bg-[#F3C477]/20 active:scale-[0.98] text-[#04342C] text-xs font-bold px-4 py-3 rounded-xl border border-[#F3C477]/30 transition-all duration-200"
        >
          📋 Riwayat Pencairan Dana
        </button>

        <a
          href="https://chat.whatsapp.com/K7lXv2N6Y5oEaDawetRengganis"
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 md:flex-initial inline-flex items-center justify-center gap-2 bg-[#04342C] hover:bg-[#03251F] active:scale-[0.98] text-[#F3C477] text-xs font-bold px-4 py-3 rounded-xl border border-[#F3C477]/20 shadow-md shadow-primary/10 transition-all duration-200 group"
        >
          <Send className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          <span>Grup Pembimbingan WA</span>
        </a>
        
        <button
          onClick={onLogout}
          className="flex-1 md:flex-initial inline-flex items-center justify-center text-xs font-bold text-gray-500 hover:text-red-600 bg-gray-50 hover:bg-red-50 px-4 py-3 rounded-xl border border-gray-200 hover:border-red-100 transition-all duration-200"
        >
          Keluar Sesi
        </button>
      </div>
    </header>
  );
}
