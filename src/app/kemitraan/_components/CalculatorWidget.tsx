'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { C, rp, KOMISI_DASAR, KOMISI_TINGKAT_2, AMBANG_BOTOL } from './theme';
import { track } from './track';

/** Angka yang bergerak halus saat nilainya berubah. */
function useTween(value: number, ms = 450): number {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  const raf = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') { setShown(value); return; }
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setShown(value); return; }

    const start = performance.now();
    const a = from.current;
    const b = value;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / ms);
      const eased = 1 - Math.pow(1 - t, 3);
      setShown(Math.round(a + (b - a) * eased));
      if (t < 1) raf.current = requestAnimationFrame(step);
      else from.current = b;
    };
    raf.current = requestAnimationFrame(step);
    return () => { if (raf.current) cancelAnimationFrame(raf.current); };
  }, [value, ms]);

  return shown;
}

/**
 * SECTION 04 — Kalkulator komisi.
 * Memakai komisi dasar untuk semua botol. Tarif borongan TIDAK diterapkan
 * otomatis karena berlaku per pesanan, bukan per akumulasi harian.
 */
export default function CalculatorWidget() {
  const [perHari, setPerHari] = useState(20);
  const [hari, setHari] = useState(22);
  const tracked = useRef(false);

  const { botol, komisi } = useMemo(
    () => ({ botol: perHari * hari, komisi: perHari * hari * KOMISI_DASAR }),
    [perHari, hari]
  );
  const botolAnim = useTween(botol);
  const komisiAnim = useTween(komisi);

  function touch() {
    if (!tracked.current) { tracked.current = true; track('partnership_calculator_interaction'); }
  }

  const slider = 'w-full appearance-none h-1.5 rounded-full outline-none';
  const sliderStyle = { accentColor: C.gold, background: `${C.taupe}55` } as React.CSSProperties;

  return (
    <section className="py-16 sm:py-24" style={{ background: C.sand }}>
      <div className="max-w-4xl mx-auto px-6">
        <h2 className="font-serif text-center leading-tight mb-3" style={{ color: C.forest, fontSize: 'clamp(1.9rem,4vw,3rem)' }}>
          Coba Hitung Potensi Komisimu.
        </h2>
        <p className="text-center text-sm mb-10" style={{ color: C.muted }}>
          Geser dan lihat angkanya bergerak.
        </p>

        <div className="rounded-[2rem] overflow-hidden" style={{ background: C.cream }}>
          {/* Hasil */}
          <div className="px-7 sm:px-10 pt-9 pb-8 text-center" style={{ background: C.forest }}>
            <p className="text-[11px] tracking-[0.25em] uppercase mb-2" style={{ color: C.gold }}>
              Estimasi komisi
            </p>
            <p className="font-serif font-bold tabular-nums leading-none" style={{ color: C.ivory, fontSize: 'clamp(2.6rem,9vw,4.4rem)' }}>
              {rp(komisiAnim)}
            </p>
            <p className="text-sm mt-3" style={{ color: '#F7F3E9CC' }}>
              dari <b className="tabular-nums" style={{ color: C.ivory }}>{botolAnim.toLocaleString('id-ID')}</b> botol terjual
            </p>
          </div>

          {/* Kontrol */}
          <div className="px-7 sm:px-10 py-8 grid sm:grid-cols-2 gap-8">
            <div>
              <label htmlFor="perhari" className="flex justify-between items-baseline text-sm font-semibold mb-3" style={{ color: C.brown }}>
                <span>Botol per hari</span>
                <span className="font-serif text-xl tabular-nums" style={{ color: C.green }}>{perHari}</span>
              </label>
              <input id="perhari" type="range" min={1} max={100} value={perHari} className={slider} style={sliderStyle}
                onChange={(e) => { setPerHari(Number(e.target.value)); touch(); }} />
            </div>
            <div>
              <label htmlFor="harike" className="flex justify-between items-baseline text-sm font-semibold mb-3" style={{ color: C.brown }}>
                <span>Hari aktif jualan</span>
                <span className="font-serif text-xl tabular-nums" style={{ color: C.green }}>{hari}</span>
              </label>
              <input id="harike" type="range" min={1} max={30} value={hari} className={slider} style={sliderStyle}
                onChange={(e) => { setHari(Number(e.target.value)); touch(); }} />
            </div>
          </div>

          <div className="px-7 sm:px-10 pb-8">
            <p className="text-[13px] text-center mb-2" style={{ color: C.brown }}>
              {perHari} botol × {hari} hari × {rp(KOMISI_DASAR)} = <b>{rp(komisi)}</b>
            </p>
            <p className="text-[11.5px] leading-relaxed text-center" style={{ color: C.muted }}>
              Ilustrasi, bukan jaminan pendapatan. Pesanan di atas {AMBANG_BOTOL} botol dihargai {rp(KOMISI_TINGKAT_2)}/botol
              dan tidak dihitung otomatis di sini.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
