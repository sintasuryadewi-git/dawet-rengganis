'use client';

import { C, rp } from './theme';
import { MODELS, type ModelId } from './business';
import { useModel } from './useModel';
import { track } from './track';

/**
 * SECTION 02 — Pilih model kemitraan.
 * Layout split editorial: daftar model di kiri, panel detail di kanan.
 * Pilihan disimpan dan terbawa sampai ke formulir pendaftaran.
 */
export default function ModelSelector() {
  const [model, setModel] = useModel();
  const m = MODELS[model];

  return (
    <section id="model" className="py-16 sm:py-24 scroll-mt-16" style={{ background: C.cream }}>
      <div className="max-w-6xl mx-auto px-6">
        <div className="max-w-xl mb-10">
          <p className="text-[11px] tracking-[0.3em] uppercase mb-3" style={{ color: C.green }}>Model Kemitraan</p>
          <h2 className="font-serif leading-tight mb-3" style={{ color: C.forest, fontSize: 'clamp(1.9rem,4vw,3rem)' }}>
            Satu Produk. Dua Cara Berbisnis.
          </h2>
          <p className="text-[15px] leading-relaxed" style={{ color: C.muted }}>
            Keduanya menjual produk yang sama. Yang membedakan adalah siapa yang memegang stok —
            dan seberapa cepat kamu mencapai komisi tertinggi.
          </p>
        </div>

        <div className="grid lg:grid-cols-[320px_1fr] gap-5">
          {/* Pemilih */}
          <div className="flex lg:flex-col gap-3">
            {(Object.keys(MODELS) as ModelId[]).map((id) => {
              const opt = MODELS[id];
              const aktif = id === model;
              return (
                <button key={id} onClick={() => { setModel(id); track('partnership_model_select', { model: id }); }}
                  aria-pressed={aktif}
                  className="flex-1 text-left rounded-[1.5rem] p-5 sm:p-6 transition-all duration-200"
                  style={aktif
                    ? { background: C.forest, color: C.ivory }
                    : { background: C.ivory, color: C.brown, border: `1px solid ${C.taupe}55` }}>
                  <span className="block font-serif text-2xl mb-1">{opt.label}</span>
                  <span className="block text-[12.5px] leading-relaxed"
                    style={{ color: aktif ? '#F7F3E9B3' : C.muted }}>
                    {opt.ringkas}
                  </span>
                  <span className="inline-block mt-3 text-[11px] font-bold px-3 py-1.5 rounded-full"
                    style={aktif ? { background: C.gold, color: '#3A2D12' } : { background: C.sand, color: C.forest }}>
                    {rp(opt.komisiTinggi)} mulai {opt.ambang} botol
                  </span>
                </button>
              );
            })}
          </div>

          {/* Panel detail */}
          <div className="rounded-[1.75rem] p-7 sm:p-9" style={{ background: C.ivory, border: `1px solid ${C.taupe}44` }}>
            <h3 className="font-serif text-2xl sm:text-3xl mb-5 max-w-[22ch]" style={{ color: C.forest }}>{m.judul}</h3>

            <div className="grid sm:grid-cols-2 gap-6 mb-7">
              <div>
                <p className="text-[11px] uppercase tracking-wider mb-2.5" style={{ color: C.green }}>Keunggulan</p>
                <ul className="space-y-1.5">
                  {m.keunggulan.map((k) => (
                    <li key={k} className="text-[13.5px] leading-relaxed pl-4 relative" style={{ color: C.brown }}>
                      <span className="absolute left-0 top-[9px] w-1.5 h-1.5 rounded-full" style={{ background: C.gold }} />
                      {k}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider mb-2.5" style={{ color: C.green }}>Tanggung jawabmu</p>
                <ul className="space-y-1.5">
                  {m.tanggungJawab.map((k) => (
                    <li key={k} className="text-[13.5px] leading-relaxed pl-4 relative" style={{ color: C.brown }}>
                      <span className="absolute left-0 top-[9px] w-1.5 h-1.5 rounded-full" style={{ background: C.taupe }} />
                      {k}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Aturan komisi */}
            <div className="rounded-2xl p-5 mb-6" style={{ background: C.sand }}>
              <div className="flex flex-wrap items-end gap-x-8 gap-y-3">
                <div>
                  <p className="text-[11px] uppercase tracking-wider mb-1" style={{ color: C.muted }}>Komisi dasar</p>
                  <p className="font-serif text-2xl" style={{ color: C.forest }}>
                    {rp(m.komisiDasar)}<span className="text-sm">/botol</span>
                    {m.dasarPerluKonfirmasi && <sup className="text-[11px] ml-1" style={{ color: C.gold }}>*</sup>}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider mb-1" style={{ color: C.muted }}>
                    Mulai {m.ambang} botol / transaksi
                  </p>
                  <p className="font-serif text-2xl" style={{ color: C.green }}>
                    {rp(m.komisiTinggi)}<span className="text-sm">/botol</span>
                  </p>
                </div>
              </div>
              <p className="text-[11.5px] mt-3 leading-relaxed" style={{ color: C.muted }}>
                Ambang dihitung <b>per transaksi</b>, tidak digabung antar transaksi. Dua transaksi
                masing-masing {Math.round(m.ambang / 2)} botol tetap dihitung terpisah.
                {m.dasarPerluKonfirmasi && ' * Komisi dasar Stockist masih menunggu konfirmasi resmi.'}
              </p>
            </div>

            <a href="#daftar" onClick={() => track('partnership_model_cta_click', { model: m.id })}
              className="inline-block rounded-full px-8 py-3.5 text-sm font-bold"
              style={{ background: C.gold, color: '#3A2D12' }}>
              Daftar sebagai {m.label}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
