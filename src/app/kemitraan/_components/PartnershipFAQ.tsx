'use client';

import { C } from './theme';
import { track } from './track';

/**
 * SECTION 8 — FAQ accordion (native <details> → aksesibel & keyboard-friendly).
 * Jawaban hanya memuat ketentuan yang sudah dipastikan. Untuk hal yang
 * kebijakannya belum difinalkan (jadwal pencairan komisi, minimum order,
 * retur, pengunduran diri), jawaban mengarahkan ke admin alih-alih
 * mengarang kebijakan baru.
 */
const faq = [
  {
    q: 'Apa itu kemitraan Dawet Rengganis?',
    a: 'Program kemitraan dropship: kamu mengenalkan dan menawarkan produk Dawet Rengganis kepada pelanggan, pesanan diteruskan ke kami, lalu kami yang menyiapkan dan mengirimkannya. Kamu mendapat komisi dari setiap botol yang terjual.',
  },
  {
    q: 'Apakah ada biaya untuk bergabung?',
    a: 'Ada, Rp80.000 sebagai biaya aktivasi kemitraan. Tidak ada biaya rutin bulanan.',
  },
  {
    q: 'Apa manfaat biaya aktivasi?',
    a: 'Biaya Rp80.000 dikonversi sepenuhnya menjadi saldo belanja pertamamu — jadi bukan biaya hangus. Aktivasi ini juga menjadi dasar kamu diundang ke Grup Mitra dan menerima katalog serta konten siap posting.',
  },
  {
    q: 'Apakah saya harus menyimpan stok produk?',
    a: 'Tidak. Kamu tidak perlu menyimpan stok. Produk disiapkan dari dapur kami setelah ada pesanan.',
  },
  {
    q: 'Apakah saya harus memproduksi minuman sendiri?',
    a: 'Tidak. Seluruh proses produksi ditangani tim Dawet Rengganis.',
  },
  {
    q: 'Bagaimana cara mendapatkan komisi?',
    a: 'Komisi dihitung dari botol yang terjual melalui pesanan yang kamu teruskan dan berhasil diproses. Rinciannya dicatat dan dikomunikasikan lewat kanal mitra.',
  },
  {
    q: 'Berapa komisi yang didapatkan mitra?',
    a: 'Rp1.500 per botol. Untuk pesanan di atas 100 botol, komisinya menjadi Rp2.000 per botol untuk pesanan tersebut.',
  },
  {
    q: 'Kapan komisi dibayarkan?',
    a: 'Jadwal dan metode pencairan komisi dijelaskan oleh admin saat kamu bergabung di Grup Mitra. Silakan tanyakan langsung ke admin agar kamu mendapat informasi yang paling mutakhir.',
  },
  {
    q: 'Bagaimana cara memesan produk?',
    a: 'Setelah ada pelanggan, teruskan detail pesanan (produk, jumlah, alamat, waktu kirim) ke admin melalui kanal mitra. Admin akan mengonfirmasi ketersediaan dan memproses pengiriman.',
  },
  {
    q: 'Apakah ada minimum order?',
    a: 'Ketentuan minimum order mengikuti kebijakan yang berlaku saat pemesanan. Tanyakan ke admin lewat kanal mitra sebelum kamu menjanjikan jumlah tertentu ke pelanggan.',
  },
  {
    q: 'Apakah Dawet Rengganis melayani pengiriman?',
    a: 'Ya. Pengiriman dilayani untuk area Surabaya dan sekitarnya yang terjangkau kurir same-day. Ongkos kirim ditanggung pembeli, sehingga tidak memotong komisimu.',
  },
  {
    q: 'Bagaimana jika ada produk rusak atau pesanan bermasalah?',
    a: 'Laporkan secepatnya ke admin lewat kanal mitra dengan menyertakan bukti (foto dan detail pesanan). Penanganannya ditinjau per kasus oleh tim kami.',
  },
  {
    q: 'Bagaimana jika saya ingin berhenti menjadi mitra?',
    a: 'Sampaikan ke admin melalui kanal mitra, dan keanggotaanmu akan dinonaktifkan. Sisa saldo atau komisi yang belum selesai akan dibicarakan bersama admin.',
  },
];

export default function PartnershipFAQ() {
  return (
    <section className="max-w-3xl mx-auto px-6 py-16 sm:py-20">
      <h2 className="font-serif text-[1.8rem] sm:text-4xl text-center mb-10" style={{ color: C.forest }}>
        Masih Ada yang Ingin Kamu Tanyakan?
      </h2>

      <div className="space-y-3">
        {faq.map((f) => (
          <details
            key={f.q}
            className="group rounded-2xl overflow-hidden"
            style={{ background: C.cream, border: `1px solid ${C.taupe}44` }}
            onToggle={(e) => {
              if ((e.currentTarget as HTMLDetailsElement).open) {
                track('partnership_faq_open', { question: f.q.slice(0, 60) });
              }
            }}
          >
            <summary
              className="cursor-pointer list-none flex justify-between items-center gap-4 p-5 font-semibold text-[15px]"
              style={{ color: C.forest }}
            >
              {f.q}
              <span className="shrink-0 text-xl transition-transform group-open:rotate-45" style={{ color: C.gold }} aria-hidden="true">+</span>
            </summary>
            <p className="px-5 pb-5 text-[14px] leading-relaxed" style={{ color: C.brown }}>{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
