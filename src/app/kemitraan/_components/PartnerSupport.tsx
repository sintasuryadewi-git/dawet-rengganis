import { C } from './theme';

/** SECTION 6 — Partner Support. Asymmetric grid, bukan deretan card seragam. */
const items = [
  { t: 'Katalog produk', d: 'Daftar varian, ukuran, dan harga yang rapi untuk kamu bagikan ke pelanggan.' },
  { t: 'Foto & materi promosi', d: 'Aset visual produk yang siap kamu pakai di status, feed, atau katalog pribadi.' },
  { t: 'Caption & konten pemasaran', d: 'Konten siap posting dibagikan rutin, jadi kamu tidak perlu bingung menulis sendiri.' },
  { t: 'Informasi produk & harga', d: 'Update varian, stok, dan harga disampaikan lewat kanal mitra.' },
  { t: 'Dukungan pemrosesan pesanan', d: 'Tim kami membantu proses pesanan sesuai ketentuan program kemitraan.' },
  { t: 'Komunitas mitra', d: 'Kanal komunikasi untuk bertanya, berbagi, dan menerima informasi terbaru.' },
];

export default function PartnerSupport() {
  return (
    <section className="max-w-6xl mx-auto px-6 py-16 sm:py-20">
      <div className="grid lg:grid-cols-5 gap-8 lg:gap-12 items-start">
        <div className="lg:col-span-2">
          <p className="text-[11px] tracking-[0.3em] uppercase mb-3" style={{ color: C.gold }}>Dukungan Mitra</p>
          <h2 className="font-serif text-[1.8rem] leading-tight sm:text-4xl mb-4" style={{ color: C.forest }}>
            Kamu Tidak Harus Memulai Semuanya Sendiri.
          </h2>
          <p className="text-[15px] leading-relaxed" style={{ color: C.brown }}>
            Kami memahami bahwa memulai aktivitas penjualan membutuhkan dukungan. Karena itu,
            Dawet Rengganis menyediakan dukungan agar mitra dapat lebih fokus mengenalkan produk
            kepada pelanggan.
          </p>
        </div>

        <ul className="lg:col-span-3 grid sm:grid-cols-2 gap-x-6 gap-y-5">
          {items.map((it) => (
            <li key={it.t} className="pl-5 border-l-2" style={{ borderColor: C.gold }}>
              <h3 className="font-bold text-[15px] mb-1" style={{ color: C.forest }}>{it.t}</h3>
              <p className="text-[13px] leading-relaxed" style={{ color: C.brown }}>{it.d}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
