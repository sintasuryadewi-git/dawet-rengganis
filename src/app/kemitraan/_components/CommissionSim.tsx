'use client';

import { useMemo, useRef, useState } from 'react';
import { C, rp } from './theme';
import { MODELS, komisiTransaksi } from './business';
import { useModel } from './useModel';
import { track } from './track';

/**
 * SECTION 05 — Simulator komisi.
 * Ambang dihitung PER TRANSAKSI. Dua transaksi 50 botol TIDAK pernah
 * digabung jadi satu transaksi 100 botol.
 */
export default function CommissionSim() {
  const [model, setModel] = useModel();
  const m = MODELS[model];
  const [qty, setQty] = useState(40);
  const [jumlahTrx, setJumlahTrx] = useState(3);
  const touched = useRef(false);

  const hasil = useMemo(() => {
    const per = komisiTransaksi(model, qty);
    return { ...per, total: per.total * jumlahTrx, perTrx: per.total, botolTotal: qty * jumlahTrx };
  }, [model, qty, jumlahTrx]);

  const pctAmbang = Math.min(100, Math.round((qty / m.ambang) * 100));
  const kurang = Math.max(0, m.ambang - qty);

  function touch() { if (!touched.current) { touched.current = true; track('partnership_calculator_interaction'); } }

  return (
    <section id="simulasi" className="py-16 sm:py-24 scroll-mt-16" style={{ background: C.sand }}>
      <div className="max-w-5xl mx-auto px-6">
        <div className="max-w-xl mb-9">
          <p className="text-[11px] tracking-[0.3em] uppercase mb-3" style={{ color: C.green }}>Simulasi</p>
          <h2 className="font-serif leading-tight" style={{ color: C.forest, fontSize: 'clamp(1.9rem,4vw,3rem)' }}>
            Hitung Potensi Komisi dari Transaksimu.
          </h2>
        </div>

        <div className="rounded-[1.75rem] overflow-hidden" style={{ background: C.cream }}>
          {/* Pilih model */}
          <div className="flex gap-2 p-5 pb-0">
            {(['dropshipper', 'stockist'] as const).map((id) => (
              <button key={id} onClick={() => { setModel(id); touch(); }} aria-pressed={id === model}
                className="flex-1 py-3 rounded-xl text-[13px] font-bold transition-colors"
                style={id === model
                  ? { background: C.forest, color: C.ivory }
                  : { background: C.ivory, color: C.brown, border: `1px solid ${C.taupe}55` }}>
                {MODELS[id].label}
              </button>
            ))}
          </div>

          {/* Hasil */}
          <div className="m-5 rounded-2xl px-6 py-7 text-center" style={{ background: C.forest }}>
            <p className="text-[11px] tracking-[0.25em] uppercase mb-2" style={{ color: C.gold }}>Total estimasi komisi</p>
            <p className="font-serif font-bold tabular-nums leading-none" style={{ color: C.ivory, fontSize: 'clamp(2.4rem,8vw,4rem)' }}>
              {rp(hasil.total)}
            </p>
            <p className="text-sm mt-3" style={{ color: '#F7F3E9CC' }}>
              {jumlahTrx} transaksi × {qty} botol = <b style={{ color: C.ivory }}>{hasil.botolTotal.toLocaleString('id-ID')}</b> botol
            </p>
          </div>

          {/* Status ambang */}
          <div className="mx-5 mb-5 rounded-2xl px-5 py-4"
            style={{ background: hasil.memenuhi ? `${C.green}1F` : C.ivory, border: `1px solid ${hasil.memenuhi ? C.green : C.taupe}55` }}>
            <div className="flex justify-between items-baseline mb-2">
              <span className="text-[12.5px] font-semibold" style={{ color: C.brown }}>
                {hasil.memenuhi
                  ? `Memenuhi ambang — tarif ${rp(hasil.rate)}/botol`
                  : `Belum memenuhi ambang — tarif ${rp(hasil.rate)}/botol`}
              </span>
              <span className="text-[12px] tabular-nums" style={{ color: C.muted }}>{qty}/{m.ambang} botol</span>
            </div>
            <div className="h-2 rounded-full overflow-hidden mb-2" style={{ background: `${C.taupe}44` }}>
              <div className="h-full transition-all duration-300"
                style={{ width: `${pctAmbang}%`, background: hasil.memenuhi ? C.green : C.gold }} />
            </div>
            <p className="text-[11.5px] leading-relaxed" style={{ color: C.muted }}>
              {hasil.memenuhi
                ? `Setiap transaksi ${qty} botol mencapai ambang ${m.ambang} botol, jadi dihargai ${rp(m.komisiTinggi)}/botol.`
                : `Tambah ${kurang} botol lagi dalam SATU transaksi untuk naik ke ${rp(m.komisiTinggi)}/botol. Menggabung beberapa transaksi kecil tidak dihitung.`}
            </p>
          </div>

          {/* Kontrol */}
          <div className="px-5 sm:px-7 pb-6 grid sm:grid-cols-2 gap-7">
            <div>
              <label htmlFor="qty" className="flex justify-between items-baseline text-sm font-semibold mb-3" style={{ color: C.brown }}>
                <span>Botol per transaksi</span>
                <span className="font-serif text-xl tabular-nums" style={{ color: C.green }}>{qty}</span>
              </label>
              <input id="qty" type="range" min={1} max={200} value={qty} className="w-full"
                style={{ accentColor: C.gold }}
                onChange={(e) => { setQty(Number(e.target.value)); touch(); }} />
            </div>
            <div>
              <label htmlFor="trx" className="flex justify-between items-baseline text-sm font-semibold mb-3" style={{ color: C.brown }}>
                <span>Jumlah transaksi</span>
                <span className="font-serif text-xl tabular-nums" style={{ color: C.green }}>{jumlahTrx}</span>
              </label>
              <input id="trx" type="range" min={1} max={30} value={jumlahTrx} className="w-full"
                style={{ accentColor: C.gold }}
                onChange={(e) => { setJumlahTrx(Number(e.target.value)); touch(); }} />
            </div>
          </div>

          <div className="px-5 sm:px-7 pb-7">
            <p className="text-[13px] text-center mb-2" style={{ color: C.brown }}>
              {qty} botol × {rp(hasil.rate)} = <b>{rp(hasil.perTrx)}</b> per transaksi × {jumlahTrx} = <b>{rp(hasil.total)}</b>
            </p>
            <p className="text-[11.5px] leading-relaxed text-center" style={{ color: C.muted }}>
              Estimasi, bukan jaminan pendapatan. Ambang {m.ambang} botol berlaku per transaksi dan
              tidak digabung antar transaksi.
              {m.dasarPerluKonfirmasi && ' Komisi dasar Stockist masih menunggu konfirmasi resmi.'}
              {' '}Perhitungan mengasumsikan tarif tinggi berlaku untuk seluruh botol pada transaksi
              yang memenuhi ambang — asumsi ini menunggu konfirmasi.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
