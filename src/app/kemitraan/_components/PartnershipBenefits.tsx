import { C } from './theme';

/**
 * SECTION 2 — Partnership Value Proposition.
 * Layout editorial asimetris: 1 benefit utama besar + 4 pendukung (bukan 5 card seragam).
 */
const utama = {
  no: '01',
  t: 'Produk Sudah Siap Dipasarkan',
  d: 'Kamu tidak perlu membuat produk sendiri. Dawet Rengganis sudah memiliki produk yang bisa kamu kenalkan kepada calon pelanggan — lengkap dengan varian, kemasan, dan harga yang jelas.',
};

const pendukung = [
  { no: '02', t: 'Tidak Perlu Mengurus Produksi', d: 'Proses produksi ditangani oleh tim Dawet Rengganis.' },
  { no: '03', t: 'Didukung Materi Promosi', d: 'Katalog, foto produk, dan materi pemasaran disediakan untuk membantu aktivitas penjualanmu.' },
  { no: '04', t: 'Dukungan Pemrosesan Pesanan', d: 'Tim kami membantu proses operasional sesuai ketentuan program kemitraan.' },
  { no: '05', t: 'Komunitas Mitra', d: 'Informasi dan dukungan tersedia lewat kanal komunikasi mitra.' },
];

export default function PartnershipBenefits() {
  return (
    <section className="max-w-6xl mx-auto px-6 py-16 sm:py-20">
      <div className="max-w-2xl mb-10">
        <h2 className="font-serif text-[1.8rem] leading-tight sm:text-4xl mb-4" style={{ color: C.forest }}>
          Punya Penghasilan Tambahan Tidak Harus Dimulai dengan Bisnis yang Rumit.
        </h2>
        <p className="text-[15px] leading-relaxed" style={{ color: C.brown }}>
          Memulai usaha tidak selalu berarti harus punya dapur produksi, menyimpan stok, atau
          mengurus pengiriman sendiri. Melalui kemitraan Dawet Rengganis, kamu bisa fokus
          mengenalkan produk dan mendapatkan komisi dari penjualan.
        </p>
      </div>

      <div className="grid lg:grid-cols-5 gap-4">
        {/* Benefit utama */}
        <div className="lg:col-span-2 rounded-[1.75rem] p-7 flex flex-col justify-between" style={{ background: C.forest }}>
          <span className="font-serif text-5xl" style={{ color: `${C.gold}66` }}>{utama.no}</span>
          <div className="mt-8">
            <h3 className="font-serif text-2xl mb-3" style={{ color: C.ivory }}>{utama.t}</h3>
            <p className="text-sm leading-relaxed" style={{ color: '#F7F3E9BB' }}>{utama.d}</p>
          </div>
        </div>

        {/* Benefit pendukung */}
        <div className="lg:col-span-3 grid sm:grid-cols-2 gap-4">
          {pendukung.map((b) => (
            <div key={b.no} className="rounded-[1.5rem] p-6" style={{ background: C.cream, border: `1px solid ${C.taupe}44` }}>
              <span className="font-serif text-2xl" style={{ color: C.gold }}>{b.no}</span>
              <h3 className="font-bold text-[15px] mt-2 mb-1.5" style={{ color: C.forest }}>{b.t}</h3>
              <p className="text-[13px] leading-relaxed" style={{ color: C.brown }}>{b.d}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
