'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Scroll reveal halus tanpa library animasi.
 * - Menghormati prefers-reduced-motion (langsung tampil, tanpa gerak).
 * - Ada failsafe: konten tidak pernah tersangkut dalam keadaan tak terlihat,
 *   walau IntersectionObserver gagal/tidak sempat memicu.
 */
export default function Reveal({
  children, delay = 0, className = '',
}: { children: React.ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  const [instant, setInstant] = useState(false);

  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce || typeof IntersectionObserver === 'undefined') {
      setInstant(true);
      setShown(true);
      return;
    }

    const el = ref.current;
    if (!el) {
      setShown(true);
      return;
    }

    const io = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { setShown(true); io.disconnect(); } },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.05 }
    );
    io.observe(el);

    const failsafe = setTimeout(() => { setShown(true); io.disconnect(); }, 1200);

    return () => { clearTimeout(failsafe); io.disconnect(); };
  }, []);

  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: shown ? 1 : 0,
        transform: shown || instant ? 'none' : 'translateY(18px)',
        transition: instant ? 'none' : `opacity .6s ease ${delay}ms, transform .6s cubic-bezier(.22,1,.36,1) ${delay}ms`,
      }}
    >
      {children}
    </div>
  );
}
