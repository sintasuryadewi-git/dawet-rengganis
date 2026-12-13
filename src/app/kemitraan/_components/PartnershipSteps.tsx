import { C } from './theme';

/** SECTION 4 — How Partnership Works. Horizontal stepper (desktop) / vertical (mobile). */
const steps = [
  { no: '01', t: 'Daftar Menjadi Mitra', d: 'Isi formulir pendaftaran dan ikuti proses aktivasi kemitraan.' },
  { no: '02', t: 'Kenali Produk & Materi Promosi', d: 'Pelajari produk Dawet Rengganis dan manfaatkan materi pemasaran yang tersedia.' },
  { no: '03', t: 'Promosikan kepada Pelanggan', d: 'Bagikan informasi produk lewat WhatsApp, media sosial, komunitas, atau jaringan pelangganmu.' },
  { no: '04', t: 'Dapatkan Komisi dari Penjualan', d: 'Pesanan diproses sesuai sistem kemitraan dan komisi diberikan berdasarkan ketentuan program.' },
];

export default function PartnershipSteps() {
  return (
    <section id="cara-kerja" className="max-w-6xl mx-auto px-6 py-16 sm:py-20 scroll-mt-4">
      <h2 className="font-serif text-[1.8rem] sm:text-4xl text-center mb-12" style={{ color: C.forest }}>
        Empat Langkah Mudah Memulai Kemitraan.
      </h2>

      <ol className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 relative">
        {steps.map((s, i) => (
          <li key={s.no} className="relative">
            {/* garis penghubung (desktop) */}
            {i < steps.length - 1 && (
              <span
                className="hidden lg:block absolute top-6 left-[calc(50%+2rem)] right-[-1.25rem] h-px"
                style={{ background: `${C.taupe}66` }}
                aria-hidden="true"
              />
            )}
            <div className="flex lg:flex-col lg:items-center gap-4 lg:text-center">
              <span
                className="shrink-0 w-12 h-12 rounded-full grid place-items-center font-serif text-lg font-bold"
                style={{ background: C.forest, color: C.gold }}
              >
                {s.no}
              </span>
              <div>
                <h3 className="font-bold text-[15px] mb-1" style={{ color: C.forest }}>{s.t}</h3>
                <p className="text-[13px] leading-relaxed" style={{ color: C.brown }}>{s.d}</p>
              </div>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
