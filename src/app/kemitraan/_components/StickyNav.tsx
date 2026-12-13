'use client';

import { useEffect, useState } from 'react';
import { C } from './theme';
import { track } from './track';

const LINKS = [
  { id: 'model', label: 'Model' },
  { id: 'produk', label: 'Produk' },
  { id: 'sistem', label: 'Sistem Mitra' },
  { id: 'simulasi', label: 'Simulasi' },
  { id: 'cara-kerja', label: 'Cara Kerja' },
  { id: 'tanya', label: 'FAQ' },
];

/** Navigasi lengket dengan penanda section aktif. Muncul setelah melewati hero. */
export default function StickyNav() {
  const [show, setShow] = useState(false);
  const [aktif, setAktif] = useState('');

  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 520);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    const io = new IntersectionObserver(
      (entries) => {
        const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (vis) setAktif(vis.target.id);
      },
      { rootMargin: '-45% 0px -50% 0px', threshold: [0, 0.2, 0.6] }
    );
    LINKS.forEach((l) => { const el = document.getElementById(l.id); if (el) io.observe(el); });

    return () => { window.removeEventListener('scroll', onScroll); io.disconnect(); };
  }, []);

  return (
    <nav
      aria-label="Navigasi halaman kemitraan"
      className={`hidden lg:block fixed top-0 inset-x-0 z-40 transition-all duration-300 ${show ? 'translate-y-0 opacity-100' : '-translate-y-full opacity-0'}`}
      style={{ background: `${C.ivory}F2`, borderBottom: `1px solid ${C.taupe}44`, backdropFilter: 'blur(8px)' }}
    >
      <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
        <span className="font-serif text-lg" style={{ color: C.forest }}>Dawet Rengganis</span>
        <div className="flex items-center gap-1">
          {LINKS.map((l) => (
            <a key={l.id} href={`#${l.id}`}
              className="px-3 py-2 text-[13px] rounded-full transition-colors"
              style={aktif === l.id
                ? { color: C.forest, fontWeight: 700, background: `${C.gold}2E` }
                : { color: C.muted }}>
              {l.label}
            </a>
          ))}
          <a href="#daftar" onClick={() => track('partnership_nav_cta_click')}
            className="ml-2 px-5 py-2.5 rounded-full text-[13px] font-bold"
            style={{ background: C.forest, color: C.ivory }}>
            Gabung
          </a>
        </div>
      </div>
    </nav>
  );
}
