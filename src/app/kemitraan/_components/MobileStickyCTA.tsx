'use client';

import { useEffect, useState } from 'react';
import { C, rp, BIAYA_AKTIVASI } from './theme';
import { track } from './track';

/**
 * Sticky CTA mobile. Otomatis bersembunyi saat section pendaftaran terlihat,
 * supaya tidak menutupi form maupun footer.
 */
export default function MobileStickyCTA() {
  const [hidden, setHidden] = useState(true);

  useEffect(() => {
    const form = document.getElementById('daftar');
    if (!form) { setHidden(false); return; }

    const io = new IntersectionObserver(
      ([entry]) => setHidden(entry.isIntersecting),
      { rootMargin: '0px 0px -40% 0px' }
    );
    io.observe(form);
    setHidden(false);

    return () => io.disconnect();
  }, []);

  return (
    <div
      className={`lg:hidden fixed inset-x-0 bottom-0 z-40 px-4 pb-4 pt-3 transition-transform duration-300 ${
        hidden ? 'translate-y-full' : 'translate-y-0'
      }`}
      style={{ background: `linear-gradient(to top, ${C.ivory}, ${C.ivory}EE 70%, transparent)` }}
    >
      <a
        href="#daftar"
        onClick={() => track('partnership_sticky_cta_click')}
        className="flex items-center justify-between rounded-full pl-5 pr-2 py-2 shadow-lg"
        style={{ background: C.forest }}
      >
        <span className="text-[13px] font-semibold" style={{ color: C.ivory }}>
          Aktivasi {rp(BIAYA_AKTIVASI)} · jadi saldo
        </span>
        <span className="rounded-full px-5 py-2.5 text-[13px] font-bold text-white" style={{ background: C.gold }}>
          Gabung
        </span>
      </a>
    </div>
  );
}
