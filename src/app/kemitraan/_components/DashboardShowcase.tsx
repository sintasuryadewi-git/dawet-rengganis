'use client';

import { useState } from 'react';
import { C, rp } from './theme';
import { track } from './track';

/**
 * SECTION 04 — Showcase sistem mitra.
 * HANYA menampilkan modul yang benar-benar sudah ada di /mitra:
 * target & rencana, progres & pencapaian, strategi penjualan.
 * Modul katalog/pesanan/materi promosi BELUM dibangun, jadi disebut
 * terus terang sebagai sedang dikembangkan — bukan diklaim tersedia.
 * Pratinjau di bawah adalah rekonstruksi tampilan, bukan tangkapan layar.
 */
type TabId = 'target' | 'progres' | 'strategi';

const TABS: { id: TabId; label: string; nilai: string }[] = [
  { id: 'target', label: 'Target & Rencana', nilai: 'Ubah target omset jadi angka harian yang bisa dikejar.' },
  { id: 'progres', label: 'Progres & Pencapaian', nilai: 'Lihat sejauh mana targetmu tercapai bulan ini.' },
  { id: 'strategi', label: 'Strategi Penjualan', nilai: 'Langkah konkret sesuai cara jualan yang kamu pilih.' },
];

export default function DashboardShowcase() {
  const [tab, setTab] = useState<TabId>('target');

  return (
    <section id="sistem" className="py-16 sm:py-24 scroll-mt-16" style={{ background: C.forest }}>
      <div className="max-w-6xl mx-auto px-6">
        <div className="max-w-2xl mb-10">
          <p className="text-[11px] tracking-[0.3em] uppercase mb-3" style={{ color: C.gold }}>Sistem Mitra</p>
          <h2 className="font-serif leading-tight mb-4" style={{ color: C.ivory, fontSize: 'clamp(1.9rem,4vw,3rem)' }}>
            Kamu Fokus Mengembangkan Penjualan. Sistem Rengganis Membantu Mengelolanya.
          </h2>
          <p className="text-[15px] leading-relaxed" style={{ color: '#F7F3E9B8' }}>
            Setiap mitra aktif mendapat akses dashboard sendiri untuk menyusun target, memantau
            progres, dan mengikuti strategi penjualan yang terarah.
          </p>
        </div>

        <div className="grid lg:grid-cols-[1fr_minmax(0,560px)] gap-8 lg:gap-12 items-start">
          {/* Penjelasan modul */}
          <div>
            <div className="space-y-2.5 mb-7">
              {TABS.map((t) => {
                const aktif = t.id === tab;
                return (
                  <button key={t.id} onClick={() => { setTab(t.id); track('partnership_dashboard_tab', { tab: t.id }); }}
                    aria-pressed={aktif}
                    className="w-full text-left rounded-2xl px-5 py-4 transition-all duration-200"
                    style={aktif
                      ? { background: C.ivory, color: C.forest }
                      : { background: '#FFFFFF10', color: C.ivory, border: `1px solid #F7F3E92E` }}>
                    <span className="block text-[15px] font-bold mb-0.5">{t.label}</span>
                    <span className="block text-[12.5px] leading-relaxed"
                      style={{ color: aktif ? C.muted : '#F7F3E99E' }}>{t.nilai}</span>
                  </button>
                );
              })}
            </div>

            <div className="rounded-2xl px-5 py-4" style={{ background: '#FFFFFF0D', border: `1px solid #F7F3E924` }}>
              <p className="text-[12.5px] leading-relaxed" style={{ color: '#F7F3E9A8' }}>
                <b style={{ color: C.gold }}>Sedang dikembangkan:</b> katalog pemesanan mitra,
                pelacakan status pesanan, dan pustaka materi promosi di dalam dashboard. Saat ini
                pemesanan dan materi promosi dilayani lewat admin dan Grup Mitra.
              </p>
            </div>
          </div>

          {/* Pratinjau tampilan */}
          <div>
            <div className="rounded-[1.5rem] overflow-hidden" style={{ background: C.ivory, border: `1px solid ${C.taupe}66` }}>
              <div className="flex items-center gap-1.5 px-4 py-3" style={{ background: C.cream, borderBottom: `1px solid ${C.taupe}44` }}>
                <span className="w-2.5 h-2.5 rounded-full" style={{ background: `${C.taupe}` }} />
                <span className="w-2.5 h-2.5 rounded-full" style={{ background: `${C.taupe}99` }} />
                <span className="w-2.5 h-2.5 rounded-full" style={{ background: `${C.taupe}66` }} />
                <span className="ml-3 text-[11px]" style={{ color: C.muted }}>dawetrengganis.com/mitra</span>
              </div>

              <div className="p-5 sm:p-6">
                {tab === 'target' && (
                  <div>
                    <p className="text-[11px] uppercase tracking-wider mb-3" style={{ color: C.muted }}>Targetmu bulan ini</p>
                    <div className="rounded-xl px-4 py-3 mb-4" style={{ background: C.cream, border: `1px solid ${C.taupe}44` }}>
                      <span className="text-[12px]" style={{ color: C.muted }}>Target omset</span>
                      <p className="font-serif text-2xl" style={{ color: C.forest }}>{rp(5000000)}</p>
                    </div>
                    <div className="grid grid-cols-3 gap-2.5 mb-4">
                      {[['Per bulan', '334'], ['Per minggu', '84'], ['Per hari', '12']].map(([l, v], i) => (
                        <div key={l} className="rounded-xl py-3 text-center"
                          style={i === 2 ? { background: C.forest } : { background: C.cream }}>
                          <p className="text-[10px] mb-0.5" style={{ color: i === 2 ? C.gold : C.muted }}>{l}</p>
                          <p className="font-serif text-lg font-bold" style={{ color: i === 2 ? C.ivory : C.forest }}>{v}</p>
                          <p className="text-[10px]" style={{ color: i === 2 ? '#F7F3E999' : C.muted }}>botol</p>
                        </div>
                      ))}
                    </div>
                    <div className="rounded-xl px-4 py-3 flex justify-between items-center"
                      style={{ background: `${C.gold}22`, border: `1px solid ${C.gold}66` }}>
                      <span className="text-[12px] font-semibold" style={{ color: C.brown }}>Estimasi komisimu</span>
                      <span className="font-serif text-lg font-bold" style={{ color: C.forest }}>{rp(501000)}</span>
                    </div>
                  </div>
                )}

                {tab === 'progres' && (
                  <div>
                    <div className="flex items-center gap-3 mb-4">
                      <span className="text-3xl">⭐</span>
                      <div>
                        <p className="font-serif text-xl" style={{ color: C.forest }}>Setengah Jalan</p>
                        <p className="text-[12px]" style={{ color: C.muted }}>Separuh target sudah lewat. Konsisten ya.</p>
                      </div>
                    </div>
                    <div className="h-3 rounded-full overflow-hidden mb-2" style={{ background: `${C.taupe}44` }}>
                      <div className="h-full" style={{ width: '50%', background: C.gold }} />
                    </div>
                    <div className="flex justify-between text-[12px] mb-4" style={{ color: C.brown }}>
                      <span><b>167</b> dari 334 botol</span><span><b>50%</b></span>
                    </div>
                    <p className="text-[11.5px]" style={{ color: C.muted }}>
                      Sisa 167 botol lagi untuk menutup target bulan ini.
                    </p>
                  </div>
                )}

                {tab === 'strategi' && (
                  <div>
                    <div className="grid grid-cols-3 gap-2 mb-4">
                      {['Open Order', 'Affiliate', 'Re-sell'].map((s, i) => (
                        <span key={s} className="py-2 rounded-lg text-[11.5px] font-bold text-center"
                          style={i === 0 ? { background: C.forest, color: C.ivory } : { background: C.cream, color: C.brown }}>
                          {s}
                        </span>
                      ))}
                    </div>
                    <p className="font-bold text-[14px] mb-1" style={{ color: C.forest }}>Open Order (PO terjadwal)</p>
                    <p className="text-[12.5px] leading-relaxed mb-3" style={{ color: C.muted }}>
                      Kumpulkan pesanan dulu, baru diteruskan ke dapur kami.
                    </p>
                    <ol className="space-y-2">
                      {['Tetapkan 2 hari PO tetap tiap minggu.', 'Broadcast H-1 ke status WA & grup.', 'Rekap pesanan lalu kirim ke admin.'].map((l, i) => (
                        <li key={i} className="flex gap-2.5 text-[12.5px]" style={{ color: C.brown }}>
                          <span className="shrink-0 w-5 h-5 rounded-full grid place-items-center text-[10px] font-bold"
                            style={{ background: `${C.gold}33`, color: C.brown }}>{i + 1}</span>
                          {l}
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </div>
            </div>
            <p className="text-[11px] mt-3 text-center" style={{ color: '#F7F3E985' }}>
              Rekonstruksi tampilan dashboard mitra yang sudah berjalan — bukan tangkapan layar.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
