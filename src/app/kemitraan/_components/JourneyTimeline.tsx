'use client';

import { C } from './theme';
import { MODELS } from './business';
import { useModel } from './useModel';
import Reveal from './Reveal';

/** SECTION 06 — Alur kerja, berbeda untuk tiap model. */
const LANGKAH = {
  dropshipper: [
    { t: 'Daftar & aktivasi', d: 'Isi formulir, selesaikan aktivasi, lalu diundang ke Grup Mitra.' },
    { t: 'Pelajari produk & materi', d: 'Katalog rasa, ukuran botol, dan materi promosi dibagikan lewat Grup Mitra.' },
    { t: 'Promosikan & kumpulkan pesanan', d: 'Tawarkan ke jaringanmu, lalu catat pesanan yang masuk.' },
    { t: 'Teruskan pesanan ke Rengganis', d: 'Kirim rekap pesanan ke admin untuk diproses dan dikirim.' },
    { t: 'Terima komisi', d: 'Dihitung per transaksi sesuai ketentuan yang berlaku.' },
  ],
  stockist: [
    { t: 'Daftar & aktivasi', d: 'Isi formulir, selesaikan aktivasi, lalu diundang ke Grup Mitra.' },
    { t: 'Pelajari ketentuan stockist', d: 'Harga mitra, minimum pembelian, dan ketentuan stok dibahas bersama admin.' },
    { t: 'Beli stok', d: 'Ambil stok sesuai kebutuhan pasarmu; ambang 25 botol per transaksi sudah masuk tarif tertinggi.' },
    { t: 'Kelola & jual langsung', d: 'Layani pembeli seketika dari stok yang kamu pegang.' },
    { t: 'Terima komisi', d: 'Dihitung per transaksi pembelian sesuai ketentuan yang berlaku.' },
  ],
} as const;

export default function JourneyTimeline({ foto }: { foto?: string | null }) {
  const [model] = useModel();
  const m = MODELS[model];
  const steps = LANGKAH[model];

  return (
    <section id="cara-kerja" className="py-16 sm:py-24 scroll-mt-16" style={{ background: C.ivory }}>
      <div className="max-w-5xl mx-auto px-6">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-11">
          <h2 className="font-serif leading-tight max-w-[14ch]" style={{ color: C.forest, fontSize: 'clamp(1.9rem,4vw,3rem)' }}>
            Alur Kerja sebagai {m.label}.
          </h2>
          <p className="text-[13px] max-w-xs" style={{ color: C.muted }}>
            Berubah otomatis mengikuti model yang kamu pilih di atas.
          </p>
        </div>

        {foto && (
          <figure className="mb-11 rounded-[1.75rem] overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={foto} alt="Proses produksi Dawet Rengganis"
              width={1600} height={1200} loading="lazy"
              className="w-full aspect-[4/3] sm:aspect-[16/7] object-cover" />
          </figure>
        )}

        <ol className="relative">
          <span className="absolute left-[19px] top-3 bottom-3 w-px" style={{ background: `${C.taupe}66` }} aria-hidden="true" />
          {steps.map((s, i) => (
            <li key={s.t} className="relative pl-14 pb-8 last:pb-0">
              <Reveal delay={i * 60}>
                <span className="absolute left-0 top-0 w-10 h-10 rounded-full grid place-items-center font-serif text-sm font-bold"
                  style={{ background: C.forest, color: C.gold, boxShadow: `0 0 0 6px ${C.ivory}` }}>
                  {String(i + 1).padStart(2, '0')}
                </span>
                <h3 className="font-semibold text-[16px] mb-1" style={{ color: C.forest }}>{s.t}</h3>
                <p className="text-[14px] leading-relaxed max-w-xl" style={{ color: C.muted }}>{s.d}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
