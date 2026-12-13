import { C } from './theme';

/**
 * SECTION 7 — pengganti "Partner Stories".
 * Dokumentasi & testimoni mitra asli belum tersedia, dan brief melarang
 * membuat testimoni/foto/angka fiktif. Section ini memakai komitmen kemitraan
 * yang benar-benar bisa dipertanggungjawabkan.
 */
const komitmen = [
  { t: 'Transparan sejak awal', d: 'Biaya aktivasi, skema komisi, dan area pengiriman kami sampaikan terbuka di halaman ini — tanpa biaya tersembunyi.' },
  { t: 'Produk yang kami buat sendiri', d: 'Dawet Rengganis diproduksi oleh tim kami sendiri, dengan resep dan standar yang kami jaga.' },
  { t: 'Mitra tidak dibiarkan jalan sendiri', d: 'Katalog, konten, dan kanal komunikasi mitra disiapkan agar kamu punya bekal saat mulai menawarkan.' },
  { t: 'Tanpa janji penghasilan', d: 'Kami tidak menjanjikan angka pendapatan tertentu. Hasil bergantung pada usaha dan pesanan yang berhasil diproses.' },
];

export default function PartnershipCommitment() {
  return (
    <section className="py-16 sm:py-20" style={{ background: C.cream }}>
      <div className="max-w-4xl mx-auto px-6">
        <h2 className="font-serif text-[1.8rem] sm:text-4xl text-center mb-3" style={{ color: C.forest }}>
          Komitmen Kemitraan Rengganis.
        </h2>
        <p className="text-center text-[15px] leading-relaxed max-w-2xl mx-auto mb-10" style={{ color: C.brown }}>
          Program kemitraan ini baru dibuka, jadi kami belum menampilkan testimoni mitra. Sebagai
          gantinya, inilah hal-hal yang kami pegang dalam menjalankan kemitraan.
        </p>

        <div className="grid sm:grid-cols-2 gap-4">
          {komitmen.map((k) => (
            <div key={k.t} className="rounded-[1.5rem] p-6" style={{ background: C.ivory, border: `1px solid ${C.taupe}44` }}>
              <h3 className="font-bold text-[15px] mb-2" style={{ color: C.forest }}>{k.t}</h3>
              <p className="text-[13px] leading-relaxed" style={{ color: C.brown }}>{k.d}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
