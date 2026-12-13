'use client';

import { C, rp } from './theme';
import { MODELS, BIAYA_AKTIVASI_MITRA, UKURAN_BOTOL, RASA } from './business';
import { track } from './track';

/**
 * SECTION 08 — FAQ.
 * Ketentuan finansial penting juga ditampilkan di section utama, tidak
 * disembunyikan di sini. Hal yang belum dikonfirmasi dijawab apa adanya.
 */
const faq = [
  {
    q: 'Apa bedanya Dropshipper dan Stockist?',
    a: `Dropshipper memasarkan tanpa menyimpan stok — pesanan diteruskan ke Rengganis untuk diproses. Stockist menyimpan stok sendiri dan menjual langsung. Ambang komisi tertinggi berbeda: ${MODELS.dropshipper.ambang} botol per transaksi untuk Dropshipper, ${MODELS.stockist.ambang} botol per transaksi untuk Stockist.`,
  },
  {
    q: 'Ambang komisi dihitung per transaksi atau diakumulasi?',
    a: 'Per transaksi. Dua transaksi masing-masing 50 botol tetap dihitung sebagai dua transaksi 50 botol, bukan satu transaksi 100 botol.',
  },
  {
    q: 'Bagaimana komisi dihitung?',
    a: `Komisi dasar ${rp(MODELS.dropshipper.komisiDasar)} per botol. Bila satu transaksi mencapai ambang model yang kamu pilih, tarifnya naik menjadi ${rp(MODELS.dropshipper.komisiTinggi)} per botol. Komisi dasar untuk Stockist masih menunggu konfirmasi resmi.`,
  },
  {
    q: 'Berapa biaya untuk bergabung?',
    a: `${rp(BIAYA_AKTIVASI_MITRA)} sebagai biaya aktivasi, dan seluruhnya dikonversi menjadi saldo belanja pertamamu. Tidak ada biaya rutin bulanan.`,
  },
  {
    q: 'Berapa minimum pembelian stok untuk Stockist?',
    a: 'Ketentuan minimum pembelian stockist belum difinalkan. Tanyakan ke admin sebelum kamu mengambil stok pertama.',
  },
  {
    q: 'Ada rasa dan ukuran apa saja?',
    a: `Lima rasa: ${RASA.join(', ')}. Tersedia dalam dua ukuran botol: ${UKURAN_BOTOL.map((u) => u.label).join(' dan ')}.`,
  },
  {
    q: 'Bagaimana proses pesanannya?',
    a: 'Teruskan detail pesanan (rasa, ukuran, jumlah, alamat, waktu kirim) ke admin lewat kanal mitra. Admin mengonfirmasi ketersediaan lalu memproses pengiriman.',
  },
  {
    q: 'Bagaimana pengirimannya?',
    a: 'Pengiriman dilayani untuk Surabaya dan sekitarnya yang terjangkau kurir same-day. Ongkos kirim ditanggung pembeli sehingga tidak memotong komisimu.',
  },
  {
    q: 'Kapan komisi dibayarkan?',
    a: 'Jadwal dan metode pencairan dijelaskan admin saat kamu bergabung di Grup Mitra. Tanyakan langsung agar kamu mendapat informasi paling mutakhir.',
  },
  {
    q: 'Apa saja yang ada di dashboard mitra?',
    a: 'Saat ini: penyusunan target bulanan beserta rincian botol per hari, pemantauan progres dan pencapaian, serta panduan strategi penjualan. Katalog pemesanan, pelacakan status pesanan, dan pustaka materi promosi masih dalam pengembangan.',
  },
  {
    q: 'Materi promosi seperti apa yang saya dapat?',
    a: 'Katalog rasa dan ukuran, foto produk resmi, serta konten siap posting yang dibagikan rutin di Grup Mitra.',
  },
];

export default function FaqSection() {
  return (
    <section id="tanya" className="py-16 sm:py-24 scroll-mt-16" style={{ background: C.ivory }}>
      <div className="max-w-3xl mx-auto px-6">
        <h2 className="font-serif leading-tight mb-9" style={{ color: C.forest, fontSize: 'clamp(1.9rem,4vw,3rem)' }}>
          Pertanyaan yang Sering Muncul.
        </h2>
        <div>
          {faq.map((f) => (
            <details key={f.q} className="group border-b" style={{ borderColor: `${C.taupe}44` }}
              onToggle={(e) => { if ((e.currentTarget as HTMLDetailsElement).open) track('partnership_faq_open', { q: f.q.slice(0, 60) }); }}>
              <summary className="cursor-pointer list-none flex justify-between items-center gap-5 py-5 text-[15px] font-medium" style={{ color: C.forest }}>
                {f.q}
                <span className="shrink-0 text-lg transition-transform duration-300 group-open:rotate-45" style={{ color: C.gold }} aria-hidden="true">+</span>
              </summary>
              <p className="pb-5 pr-8 text-[14px] leading-relaxed" style={{ color: C.muted }}>{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
