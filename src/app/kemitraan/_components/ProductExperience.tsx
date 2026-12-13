'use client';

import { useState } from 'react';
import { C, rp } from './theme';
import { RASA, RASA_DESKRIPSI, UKURAN_BOTOL } from './business';
import { track } from './track';

/**
 * SECTION 03 — Pengalaman produk (BOTOL 150ml & 250ml, 5 rasa).
 *
 * CATATAN ASET: katalog belum punya foto kemasan botol, dan brief melarang
 * memakai foto sajian gelas untuk mewakili produk botol maupun mengarang
 * kemasan. Maka bingkai utama memakai placeholder yang ditandai jujur,
 * sementara foto sajian asli hanya dipakai sebagai konteks rasa berukuran
 * kecil dan diberi keterangan apa adanya.
 */
export default function ProductExperience({
  fotoSajian,
  fotoBotol,
}: {
  fotoSajian: string | null;
  fotoBotol?: Record<string, string | null>;
}) {
  const [rasa, setRasa] = useState<string>(RASA[0]);
  const [ukuran, setUkuran] = useState<string>(UKURAN_BOTOL[0].id);
  const uk = UKURAN_BOTOL.find((u) => u.id === ukuran) ?? UKURAN_BOTOL[0];
  const fotoKemasan = fotoBotol?.[uk.id] ?? null;

  const chip = 'px-4 py-2.5 rounded-full text-[13px] font-semibold transition-colors border';

  return (
    <section id="produk" className="py-16 sm:py-24 scroll-mt-16" style={{ background: C.ivory }}>
      <div className="max-w-6xl mx-auto px-6">
        <div className="max-w-xl mb-10">
          <p className="text-[11px] tracking-[0.3em] uppercase mb-3" style={{ color: C.green }}>Produk</p>
          <h2 className="font-serif leading-tight" style={{ color: C.forest, fontSize: 'clamp(1.9rem,4vw,3rem)' }}>
            Lima Karakter Rasa. Dua Pilihan Ukuran Botol.
          </h2>
        </div>

        <div className="grid lg:grid-cols-[minmax(0,420px)_1fr] gap-10 lg:gap-14 items-start">
          {/* Visual produk */}
          <div className="w-full max-w-[420px] mx-auto lg:mx-0">
            {fotoKemasan ? (
              <figure className="relative rounded-[1.75rem] overflow-hidden aspect-[4/5]"
                style={{ background: `linear-gradient(160deg, ${C.sand} 0%, #E6DAC4 100%)` }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={fotoKemasan} alt={`Kemasan botol Dawet Rengganis ${uk.label}`}
                  width={1600} height={2000} loading="lazy"
                  className="w-full h-full object-cover" />
                <figcaption className="absolute left-4 bottom-4 right-4 rounded-2xl px-4 py-3"
                  style={{ background: `${C.forest}E6` }}>
                  <p className="font-serif leading-none mb-1" style={{ color: C.ivory, fontSize: 'clamp(1.3rem,2.4vw,1.8rem)' }}>
                    {rasa}
                  </p>
                  <p className="text-[12px] tracking-wide" style={{ color: C.gold }}>Botol {uk.label}</p>
                </figcaption>
              </figure>
            ) : (
              <div className="relative rounded-[1.75rem] overflow-hidden aspect-[4/5] flex flex-col justify-between p-8"
                style={{ background: `linear-gradient(160deg, ${C.sand} 0%, #E6DAC4 100%)` }}>
                <span className="self-start text-[10.5px] font-bold tracking-wider uppercase px-3 py-1.5 rounded-full"
                  style={{ background: `${C.forest}`, color: C.gold }}>
                  Foto botol menyusul
                </span>

                <div className="text-center">
                  <p className="font-serif leading-none mb-3" style={{ color: C.forest, fontSize: 'clamp(2.2rem,4vw,3rem)' }}>
                    {rasa}
                  </p>
                  <p className="text-sm tracking-wide" style={{ color: C.green }}>Botol {uk.label}</p>
                </div>

                <p className="text-[11.5px] leading-relaxed text-center" style={{ color: C.muted }}>
                  Katalog belum memuat foto kemasan botol. Ruang ini disiapkan untuk foto botol asli.
                </p>
              </div>
            )}

            {!fotoKemasan && fotoSajian && (
              <figure className="mt-4 flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={fotoSajian} alt="Sajian Dawet Rengganis sebagai gambaran rasa" width={480} height={600}
                  loading="lazy" className="w-16 h-20 object-cover rounded-xl shrink-0" />
                <figcaption className="text-[11.5px] leading-relaxed" style={{ color: C.muted }}>
                  Gambaran sajian Dawet Rengganis. Produk kemitraan dikemas dalam botol
                  {' '}{UKURAN_BOTOL.map((u) => u.label).join(' dan ')}.
                </figcaption>
              </figure>
            )}
          </div>

          {/* Pemilih */}
          <div>
            <p className="text-[11px] tracking-[0.25em] uppercase mb-3" style={{ color: C.muted }}>Pilih rasa</p>
            <div className="flex flex-wrap gap-2.5 mb-7">
              {RASA.map((r) => (
                <button key={r} onClick={() => { setRasa(r); track('partnership_product_variant', { rasa: r }); }}
                  aria-pressed={r === rasa} className={chip}
                  style={r === rasa
                    ? { background: C.forest, color: C.ivory, borderColor: C.forest }
                    : { background: C.cream, color: C.brown, borderColor: `${C.taupe}66` }}>
                  {r}
                </button>
              ))}
            </div>

            <p className="text-[11px] tracking-[0.25em] uppercase mb-3" style={{ color: C.muted }}>Ukuran botol</p>
            <div className="flex flex-wrap gap-2.5 mb-8">
              {UKURAN_BOTOL.map((u) => (
                <button key={u.id} onClick={() => { setUkuran(u.id); track('partnership_product_size', { ukuran: u.label }); }}
                  aria-pressed={u.id === ukuran} className={chip}
                  style={u.id === ukuran
                    ? { background: C.gold, color: '#3A2D12', borderColor: C.gold }
                    : { background: C.cream, color: C.brown, borderColor: `${C.taupe}66` }}>
                  {u.label}
                </button>
              ))}
            </div>

            <div className="pt-7" style={{ borderTop: `1px solid ${C.taupe}55` }}>
              <p className="text-[15px] leading-relaxed max-w-md mb-6" style={{ color: C.brown }}>
                {RASA_DESKRIPSI[rasa]}
              </p>
              <div className="flex flex-wrap items-end gap-x-10 gap-y-4">
                <div>
                  <p className="text-[11px] uppercase tracking-wider mb-1" style={{ color: C.muted }}>Harga mitra</p>
                  <p className="font-serif text-3xl font-bold" style={{ color: C.green }}>{rp(uk.hargaMitra)}</p>
                  <p className="text-[12px] mt-1" style={{ color: C.muted }}>per botol {uk.label}</p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider mb-1" style={{ color: C.muted }}>Harga jual anjuran</p>
                  <p className="font-serif text-3xl font-bold" style={{ color: C.forest }}>{rp(uk.hargaAnjuran)}</p>
                  <p className="text-[12px] mt-1" style={{ color: C.muted }}>
                    selisih {rp(uk.hargaAnjuran - uk.hargaMitra)} per botol
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
