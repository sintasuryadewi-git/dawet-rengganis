import type { Metadata } from 'next';
import KemitraanForm from './KemitraanForm';

export const metadata: Metadata = {
  title: 'Kemitraan Dropshipper — Dawet Rengganis',
  description:
    'Jadi mitra dropshipper Dawet Rengganis. Tanpa modal besar, tanpa stok, tanpa repot kirim. Komisi Rp1.500/botol, katalog & konten siap posting tiap hari.',
};

const WA_NUMBER = '6285231954540';
const waUmum = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent('Halo admin Dawet Rengganis, saya mau tanya soal kemitraan dropshipper.')}`;

const caraKerja = [
  { n: '1', t: 'Daftar & aktivasi', d: 'Isi form di bawah, lalu aktivasi Rp80.000 lewat WhatsApp. Biaya ini 100% jadi saldo belanja pertamamu — bukan biaya hangus.' },
  { n: '2', t: 'Gabung Grup Mitra', d: 'Kamu diundang ke Grup WA Mitra. Di sana setiap hari dibagikan katalog, foto produk, dan konten siap posting.' },
  { n: '3', t: 'Promosikan & terima order', d: 'Posting ke status/feed-mu, sebarkan ke teman & tetangga. Customer pesan lewat kamu.' },
  { n: '4', t: 'Kami yang kirim', d: 'Teruskan order ke kami. Dawet dikirim kurir same-day area Surabaya & sekitarnya. Kamu tinggal terima komisi.' },
];

const fasilitas = [
  { i: '💬', t: 'Grup WA Mitra', d: 'Komunitas + info order, restock, dan promo terbaru.' },
  { i: '📒', t: 'Katalog produk', d: 'Daftar varian, ukuran & harga yang rapi untuk kamu bagikan.' },
  { i: '📸', t: 'Konten harian', d: 'Foto & caption siap posting tiap hari — tinggal share.' },
  { i: '🚚', t: 'Pengiriman diurus', d: 'Kami yang masak, kemas, dan kirim. Kamu fokus jualan.' },
];

const faq = [
  { q: 'Apa benar tanpa modal?', a: 'Kamu tidak perlu stok barang. Cukup aktivasi Rp80.000 yang langsung jadi saldo belanja pertamamu. Setelah itu kamu promosikan, kami yang kirim.' },
  { q: 'Produk apa saja yang dijual?', a: 'Dawet Rengganis dalam kemasan botol — varian Original (gula aren), Pandan, Creme Brulee, Salted Caramel, dan Taro. Detail & harga ada di katalog Grup Mitra.' },
  { q: 'Bagaimana komisinya dihitung?', a: 'Rp1.500 untuk setiap botol yang terjual lewat kamu. Untuk order di atas 100 botol, komisi naik jadi Rp2.000/botol.' },
  { q: 'Area pengiriman ke mana saja?', a: 'Surabaya dan sekitarnya yang terjangkau kurir same-day. Ongkos kirim ditanggung pembeli, jadi tidak memotong komisimu.' },
  { q: 'Saya belum pernah jualan, bisa ikut?', a: 'Sangat bisa. Tidak ada syarat khusus. Lewat Grup Mitra kamu dibimbing dan dibekali konten siap pakai tiap hari.' },
];

export default function KemitraanPage() {
  return (
    <main className="min-h-screen bg-[#f3e9d7] text-[#243528]">
      {/* HERO */}
      <section className="relative overflow-hidden bg-[#0b5b3b] text-[#f7ecdc]">
        <div className="absolute inset-0 opacity-[0.07]" style={{ backgroundImage: 'radial-gradient(circle at 20% 20%, #f7ecdc 1px, transparent 1px)', backgroundSize: '26px 26px' }} />
        <div className="relative max-w-3xl mx-auto px-6 py-16 sm:py-20 text-center">
          <span className="inline-block text-[11px] tracking-[0.25em] uppercase text-[#e8c79a] mb-5">Dawet Rengganis · Kemitraan</span>
          <h1 className="font-serif text-4xl sm:text-5xl leading-tight mb-5">
            Jualan Dawet Rengganis,<br />Tanpa Modal &amp; Tanpa Repot
          </h1>
          <p className="text-[#f7ecdc]/85 text-base sm:text-lg leading-relaxed max-w-xl mx-auto mb-8">
            Kamu cukup promosikan. Kami yang masak, kemas, dan kirim. Ambil komisi dari setiap
            botol yang terjual — dibantu katalog &amp; konten siap posting setiap hari.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <a href="#daftar" className="rounded-full bg-[#c46a1b] text-white px-8 py-3.5 text-sm font-bold shadow">
              Daftar Jadi Mitra
            </a>
            <a href={waUmum} target="_blank" rel="noopener noreferrer" className="rounded-full border border-[#f7ecdc]/40 text-[#f7ecdc] px-8 py-3.5 text-sm font-semibold">
              Tanya dulu via WhatsApp
            </a>
          </div>
        </div>
      </section>

      {/* KENAPA */}
      <section className="max-w-4xl mx-auto px-6 py-14">
        <h2 className="font-serif text-2xl sm:text-3xl text-center text-[#0b5b3b] mb-8">Kenapa jadi mitra Rengganis?</h2>
        <div className="grid sm:grid-cols-3 gap-4">
          {[
            { i: '🪙', t: 'Tanpa modal besar', d: 'Tak perlu stok atau produksi. Cukup Rp80.000 yang jadi saldo belanjamu.' },
            { i: '🍧', t: 'Produk sudah dicari orang', d: 'Dawet Rengganis sudah punya pelanggan setia & rasa yang diminati.' },
            { i: '🤝', t: 'Kamu tak sendiri', d: 'Komunitas mitra, konten harian, dan tim yang mengurus produksi & kirim.' },
          ].map((c) => (
            <div key={c.t} className="rounded-2xl bg-[#fffbf3] border border-[#e6d6ba] p-6 text-center">
              <div className="text-3xl mb-2">{c.i}</div>
              <h3 className="font-bold text-[#0b5b3b] mb-1">{c.t}</h3>
              <p className="text-sm text-[#5c5443] leading-relaxed">{c.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* KOMISI */}
      <section className="bg-[#0b5b3b] text-[#f7ecdc]">
        <div className="max-w-4xl mx-auto px-6 py-14 text-center">
          <h2 className="font-serif text-2xl sm:text-3xl mb-2">Komisimu, jelas &amp; menarik</h2>
          <p className="text-[#f7ecdc]/80 text-sm mb-8">Makin banyak terjual, makin besar komisinya.</p>
          <div className="grid sm:grid-cols-2 gap-4 max-w-2xl mx-auto">
            <div className="rounded-2xl bg-[#0f6b45] border border-[#f7ecdc]/15 p-7">
              <p className="text-sm text-[#e8c79a] mb-1">Komisi dasar</p>
              <p className="font-serif text-4xl font-bold">Rp1.500</p>
              <p className="text-sm text-[#f7ecdc]/80 mt-1">per botol terjual</p>
            </div>
            <div className="rounded-2xl bg-[#c46a1b] p-7">
              <p className="text-sm text-[#ffe9d2] mb-1">Order di atas 100 botol</p>
              <p className="font-serif text-4xl font-bold">Rp2.000</p>
              <p className="text-sm text-white/85 mt-1">per botol — komisi naik otomatis</p>
            </div>
          </div>
          <p className="text-[12px] text-[#f7ecdc]/70 mt-6 max-w-xl mx-auto">
            Ilustrasi: jual 20 botol/hari ≈ komisi Rp300.000/minggu. Ongkir ditanggung pembeli,
            jadi komisimu utuh.
          </p>
        </div>
      </section>

      {/* CARA KERJA */}
      <section className="max-w-3xl mx-auto px-6 py-14">
        <h2 className="font-serif text-2xl sm:text-3xl text-center text-[#0b5b3b] mb-8">Cara kerjanya, 4 langkah</h2>
        <div className="space-y-4">
          {caraKerja.map((s) => (
            <div key={s.n} className="flex gap-4 rounded-2xl bg-[#fffbf3] border border-[#e6d6ba] p-5">
              <div className="shrink-0 w-10 h-10 rounded-full bg-[#0b5b3b] text-[#f7ecdc] grid place-items-center font-serif text-lg font-bold">{s.n}</div>
              <div>
                <h3 className="font-bold text-[#0b5b3b]">{s.t}</h3>
                <p className="text-sm text-[#5c5443] leading-relaxed">{s.d}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FASILITAS */}
      <section className="max-w-4xl mx-auto px-6 pb-4">
        <h2 className="font-serif text-2xl sm:text-3xl text-center text-[#0b5b3b] mb-8">Yang kamu dapat sebagai mitra</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          {fasilitas.map((f) => (
            <div key={f.t} className="flex gap-3 rounded-2xl bg-[#fffbf3] border border-[#e6d6ba] p-5">
              <div className="text-2xl shrink-0">{f.i}</div>
              <div>
                <h3 className="font-bold text-[#0b5b3b]">{f.t}</h3>
                <p className="text-sm text-[#5c5443] leading-relaxed">{f.d}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FORM */}
      <section id="daftar" className="max-w-xl mx-auto px-6 py-14 scroll-mt-6">
        <h2 className="font-serif text-2xl sm:text-3xl text-center text-[#0b5b3b] mb-2">Daftar jadi mitra</h2>
        <p className="text-center text-sm text-[#5c5443] mb-7">Isi datamu — kami hubungi lewat WhatsApp untuk aktivasi &amp; undangan grup.</p>
        <KemitraanForm />
      </section>

      {/* FAQ */}
      <section className="max-w-2xl mx-auto px-6 pb-14">
        <h2 className="font-serif text-2xl sm:text-3xl text-center text-[#0b5b3b] mb-8">Pertanyaan umum</h2>
        <div className="space-y-3">
          {faq.map((f) => (
            <details key={f.q} className="group rounded-2xl bg-[#fffbf3] border border-[#e6d6ba] p-5">
              <summary className="font-semibold text-[#0b5b3b] cursor-pointer list-none flex justify-between items-center">
                {f.q}<span className="text-[#c46a1b] group-open:rotate-45 transition-transform">+</span>
              </summary>
              <p className="text-sm text-[#5c5443] leading-relaxed mt-2">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#0b5b3b] text-[#f7ecdc]/80 text-center px-6 py-10">
        <p className="font-serif text-xl text-[#f7ecdc] mb-1">Dawet Rengganis</p>
        <p className="text-sm mb-4">Dawet Jawa dengan rasa yang bikin kangen.</p>
        <div className="flex gap-4 justify-center text-sm">
          <a href="https://instagram.com/dawet.rengganis" target="_blank" rel="noopener noreferrer" className="underline">@dawet.rengganis</a>
          <a href={waUmum} target="_blank" rel="noopener noreferrer" className="underline">WhatsApp</a>
        </div>
      </footer>
    </main>
  );
}
