'use client';

import { C, rp, BIAYA_AKTIVASI, KOMISI_DASAR, KOMISI_TINGKAT_2, AMBANG_BOTOL } from './theme';
import { track } from './track';

/**
 * SECTION 06 — Informasi kemitraan + FAQ dalam satu area.
 * Panel ringkas untuk fakta penting; detail lain masuk accordion.
 * Hal yang kebijakannya belum difinalkan diarahkan ke admin, bukan dikarang.
 */
const panel = [
  { k: 'Biaya aktivasi', v: rp(BIAYA_AKTIVASI), n: 'sekali bayar' },
  { k: 'Saldo aktivasi', v: '100%', n: 'jadi saldo belanja pertamamu' },
  { k: 'Komisi dasar', v: `${rp(KOMISI_DASAR)}/botol`, n: `di atas ${AMBANG_BOTOL} botol: ${rp(KOMISI_TINGKAT_2)}` },
  { k: 'Area kirim', v: 'Surabaya & sekitarnya', n: 'kurir same-day, ongkir ditanggung pembeli' },
];

const faq = [
  { q: 'Bagaimana cara memesan setelah ada pembeli?', a: 'Teruskan detail pesanan (varian, jumlah, alamat, waktu kirim) ke admin lewat kanal mitra. Admin mengonfirmasi ketersediaan lalu memproses pengiriman.' },
  { q: 'Kapan komisi dibayarkan?', a: 'Jadwal dan metode pencairan dijelaskan admin saat kamu bergabung di Grup Mitra. Tanyakan langsung agar kamu dapat informasi yang paling mutakhir.' },
  { q: 'Apakah ada minimum order?', a: 'Mengikuti kebijakan yang berlaku saat pemesanan. Pastikan ke admin sebelum menjanjikan jumlah tertentu ke pelanggan.' },
  { q: 'Saya belum pernah jualan, bisa ikut?', a: 'Bisa. Tidak ada syarat khusus, dan kamu dibekali katalog serta konten siap posting lewat Grup Mitra.' },
  { q: 'Bagaimana jika pesanan bermasalah?', a: 'Laporkan ke admin secepatnya dengan foto dan detail pesanan. Penanganannya ditinjau per kasus.' },
  { q: 'Bagaimana jika saya ingin berhenti?', a: 'Sampaikan ke admin lewat kanal mitra. Sisa saldo atau komisi yang belum selesai dibicarakan bersama admin.' },
];

export default function InfoFaq() {
  return (
    <section className="py-16 sm:py-24" style={{ background: C.cream }}>
      <div className="max-w-5xl mx-auto px-6">
        <h2 className="font-serif leading-tight mb-9 max-w-[16ch]" style={{ color: C.forest, fontSize: 'clamp(1.9rem,4vw,3rem)' }}>
          Yang Perlu Kamu Tahu.
        </h2>

        {/* Panel fakta ringkas */}
        <dl className="grid grid-cols-2 lg:grid-cols-4 gap-px mb-12 rounded-[1.5rem] overflow-hidden" style={{ background: `${C.taupe}44` }}>
          {panel.map((p) => (
            <div key={p.k} className="p-5 sm:p-6" style={{ background: C.ivory }}>
              <dt className="text-[11px] uppercase tracking-wider mb-2" style={{ color: C.green }}>{p.k}</dt>
              <dd>
                <span className="font-serif block leading-tight" style={{ color: C.forest, fontSize: 'clamp(1.1rem,2vw,1.5rem)' }}>{p.v}</span>
                <span className="block text-[12.5px] mt-1.5 leading-relaxed" style={{ color: C.muted }}>{p.n}</span>
              </dd>
            </div>
          ))}
        </dl>

        {/* FAQ */}
        <div className="max-w-3xl">
          {faq.map((f) => (
            <details
              key={f.q}
              className="group border-b"
              style={{ borderColor: `${C.taupe}44` }}
              onToggle={(e) => {
                if ((e.currentTarget as HTMLDetailsElement).open) track('partnership_faq_open', { question: f.q.slice(0, 60) });
              }}
            >
              <summary className="cursor-pointer list-none flex justify-between items-center gap-5 py-5 text-[15px] font-medium transition-colors" style={{ color: C.forest }}>
                {f.q}
                <span className="shrink-0 text-lg transition-transform duration-300 group-open:rotate-45" style={{ color: C.gold }} aria-hidden="true">+</span>
              </summary>
              <p className="pb-5 pr-10 text-[14px] leading-relaxed" style={{ color: C.brown }}>{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
