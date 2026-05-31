'use client';
import { useEffect } from 'react';
import Link from 'next/link';

interface ProgramDetailsModalProps {
  isOpen: boolean;
  program: 'adol_dawet' | 'jualan_rumah' | 'affiliate' | null;
  onClose: () => void;
}

export function ProgramDetailsModal({ isOpen, program, onClose }: ProgramDetailsModalProps) {
  // Prevent body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  // Handle escape key to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (!isOpen || !program) return null;

  // Pre-filled WhatsApp numbers & templates
  const waNumber = '6285231954540';
  const getWhatsAppLink = (message: string) => {
    return `https://api.whatsapp.com/send?phone=${waNumber}&text=${encodeURIComponent(message)}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md transition-all duration-300 animate-in fade-in">
      {/* Backdrop Click */}
      <div className="absolute inset-0 cursor-default" onClick={onClose}></div>

      {/* Modal Container */}
      <div className="bg-[#FAF8F5] max-w-2xl w-full rounded-[32px] shadow-2xl border border-gray-150 relative overflow-hidden animate-in slide-in-from-bottom-8 duration-300 max-h-[92vh] flex flex-col z-10 font-sans">
        
        {/* Dynamic Theme Color Strip */}
        <div className={`absolute top-0 left-0 right-0 h-2 bg-gradient-to-r ${
          program === 'adol_dawet' ? 'from-emerald-700 via-teal-600 to-emerald-800' :
          program === 'jualan_rumah' ? 'from-amber-800 via-yellow-700 to-amber-900' :
          'from-indigo-900 via-purple-700 to-indigo-950'
        }`}></div>

        {/* Close Button */}
        <button 
          onClick={onClose}
          className="absolute top-5 right-5 z-20 w-9 h-9 rounded-full bg-white/80 hover:bg-white text-gray-700 hover:text-black font-semibold flex items-center justify-center border border-gray-200/50 shadow-sm transition-all duration-200 hover:scale-105 active:scale-95"
          aria-label="Tutup"
        >
          &times;
        </button>

        {/* Scrollable Content Container */}
        <div className="overflow-y-auto flex-1 p-6 md:p-8">
          
          {/* A. PROGRAM: ADOL DAWET */}
          {program === 'adol_dawet' && (
            <div className="space-y-6">
              {/* Header Banner */}
              <div className="bg-[#0d3c33] rounded-3xl p-6 text-white relative overflow-hidden shadow-md">
                {/* Decorative Pattern Watermark */}
                <div className="absolute right-[-20px] bottom-[-20px] opacity-10 text-[120px] font-serif select-none pointer-events-none">
                  🏛️
                </div>
                <span className="text-[10px] font-bold text-emerald-300 uppercase tracking-widest bg-white/10 px-3 py-1 rounded-full mb-3 inline-block">
                  Catering Adat & Korporat
                </span>
                <h2 className="text-2xl md:text-3xl font-serif font-bold tracking-wide">Paket Adol Dawet</h2>
                <p className="text-xs md:text-sm text-emerald-100 font-light mt-2 leading-relaxed max-w-xl">
                  Tradisi jual dawet pengantin Jawa kini hadir dalam kemasan premium. Dari akad hingga resepsi, dari instansi swasta hingga pemerintahan.
                </p>
              </div>

              {/* Filosofi Section */}
              <div className="bg-[#FAF8F5] border-l-4 border-emerald-700 p-5 rounded-r-2xl shadow-sm border border-gray-100/50">
                <h3 className="text-xs font-bold text-emerald-800 uppercase tracking-wider mb-2 font-serif">
                  🍃 FILOSOFI ADOL DAWET
                </h3>
                <p className="text-xs text-gray-600 font-light leading-relaxed">
                  Dalam adat Jawa, tradisi <em>adol dawet</em> dilakukan oleh pengantin putri bersama ibunya sehari sebelum akad. Dawet yang terjual adalah simbol keberkahan — semakin laris, semakin besar doa untuk kelancaran pernikahan. Tamu membayar dengan koin kreweng (pecahan genteng) sebagai simbol kesederhanaan dan keikhlasan. Rengganis membawa filosofi ini ke dalam pengalaman catering modern yang autentik.
                </p>
              </div>

              {/* Occasion Fit Section */}
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-gray-800 border-b pb-1.5 border-gray-200">
                  Cocok untuk acara apa saja:
                </h3>
                <div className="space-y-2.5">
                  <div className="flex items-start gap-2.5">
                    <span className="text-emerald-700 text-sm mt-0.5">💚</span>
                    <div>
                      <h4 className="text-xs font-bold text-gray-700">Adat Jawa:</h4>
                      <p className="text-xs text-gray-500 font-light mt-0.5">
                        Lamaran, Siraman, Midodareni, Akad, Resepsi, Unduh Mantu, Piton-piton, Tedak Siten.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <span className="text-emerald-700 text-sm mt-0.5">🏢</span>
                    <div>
                      <h4 className="text-xs font-bold text-gray-700">Korporat & Instansi:</h4>
                      <p className="text-xs text-gray-500 font-light mt-0.5">
                        Gathering, HUT perusahaan, acara dinas, seminar, open house kantor.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <span className="text-emerald-700 text-sm mt-0.5">👥</span>
                    <div>
                      <h4 className="text-xs font-bold text-gray-700">Komunitas:</h4>
                      <p className="text-xs text-gray-500 font-light mt-0.5">
                        Arisan besar, reuni, acara RT/RW, pengajian, hajatan informal.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* KPI metrics Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-2">
                <div className="bg-white p-3.5 rounded-2xl border border-gray-150/60 text-center shadow-sm">
                  <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Kapasitas Saji</span>
                  <span className="text-sm font-bold text-gray-800 mt-1 block">100 – 1.000 cup</span>
                  <span className="text-[9px] text-gray-400 font-light mt-0.5 block">Menyesuaikan skala</span>
                </div>
                <div className="bg-white p-3.5 rounded-2xl border border-gray-150/60 text-center shadow-sm">
                  <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Pramusaji</span>
                  <span className="text-sm font-bold text-gray-800 mt-1 block">Kostum Adat</span>
                  <span className="text-[9px] text-gray-400 font-light mt-0.5 block">Hospitality premium</span>
                </div>
                <div className="bg-white p-3.5 rounded-2xl border border-gray-150/60 text-center shadow-sm">
                  <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Booth Acara</span>
                  <span className="text-sm font-bold text-gray-800 mt-1 block">Kayu Ukir</span>
                  <span className="text-[9px] text-gray-400 font-light mt-0.5 block">Tradisional Jawa</span>
                </div>
                <div className="bg-white p-3.5 rounded-2xl border border-gray-150/60 text-center shadow-sm">
                  <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Varian Rasa</span>
                  <span className="text-sm font-bold text-gray-800 mt-1 block">Full Menu</span>
                  <span className="text-[9px] text-gray-400 font-light mt-0.5 block">Bebas pilih selera</span>
                </div>
              </div>

              {/* CTA Action */}
              <div className="pt-4 space-y-3">
                <a 
                  href={getWhatsAppLink('Halo Admin Rengganis, saya ingin bertanya dan konsultasi paket Catering Adol Dawet untuk rencana acara saya...')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3.5 bg-[#25D366] hover:bg-[#20ba5a] active:scale-[0.99] text-white font-bold text-sm rounded-2xl shadow-md shadow-[#25d366]/20 transition-all flex items-center justify-center gap-2"
                >
                  <span>💬</span> Hubungi kami untuk konsultasi acara
                </a>
                <p className="text-center text-[10px] text-gray-400">
                  Nomor WA: <strong>0852-3195-4540</strong> • Respon cepat dalam jam kerja
                </p>
              </div>
            </div>
          )}

          {/* B. PROGRAM: JUALAN DARI RUMAH */}
          {program === 'jualan_rumah' && (
            <div className="space-y-6">
              {/* Header Banner */}
              <div className="bg-[#4b2e0e] rounded-3xl p-6 text-white relative overflow-hidden shadow-md">
                {/* Decorative Pattern Watermark */}
                <div className="absolute right-[-20px] bottom-[-20px] opacity-10 text-[120px] font-serif select-none pointer-events-none">
                  🏠
                </div>
                <span className="text-[10px] font-bold text-amber-300 uppercase tracking-widest bg-white/10 px-3 py-1 rounded-full mb-3 inline-block">
                  Kemitraan Ibu Rumah Tangga
                </span>
                <h2 className="text-2xl md:text-3xl font-serif font-bold tracking-wide">Jualan Dawet dari Rumahmu</h2>
                <p className="text-xs md:text-sm text-amber-100 font-light mt-2 leading-relaxed max-w-xl">
                  Modal kulkas, dapat penghasilan nyata. Rengganis titipkan produk, kamu yang melayani tetangga, kami urus semua sisanya.
                </p>
              </div>

              {/* Cara Kerja Section */}
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-gray-800 border-b pb-1.5 border-gray-200">
                  Cara kerjanya sederhana:
                </h3>
                <div className="space-y-3">
                  <div className="flex gap-3">
                    <span className="text-amber-800 font-bold text-sm mt-0.5">✓</span>
                    <p className="text-xs text-gray-600 font-light leading-relaxed">
                      Kamu menyediakan kulkas di rumah sebagai titipan produk dawet botol Rengganis.
                    </p>
                  </div>
                  <div className="flex gap-3">
                    <span className="text-amber-800 font-bold text-sm mt-0.5">✓</span>
                    <p className="text-xs text-gray-600 font-light leading-relaxed">
                      Rengganis rutin mengisi stok secara berkala, kamu melayani pembeli dari tetangga sekitar.
                    </p>
                  </div>
                  <div className="flex gap-3">
                    <span className="text-amber-800 font-bold text-sm mt-0.5">✓</span>
                    <p className="text-xs text-gray-600 font-light leading-relaxed">
                      Rumahmu difasilitasi banner dan flyer promo resmi dari Rengganis untuk promosi offline.
                    </p>
                  </div>
                  <div className="flex gap-3">
                    <span className="text-amber-800 font-bold text-sm mt-0.5">✓</span>
                    <p className="text-xs text-gray-600 font-light leading-relaxed">
                      Alamatmu didaftarkan secara online di Shopee Food, Grab Food, GoFood, dan website resmi Rengganis.
                    </p>
                  </div>
                  <div className="flex gap-3">
                    <span className="text-amber-800 font-bold text-sm mt-0.5">✓</span>
                    <p className="text-xs text-gray-600 font-light leading-relaxed">
                      Skema bagi hasil yang menguntungkan — tanpa modal produk, tanpa risiko stok tidak laku.
                    </p>
                  </div>
                </div>
              </div>

              {/* KPI metrics Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-2">
                <div className="bg-white p-3.5 rounded-2xl border border-gray-150/60 text-center shadow-sm">
                  <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Modal Awal</span>
                  <span className="text-sm font-bold text-gray-800 mt-1 block">Kulkas Saja</span>
                  <span className="text-[9px] text-gray-400 font-light mt-0.5 block">Produk titip gratis</span>
                </div>
                <div className="bg-white p-3.5 rounded-2xl border border-gray-150/60 text-center shadow-sm">
                  <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Sistem Kerja</span>
                  <span className="text-sm font-bold text-gray-800 mt-1 block">Bagi Hasil</span>
                  <span className="text-[9px] text-gray-400 font-light mt-0.5 block">Tanpa risiko rugi</span>
                </div>
                <div className="bg-white p-3.5 rounded-2xl border border-gray-150/60 text-center shadow-sm">
                  <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Fasilitas</span>
                  <span className="text-sm font-bold text-gray-800 mt-1 block">Banner+Flyer</span>
                  <span className="text-[9px] text-gray-400 font-light mt-0.5 block">Alat promosi resmi</span>
                </div>
                <div className="bg-white p-3.5 rounded-2xl border border-gray-150/60 text-center shadow-sm">
                  <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Platform Online</span>
                  <span className="text-sm font-bold text-gray-800 mt-1 block">4 Platform</span>
                  <span className="text-[9px] text-gray-400 font-light mt-0.5 block">Shopee, Grab, Go, Web</span>
                </div>
              </div>

              {/* Kenapa Program Ini Ada Card */}
              <div className="bg-amber-50/50 p-5 rounded-2xl border border-amber-200/50 shadow-inner">
                <h4 className="text-xs font-bold text-amber-900 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  💡 KENAPA PROGRAM INI ADA
                </h4>
                <p className="text-[11px] text-amber-850 font-light leading-relaxed">
                  Dawet botol Rengganis butuh titik distribusi yang dekat dengan rumah tangga. Ibu rumah tangga yang aktif di lingkungan adalah mitra paling ideal — sudah kenal tetangga, sudah dipercaya, dan punya kulkas. Bersama-sama kita bikin dawet jadi minuman harian keluarga Indonesia.
                </p>
              </div>

              {/* CTA Action */}
              <div className="pt-2 space-y-3">
                <a 
                  href={getWhatsAppLink('Halo Admin Rengganis, saya tertarik mendaftar program Kemitraan Jualan Dawet dari Rumah. Mohon informasi syarat lengkapnya...')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3.5 bg-[#25D366] hover:bg-[#20ba5a] active:scale-[0.99] text-white font-bold text-sm rounded-2xl shadow-md shadow-[#25d366]/20 transition-all flex items-center justify-center gap-2"
                >
                  <span>💬</span> Daftar jadi mitra sekarang
                </a>
              </div>
            </div>
          )}

          {/* C. PROGRAM: RENGGANIS AFFILIATE */}
          {program === 'affiliate' && (
            <div className="space-y-6">
              {/* Header Banner */}
              <div className="bg-[#25185a] rounded-3xl p-6 text-white relative overflow-hidden shadow-md">
                {/* Decorative Pattern Watermark */}
                <div className="absolute right-[-20px] bottom-[-20px] opacity-10 text-[120px] font-serif select-none pointer-events-none">
                  📱
                </div>
                <span className="text-[10px] font-bold text-indigo-300 uppercase tracking-widest bg-white/10 px-3 py-1 rounded-full mb-3 inline-block">
                  Content Creator & Affiliator
                </span>
                <h2 className="text-2xl md:text-3xl font-serif font-bold tracking-wide">Rengganis Affiliate Program</h2>
                <p className="text-xs md:text-sm text-indigo-100 font-light mt-2 leading-relaxed max-w-xl">
                  Konten kamu sudah jalan, sekarang biarkan konten itu ikut menghasilkan. Promosikan dawet botol Rengganis dan dapat komisi nyata.
                </p>
              </div>

              {/* Tiered Commission Grid */}
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-gray-800 border-b pb-1.5 border-gray-200 flex justify-between items-center">
                  <span>Struktur komisi:</span>
                  <span className="text-[10px] text-gray-400 font-light font-sans normal-case">Per botol terjual dalam 1 bulan</span>
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="bg-white p-4 rounded-2xl border border-gray-150 text-center shadow-sm">
                    <span className="text-[10px] text-gray-450 font-bold uppercase tracking-wider block">Pemula</span>
                    <span className="text-[11px] text-gray-400 mt-1 block">1 – 50 botol</span>
                    <span className="text-xl font-bold text-primary mt-1.5 block">Rp 1.000</span>
                    <span className="text-[9px] text-gray-400 font-light block">per botol</span>
                  </div>
                  <div className="bg-white p-4 rounded-2xl border-2 border-indigo-500 text-center shadow-md relative overflow-hidden">
                    <div className="absolute top-0 right-0 left-0 bg-indigo-500 text-[8px] text-white font-bold py-0.5 tracking-wider uppercase">
                      Terbanyak bergabung
                    </div>
                    <span className="text-[10px] text-indigo-700 font-bold uppercase tracking-wider block mt-1.5">Aktif</span>
                    <span className="text-[11px] text-gray-500 mt-1 block">51 – 200 botol</span>
                    <span className="text-2xl font-bold text-indigo-650 mt-1 block">Rp 1.250</span>
                    <span className="text-[9px] text-gray-450 font-medium block">per botol</span>
                  </div>
                  <div className="bg-white p-4 rounded-2xl border border-gray-150 text-center shadow-sm">
                    <span className="text-[10px] text-gray-450 font-bold uppercase tracking-wider block">Top Seller</span>
                    <span className="text-[11px] text-gray-400 mt-1 block">&gt; 200 botol</span>
                    <span className="text-xl font-bold text-primary mt-1.5 block">Rp 1.500</span>
                    <span className="text-[9px] text-gray-400 font-light block">per botol</span>
                  </div>
                </div>
              </div>

              {/* Siapa yang Cocok Section */}
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-gray-800 border-b pb-1.5 border-gray-200">
                  Siapa yang cocok bergabung:
                </h3>
                <div className="space-y-2.5 text-xs text-gray-600 font-light">
                  <div className="flex items-center gap-2">
                    <span className="text-indigo-600 text-sm">✓</span>
                    <p>Affiliator TikTok Shop atau Shopee Affiliate yang sudah aktif berjualan.</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-indigo-600 text-sm">✓</span>
                    <p>Content creator IG Reels atau Shorts dengan niche kuliner, rumah tangga, atau lifestyle.</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-indigo-600 text-sm">✓</span>
                    <p>Micro influencer lokal Surabaya, Sidoarjo, dan Gresik dengan komunitas relevan.</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-indigo-600 text-sm">✓</span>
                    <p>Pelanggan setia Rengganis yang ingin merekomendasikan ke keluarga dan teman.</p>
                  </div>
                </div>
              </div>

              {/* KPI metrics Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-2">
                <div className="bg-white p-3.5 rounded-2xl border border-gray-150/60 text-center shadow-sm">
                  <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Platform Utama</span>
                  <span className="text-xs font-bold text-gray-800 mt-1 block">TikTok • Shopee</span>
                  <span className="text-[9px] text-gray-400 font-light mt-0.5 block">IG & YT Shorts juga</span>
                </div>
                <div className="bg-white p-3.5 rounded-2xl border border-gray-150/60 text-center shadow-sm">
                  <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Produk Utama</span>
                  <span className="text-xs font-bold text-gray-800 mt-1 block">Dawet Botol</span>
                  <span className="text-[9px] text-gray-400 font-light mt-0.5 block">Praktis & siap saji</span>
                </div>
                <div className="bg-white p-3.5 rounded-2xl border border-gray-150/60 text-center shadow-sm">
                  <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Metode Gajian</span>
                  <span className="text-xs font-bold text-gray-800 mt-1 block">Bulanan</span>
                  <span className="text-[9px] text-gray-400 font-light mt-0.5 block">Transfer saldo instan</span>
                </div>
                <div className="bg-white p-3.5 rounded-2xl border border-gray-150/60 text-center shadow-sm">
                  <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Syarat Minimal</span>
                  <span className="text-xs font-bold text-gray-800 mt-1 block">Tidak Ada</span>
                  <span className="text-[9px] text-gray-400 font-light mt-0.5 block">Semua bisa daftar</span>
                </div>
              </div>

              {/* CTA Action */}
              <div className="pt-2 space-y-3">
                <Link href="/affiliate/daftar" onClick={onClose}>
                  <span className="w-full py-3.5 bg-primary hover:bg-primaryHover active:scale-[0.99] text-white font-bold text-sm rounded-2xl shadow-md flex items-center justify-center gap-2 cursor-pointer transition-all">
                    <span>📋</span> Daftar affiliate sekarang
                  </span>
                </Link>
                <p className="text-center text-[10px] text-gray-400">
                  Link afiliasi dan materi konten promosi akan dikirimkan otomatis setelah pendaftaran selesai.
                </p>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
