'use client';

import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { db, PasarRengganisMedia, DEFAULT_PASAR_RENGGANIS_MEDIA } from '@/lib/db';

// FAQ Items
const FAQ_ITEMS = [
  {
    q: 'Apakah bisa menerbitkan Invoice Resmi, Faktur Pajak, dan SPK / Kontrak Kerja Sama?',
    a: 'Tentu saja bisa. Dawet Rengganis berada di bawah badan usaha resmi yang lengkap dengan legalitas, NPWP, dan rekening bank korporat. Kami siap menerbitkan Surat Penawaran Resmi, Invoice bertempo, Faktur Pajak, serta menandatangani SPK / MoUs sesuai standar pengadaan (procurement) perusahaan Anda.'
  },
  {
    q: 'Berapa minimal pemesanan dan apakah melayani lokasi di luar Surabaya?',
    a: 'Minimal pemesanan paket Pasar Rengganis adalah 50 pax. Kami melayani seluruh wilayah Surabaya, Sidoarjo, dan Gresik tanpa kendala. Untuk wilayah Pasuruan, Mojokerto, Malang, dan sekitarnya di Jawa Timur, kami juga siap hadir dengan penyesuaian biaya logistik transportasi tim.'
  },
  {
    q: 'Bagaimana sistem kerja kupon fisik & co-branding logo kantor kami?',
    a: 'Kami mendesainkan kupon fisik eksklusif seukuran kartu nama dengan menyematkan Logo Perusahaan Anda & Dawet Rengganis. Kupon kami cetak dan serah-terimakan dalam amplop rapi ke meja HRD pada H-3 acara. Karyawan tinggal menukarkannya di booth hari-H, sehingga HRD bebas dari kerepotan absensi atau pendataan manual.'
  },
  {
    q: 'Apakah dawet ramah jam kerja (tidak bikin kantuk / enek)?',
    a: 'Sangat ramah! Dawet Rengganis diracik dengan formula creamy ringan bebas santan kental berlebih, menggunakan 100% gula aren murni dan daun suji pandan asli. Rasanya segar, tidak bikin enek atau begah di perut, sehingga menjadi penyegar (mood booster) terbaik di sela jam kerja karyawan.'
  },
  {
    q: 'Berapa lama durasi tim stand by melayani di kantor kami?',
    a: 'Standar durasi operasional live station adalah 2 hingga 4 jam selama jam acara berlangsung (misal jam istirahat siang 11.30–14.00 atau sore jam 15.00–17.30). Tim kami akan datang 1 jam sebelum acara untuk setup dan langsung membersihkan area (Zero Cleanup) segera setelah acara selesai.'
  },
  {
    q: 'Bagaimana cara mendapatkan paket Tester Cicip Gratis untuk tim HRD/GA?',
    a: 'Cukup klik tombol "Request Tester Gratis" di halaman ini atau hubungi WhatsApp kami. Tim kami akan membawakan paket sample box (5 cup dawet signature) langsung ke kantor Anda tanpa dipungut biaya dan tanpa komitmen pembelian.'
  }
];

export default function PasarRengganisPage() {
  // Media State from CMS / LocalStorage
  const [media, setMedia] = useState<PasarRengganisMedia>(DEFAULT_PASAR_RENGGANIS_MEDIA);

  useEffect(() => {
    // 1. Initial state from local cache
    setMedia(db.getPasarRengganisMedia());

    // 2. Fetch fresh from Supabase
    db.fetchPasarRengganisMedia().then((fresh) => {
      if (fresh) {
        setMedia(fresh);
      }
    }).catch(console.error);

    const handleMediaUpdate = () => {
      setMedia(db.getPasarRengganisMedia());
    };

    window.addEventListener('rengganis_pasar_media_updated', handleMediaUpdate);
    window.addEventListener('storage', handleMediaUpdate);

    return () => {
      window.removeEventListener('rengganis_pasar_media_updated', handleMediaUpdate);
      window.removeEventListener('storage', handleMediaUpdate);
    };
  }, []);

  // Menu Variants Showcase (dynamically using uploaded media)
  const menuVariants = useMemo(() => [
    {
      id: 'original',
      name: 'Original Aren Keraton',
      tag: '01 · Signature',
      desc: 'Racikan resep keraton dengan santan kelapa gurih alami dan kuah gula aren murni yang legit harum.',
      image: media.variantOriginalUrl || DEFAULT_PASAR_RENGGANIS_MEDIA.variantOriginalUrl,
      color: 'from-amber-900/80'
    },
    {
      id: 'pandan',
      name: 'Pandan Suji Segar',
      tag: '02 · Light & Fresh',
      desc: 'Ekstrak daun pandan suji murni, lebih ringan dan bebas santan berlebih untuk teman fokus bekerja.',
      image: media.variantPandanUrl || DEFAULT_PASAR_RENGGANIS_MEDIA.variantPandanUrl,
      color: 'from-emerald-950/80'
    },
    {
      id: 'salted-caramel',
      name: 'Salted Caramel Twist',
      tag: '03 · Modern Fusion',
      desc: 'Kombinasi dawet kenyal berpadu siraman saus karamel gurih manis modern yang sangat disukai generasi muda.',
      image: media.variantSaltedCaramelUrl || DEFAULT_PASAR_RENGGANIS_MEDIA.variantSaltedCaramelUrl,
      color: 'from-amber-950/80'
    },
    {
      id: 'creme-brulee',
      name: 'Creme Brulee Lux',
      tag: '04 · Indulgent',
      desc: 'Sentuhan rasa vanilla custard legit dengan aroma smoky gula aren bakar yang mewah di lidah.',
      image: media.variantCremeBruleeUrl || DEFAULT_PASAR_RENGGANIS_MEDIA.variantCremeBruleeUrl,
      color: 'from-yellow-950/80'
    },
    {
      id: 'taro',
      name: 'Taro Velvet',
      tag: '05 · Creamy Favorite',
      desc: 'Rasa taro manis lembut berpadu kenyalnya butir dawet tradisional, favorit karyawan wanita di kantor.',
      image: media.variantTaroUrl || DEFAULT_PASAR_RENGGANIS_MEDIA.variantTaroUrl,
      color: 'from-purple-950/80'
    }
  ], [media]);

  // Calculator States
  const [paxInput, setPaxInput] = useState<number>(200);
  const [companyName, setCompanyName] = useState<string>('');
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  // Tester Modal States
  const [isTesterModalOpen, setIsTesterModalOpen] = useState(false);
  const [testerPicName, setTesterPicName] = useState('');
  const [testerCompany, setTesterCompany] = useState('');
  const [testerPhone, setTesterPhone] = useState('');
  const [testerAddress, setTesterAddress] = useState('');
  const [testerPreferredDate, setTesterPreferredDate] = useState('');

  // Calculate pricing tier dynamically
  const tier = useMemo(() => {
    const pax = Math.max(50, paxInput || 50);
    if (pax <= 150) {
      return {
        name: 'Pasar Mini',
        badge: 'Skala Divisi / Intimate',
        pricePerPax: 32000,
        stations: '1 Live Station + 1 Pramusaji',
        dawetDesc: 'Live pouring varian signature & klasik',
        snackDesc: '3 Macam Jajan Pasar Pilihan / pax',
        kuponDesc: 'Sistem Kupon Co-Branded Fisik',
        total: pax * 32000
      };
    } else if (pax <= 500) {
      return {
        name: 'Pasar Reguler',
        badge: 'Paling Diminati (Townhall / Bulanan)',
        pricePerPax: 31000,
        stations: '2–3 Live Station + Hingga 3 Pramusaji',
        dawetDesc: 'Full 5 Varian Rasa Lengkap (Bebas Pilih)',
        snackDesc: 'Tampah Jajan Pasar Tradisional Premium',
        kuponDesc: 'Kupon Eksklusif + Laporan Transparansi Akhir',
        total: pax * 31000
      };
    } else {
      return {
        name: 'Pasar Festival',
        badge: 'Festival / Anniversary Besar',
        pricePerPax: 30000,
        stations: 'Pop-Up Kedai Tradisional Multi-Station',
        dawetDesc: 'Full Varian Bebas Diracik + Free Flow Refill',
        snackDesc: 'Display Tampah Megah & Aneka Jajan Pasar',
        kuponDesc: 'Full Service Logistik, Kupon & Supervisor Lapangan',
        total: pax * 30000
      };
    }
  }, [paxInput]);

  // Build WhatsApp inquiry link
  const waInquiryUrl = useMemo(() => {
    const pax = Math.max(50, paxInput || 50);
    const comp = companyName.trim() ? ` dari *${companyName.trim()}*` : '';
    const text = `Halo Tim Dawet Rengganis! 👋\n\nSaya${comp} ingin konsultasi paket corporate *PASAR RENGGANIS*:\n\n• *Paket Rekomendasi:* ${tier.name}\n• *Estimasi Karyawan:* ${pax} pax\n• *Estimasi Biaya:* Rp ${tier.total.toLocaleString('id-ID')} (Rp ${tier.pricePerPax.toLocaleString('id-ID')}/pax)\n• *Fasilitas:* ${tier.stations}, ${tier.dawetDesc}, ${tier.snackDesc}\n\nBoleh kami dijadwalkan kirim *Proposal Resmi* dan pengiriman *Tester Cicip Gratis* ke kantor kami? Terima kasih! 🙏✨`;
    return `https://wa.me/6285231954540?text=${encodeURIComponent(text)}`;
  }, [paxInput, companyName, tier]);

  // Handle Free Tester Submit
  const handleTesterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!testerPicName || !testerCompany || !testerPhone) {
      alert('Mohon lengkapi Nama PIC, Nama Perusahaan, dan Nomor WhatsApp.');
      return;
    }
    const text = `Halo Dawet Rengganis! 🍵✨\n\nSaya ingin mengajukan *Tester Cicip Gratis* untuk tim HRD/GA kantor kami:\n\n• *Nama PIC:* ${testerPicName}\n• *Perusahaan:* ${testerCompany}\n• *No. WhatsApp:* ${testerPhone}\n• *Alamat Kantor:* ${testerAddress || '-'}\n• *Rencana Waktu:* ${testerPreferredDate || 'Fleksibel'}\n\nMohon konfirmasi jadwal pengiriman sample testernya. Terima kasih! 🙏`;
    window.open(`https://wa.me/6285231954540?text=${encodeURIComponent(text)}`, '_blank');
    setIsTesterModalOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#FBF8F1] text-[#2A241D] font-sans antialiased selection:bg-[#C99A45] selection:text-white">
      {/* GLOBAL LUXURY HEADER */}
      <header className="bg-[#173F2B] text-white border-b border-[#285A3E]/60 sticky top-0 z-40 backdrop-blur-md bg-opacity-95">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-18 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-9 h-9 rounded-full border border-[#C99A45] flex items-center justify-center font-serif font-black text-[#E1BD73] text-lg bg-[#214D35] group-hover:scale-105 transition-transform">
              R
            </div>
            <div>
              <span className="font-serif font-bold tracking-widest text-base sm:text-lg text-white group-hover:text-[#E1BD73] transition-colors block leading-tight">
                RENGGANIS
              </span>
              <span className="text-[10px] tracking-wider uppercase text-[#C99A45] font-semibold block">
                Corporate Catering & Live Stall
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-xs uppercase tracking-wider font-semibold text-[#DDD6CA]">
            <a href="#pengalaman" className="hover:text-[#E1BD73] transition-colors">Pengalaman</a>
            <a href="#menu" className="hover:text-[#E1BD73] transition-colors">Pilihan Varian</a>
            <a href="#paket" className="hover:text-[#E1BD73] transition-colors">Paket & Biaya</a>
            <a href="#alur" className="hover:text-[#E1BD73] transition-colors">Alur Kupon</a>
            <a href="#faq" className="hover:text-[#E1BD73] transition-colors">FAQ</a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={() => setIsTesterModalOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 text-xs font-bold bg-[#285A3E] hover:bg-[#214D35] text-[#E1BD73] border border-[#C99A45]/40 px-3.5 py-2 rounded-full transition-all"
            >
              <span>🎁</span>
              <span>Tester Gratis</span>
            </button>
            <a
              href={waInquiryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-[#C99A45] hover:bg-[#b58736] text-[#173F2B] font-black text-xs px-4 sm:px-5 py-2.5 rounded-full transition-all shadow-lg hover:shadow-[#C99A45]/30 hover:scale-[1.02]"
            >
              <span>Chat Tim Corporate</span>
              <span>→</span>
            </a>
          </div>
        </div>
      </header>

      {/* HERO SECTION */}
      <section className="bg-[#173F2B] text-white relative overflow-hidden pt-12 pb-20 sm:pt-16 sm:pb-28">
        {/* Decorative Golden Orbs & Subtle Gradients */}
        <div className="absolute top-0 right-0 w-[550px] h-[550px] bg-[#C99A45]/10 rounded-full blur-3xl pointer-events-none -mr-40 -mt-20"></div>
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-[#285A3E]/40 rounded-full blur-2xl pointer-events-none"></div>

        <div className="max-w-6xl mx-auto px-4 sm:px-6 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            {/* Copywriting */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 bg-[#214D35] border border-[#C99A45]/40 px-3.5 py-1.5 rounded-full">
                <span className="w-2 h-2 rounded-full bg-[#E1BD73] animate-pulse"></span>
                <span className="font-serif italic text-sm text-[#E1BD73]">Pasar Rengganis · Corporate All-In Visit</span>
              </div>

              <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-black leading-[1.08] tracking-tight text-white">
                Apresiasi praktis,<br />
                <span className="text-[#E1BD73] italic">semangat tim</span><br />
                naik drastis.
              </h1>

              <p className="text-base sm:text-lg text-[#DDD6CA] leading-relaxed max-w-xl">
                Cara praktis mengembalikan <em>mood</em> dan produktivitas karyawan di tengah jam kerja. Kami urus semuanya dari A sampai Z — booth, live pouring, sistem kupon co-branded, hingga area bersih kembali.
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-2">
                <a
                  href="#paket"
                  className="inline-flex items-center justify-center gap-2 bg-[#C99A45] hover:bg-[#b58736] text-[#173F2B] font-extrabold text-sm px-7 py-3.5 rounded-full transition-all shadow-xl hover:shadow-[#C99A45]/40 text-center"
                >
                  <span>Hitung Biaya & Pilih Paket</span>
                  <span>↓</span>
                </a>
                <button
                  onClick={() => setIsTesterModalOpen(true)}
                  className="inline-flex items-center justify-center gap-2 bg-transparent hover:bg-white/10 text-white font-bold text-sm border border-white/30 px-6 py-3.5 rounded-full transition-all text-center"
                >
                  <span>Minta Sample Tester Gratis</span>
                  <span>🍵</span>
                </button>
              </div>

              <div className="flex items-center gap-2 text-xs text-[#B7B1A6] pt-1">
                <span className="text-[#E1BD73]">✦</span>
                <span>Terima beres dari kupon sampai bersih-bersih · Khusus Perusahaan & Event di Surabaya Raya</span>
              </div>
            </div>

            {/* Hero Image Card */}
            <div className="lg:col-span-5 relative">
              <div className="relative mx-auto max-w-md bg-gradient-to-b from-[#214D35] to-[#102F20] rounded-[36px] p-6 sm:p-8 border border-[#C99A45]/30 shadow-2xl overflow-hidden">
                <div className="absolute top-0 right-0 bg-[#C99A45] text-[#173F2B] text-[10px] uppercase font-black tracking-widest px-4 py-1.5 rounded-bl-2xl">
                  B2B Corporate Exclusive
                </div>

                <div className="relative h-72 sm:h-80 w-full rounded-2xl overflow-hidden mb-6 group">
                  <Image
                    src={media.heroImageUrl || DEFAULT_PASAR_RENGGANIS_MEDIA.heroImageUrl}
                    alt="Dawet Rengganis Live Stall Station"
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-700"
                    unoptimized
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"></div>
                  <div className="absolute bottom-4 left-4 right-4 text-white">
                    <span className="text-[10px] text-[#E1BD73] uppercase tracking-wider font-bold block mb-0.5">Live Station Bar</span>
                    <span className="font-serif font-bold text-lg leading-snug block">Pengalaman Jajan Pasar Mewah di Kantor</span>
                  </div>
                </div>

                <div className="space-y-3 text-xs text-[#DDD6CA]">
                  <div className="flex items-center justify-between border-b border-white/10 pb-2">
                    <span className="text-[#B7B1A6]">Kapasitas Sajian</span>
                    <span className="font-bold text-white">50 hingga 1.000+ Pax</span>
                  </div>
                  <div className="flex items-center justify-between border-b border-white/10 pb-2">
                    <span className="text-[#B7B1A6]">Format Layanan</span>
                    <span className="font-bold text-white">Live Pouring + Jajan Pasar</span>
                  </div>
                  <div className="flex items-center justify-between border-b border-white/10 pb-2">
                    <span className="text-[#B7B1A6]">Beban Kerja HRD / GA</span>
                    <span className="font-bold text-[#E1BD73]">0% (Nol Beban Panitia)</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PROOF STRIP */}
      <div className="bg-[#214D35] text-white border-y border-[#285A3E] relative z-20 shadow-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-white/10">
            <div className="py-6 px-4 text-center sm:text-left">
              <span className="font-serif font-black text-2xl sm:text-3xl text-[#E1BD73] block mb-1">100%</span>
              <span className="text-xs text-[#DDD6CA] block">Terima beres — tim internal kantor nol pekerjaan</span>
            </div>
            <div className="py-6 px-4 text-center sm:text-left">
              <span className="font-serif font-black text-2xl sm:text-3xl text-[#E1BD73] block mb-1">Food-Safe</span>
              <span className="text-xs text-[#DDD6CA] block">Pramusaji berseragam, sarung tangan & higienis</span>
            </div>
            <div className="py-6 px-4 text-center sm:text-left">
              <span className="font-serif font-black text-2xl sm:text-3xl text-[#E1BD73] block mb-1">5 Varian</span>
              <span className="text-xs text-[#DDD6CA] block">Diracik live segar di hadapan seluruh karyawan</span>
            </div>
            <div className="py-6 px-4 text-center sm:text-left">
              <span className="font-serif font-black text-2xl sm:text-3xl text-[#E1BD73] block mb-1">Zero Cleanup</span>
              <span className="text-xs text-[#DDD6CA] block">Area acara & pantry kantor kembali bersih total</span>
            </div>
          </div>
        </div>
      </div>

      {/* INTRO & 3 PILLARS */}
      <section className="py-20 sm:py-28 bg-[#FBF8F1]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5">
              <span className="text-xs uppercase font-extrabold tracking-widest text-[#C99A45] block mb-3">
                Bukan Sekadar Catering Minuman
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-[#173F2B] leading-tight">
                Anggap kami bagian dari tim acara Anda.
              </h2>
            </div>
            <div className="lg:col-span-7">
              <p className="text-base sm:text-lg text-[#62594E] leading-relaxed">
                Kami menghadirkan pengalaman F&B yang dirancang khusus untuk kebutuhan perusahaan — booth tertata rapi, pramusaji sigap, sistem kupon fisik yang tertib, hingga laporan penukaran transparan di akhir acara. Cocok untuk agenda <strong>Townhall</strong>, <strong>Perayaan Target</strong>, <strong>Employee Appreciation Day</strong>, hingga <strong>Friday Boost</strong> di kantor.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-16 pt-12 border-t border-[#DED4C3]">
            <div className="bg-white p-8 rounded-3xl border border-[#DED4C3] shadow-sm hover:shadow-md transition-shadow relative">
              <span className="text-xs font-black tracking-widest text-[#C99A45] uppercase block mb-4">01 · TERIMA BERES</span>
              <h3 className="font-serif text-2xl font-bold text-[#173F2B] mb-3">Nol Beban Panitia</h3>
              <p className="text-sm text-[#766D60] leading-relaxed">
                Lupakan repotnya mendata pesanan satu per satu atau membersihkan tumpukan sampah setelah acara. Mulai dari kupon hingga area kembali kinclong, tim kami yang tangani.
              </p>
            </div>

            <div className="bg-white p-8 rounded-3xl border border-[#DED4C3] shadow-sm hover:shadow-md transition-shadow relative">
              <span className="text-xs font-black tracking-widest text-[#C99A45] uppercase block mb-4">02 · SEGAR & RINGAN</span>
              <h3 className="font-serif text-2xl font-bold text-[#173F2B] mb-3">Ramah Jam Kerja</h3>
              <p className="text-sm text-[#766D60] leading-relaxed">
                Diracik dengan tekstur creamy ringan yang tidak bikin begah atau mengantuk di meja kerja. Menggunakan 100% gula aren murni dan sari pandan alami sebagai penyegar energi.
              </p>
            </div>

            <div className="bg-white p-8 rounded-3xl border border-[#DED4C3] shadow-sm hover:shadow-md transition-shadow relative">
              <span className="text-xs font-black tracking-widest text-[#C99A45] uppercase block mb-4">03 · LIVE ATTRACTION</span>
              <h3 className="font-serif text-2xl font-bold text-[#173F2B] mb-3">Atraksi di Depan Mata</h3>
              <p className="text-sm text-[#766D60] leading-relaxed">
                Karyawan bebas memilih varian dan menyaksikan proses racikan langsung. Bukan sekadar menerima gelas, melainkan pengalaman berkesan yang mencairkan keakraban kantor.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* LIVE EXPERIENCE SHOWCASE */}
      <section id="pengalaman" className="bg-[#F5EFE3] border-y border-[#DED4C3] overflow-hidden">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
            <div className="lg:col-span-6 relative min-h-[420px] sm:min-h-[560px]">
              <Image
                src={media.experienceImageUrl || DEFAULT_PASAR_RENGGANIS_MEDIA.experienceImageUrl}
                alt="Suasana Karyawan Menikmati Dawet Rengganis"
                fill
                className="object-cover"
                unoptimized
              />
              <div className="absolute inset-0 bg-gradient-to-r from-transparent to-[#F5EFE3]/40"></div>
              <div className="absolute bottom-6 left-6 bg-[#173F2B] text-white px-5 py-3 rounded-2xl text-xs font-bold tracking-wide uppercase shadow-lg border border-[#C99A45]/30">
                Live Pouring Station di Pantry Kantor
              </div>
            </div>

            <div className="lg:col-span-6 p-8 sm:p-14 lg:p-16 space-y-8">
              <div>
                <span className="text-xs uppercase font-black tracking-widest text-[#C99A45] block mb-2">
                  The Rengganis Experience
                </span>
                <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#173F2B] leading-tight">
                  Vibe “jajan siang”, langsung di lobi atau pantry kantor.
                </h2>
                <div className="flex items-start gap-4 p-4 rounded-2xl bg-white/70 border border-[#DED4C3]">
                  <span className="font-serif font-bold text-xl text-[#C99A45] w-8">01</span>
                  <div>
                    <h4 className="font-bold text-[#173F2B] text-sm mb-1">Station Tertata Rapi</h4>
                    <p className="text-xs text-[#70675B] leading-relaxed">Booth branded estetik, tampah jajan pasar tradisional premium, dan dispenser keraton yang mempercantik ruangan kantor.</p>
                  </div>
                </div>

                <div className="flex items-start gap-4 p-4 rounded-2xl bg-white/70 border border-[#DED4C3]">
                  <span className="font-serif font-bold text-xl text-[#C99A45] w-8">02</span>
                  <div>
                    <h4 className="font-bold text-[#173F2B] text-sm mb-1">Pramusaji Profesional & Berseragam</h4>
                    <p className="text-xs text-[#70675B] leading-relaxed">Kru ramah dengan seragam batik modern, sarung tangan higienis, dan alur multi-station agar antrean karyawan mengalir cepat.</p>
                  </div>
                </div>

                <div className="flex items-start gap-4 p-4 rounded-2xl bg-white/70 border border-[#DED4C3]">
                  <span className="font-serif font-bold text-xl text-[#C99A45] w-8">03</span>
                  <div>
                    <h4 className="font-bold text-[#173F2B] text-sm mb-1">Interaksi, Bukan Sekadar Transaksi</h4>
                    <p className="text-xs text-[#70675B] leading-relaxed">Karyawan berinteraksi langsung, memilih varian favorit, dan pulang membawa pengalaman menyenangkan untuk diceritakan.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ALL-INCLUDED SERVICE (6 GRID) */}
      <section className="py-20 sm:py-28 bg-[#173F2B] text-white relative">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end mb-16">
            <div className="lg:col-span-6">
              <span className="text-xs uppercase font-black tracking-widest text-[#E1BD73] block mb-2">
                All-In Experience
              </span>
              <h2 className="font-serif text-3xl sm:text-5xl font-bold text-white leading-tight">
                Satu acara.<br />Semua kami urus.
              </h2>
            </div>
            <div className="lg:col-span-6">
              <p className="text-sm sm:text-base text-[#D8D0C4] leading-relaxed">
                Setiap paket dirancang agar HRD dan Tim GA tidak perlu menjadi panitia tambahan. Produk segar, pramusaji, perlengkapan, sistem kupon, hingga pembersihan pasca-acara sudah termasuk seluruhnya.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <div className="bg-white/5 border border-white/10 rounded-2xl p-5 hover:bg-white/10 transition-colors flex flex-col justify-between min-h-[160px]">
              <span className="text-2xl text-[#E1BD73]">✦</span>
              <div>
                <b className="font-serif text-lg text-white block mb-1">Dawet Fresh</b>
                <span className="text-[11px] text-[#C5BEB3] block">5 Varian racik segar di tempat</span>
              </div>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-2xl p-5 hover:bg-white/10 transition-colors flex flex-col justify-between min-h-[160px]">
              <span className="text-2xl text-[#E1BD73]">◌</span>
              <div>
                <b className="font-serif text-lg text-white block mb-1">Booth Estetik</b>
                <span className="text-[11px] text-[#C5BEB3] block">Branded & cocok untuk lobi kantor</span>
              </div>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-2xl p-5 hover:bg-white/10 transition-colors flex flex-col justify-between min-h-[160px]">
              <span className="text-2xl text-[#E1BD73]">♧</span>
              <div>
                <b className="font-serif text-lg text-white block mb-1">Crew Handal</b>
                <span className="text-[11px] text-[#C5BEB3] block">Pramusaji seragam & food-safe</span>
              </div>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-2xl p-5 hover:bg-white/10 transition-colors flex flex-col justify-between min-h-[160px]">
              <span className="text-2xl text-[#E1BD73]">◇</span>
              <div>
                <b className="font-serif text-lg text-white block mb-1">Kupon Fisik</b>
                <span className="text-[11px] text-[#C5BEB3] block">Co-branded logo kantor Anda</span>
              </div>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-2xl p-5 hover:bg-white/10 transition-colors flex flex-col justify-between min-h-[160px]">
              <span className="text-2xl text-[#E1BD73]">↗</span>
              <div>
                <b className="font-serif text-lg text-white block mb-1">Full Logistik</b>
                <span className="text-[11px] text-[#C5BEB3] block">Setup H-1 jam sampai tuntas</span>
              </div>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-2xl p-5 hover:bg-white/10 transition-colors flex flex-col justify-between min-h-[160px]">
              <span className="text-2xl text-[#E1BD73]">✓</span>
              <div>
                <b className="font-serif text-lg text-white block mb-1">Zero Cleanup</b>
                <span className="text-[11px] text-[#C5BEB3] block">Area kembali bersih tanpa sisa</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4-STEP ALUR KUPON */}
      <section id="alur" className="py-20 sm:py-28 bg-[#FBF8F1]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="max-w-2xl mb-16">
            <span className="text-xs uppercase font-black tracking-widest text-[#C99A45] block mb-2">
              Alur “Terima Beres” Kupon
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-[#173F2B] leading-tight">
              Empat langkah, dan Anda cukup menyaksikan.
            </h2>
            <p className="text-sm sm:text-base text-[#766D60] mt-4">
              Sistem kupon dirancang agar HRD tidak perlu mencatat atau memantau karyawan satu per satu. Semua terstruktur rapi, tertib, dan transparan.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-white p-7 rounded-3xl border border-[#DED4C3] shadow-sm relative flex flex-col justify-between min-h-[260px]">
              <div className="w-12 h-12 rounded-full bg-[#173F2B] text-white font-serif font-bold text-lg flex items-center justify-center mb-6">
                01
              </div>
              <div>
                <h3 className="font-serif font-bold text-xl text-[#173F2B] mb-2">Desain & Cetak</h3>
                <p className="text-xs text-[#766D60] leading-relaxed">
                  Kami buatkan desain kupon estetik seukuran kartu nama dengan logo perusahaan Anda, lalu kami cetak seluruhnya.
                </p>
              </div>
            </div>

            <div className="bg-white p-7 rounded-3xl border border-[#DED4C3] shadow-sm relative flex flex-col justify-between min-h-[260px]">
              <div className="w-12 h-12 rounded-full bg-[#173F2B] text-white font-serif font-bold text-lg flex items-center justify-center mb-6">
                02
              </div>
              <div>
                <h3 className="font-serif font-bold text-xl text-[#173F2B] mb-2">Serah Terima H-3</h3>
                <p className="text-xs text-[#766D60] leading-relaxed">
                  Kupon fisik diantar dalam amplop rapi langsung ke meja HRD/GA untuk dibagikan ke masing-masing ketua divisi.
                </p>
              </div>
            </div>

            <div className="bg-white p-7 rounded-3xl border border-[#DED4C3] shadow-sm relative flex flex-col justify-between min-h-[260px]">
              <div className="w-12 h-12 rounded-full bg-[#173F2B] text-white font-serif font-bold text-lg flex items-center justify-center mb-6">
                03
              </div>
              <div>
                <h3 className="font-serif font-bold text-xl text-[#173F2B] mb-2">Penukaran Hari-H</h3>
                <p className="text-xs text-[#766D60] leading-relaxed">
                  Karyawan menukar kupon di booth. Kupon distempel atau dilubangi bila ingin disimpan sebagai cinderamata acara.
                </p>
              </div>
            </div>

            <div className="bg-white p-7 rounded-3xl border border-[#DED4C3] shadow-sm relative flex flex-col justify-between min-h-[260px]">
              <div className="w-12 h-12 rounded-full bg-[#173F2B] text-white font-serif font-bold text-lg flex items-center justify-center mb-6">
                04
              </div>
              <div>
                <h3 className="font-serif font-bold text-xl text-[#173F2B] mb-2">Laporan Akhir</h3>
                <p className="text-xs text-[#766D60] leading-relaxed">
                  Selesai acara, HRD menerima rekap data ringkas jumlah kupon tertukar sebagai bukti transparansi penyerapan anggaran.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* MENU VARIANTS SHOWCASE */}
      <section id="menu" className="py-20 sm:py-28 bg-[#214D35] text-white relative overflow-hidden">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
            <div>
              <span className="text-xs uppercase font-black tracking-widest text-[#E1BD73] block mb-2">
                Pilihan Varian Signature
              </span>
              <h2 className="font-serif text-3xl sm:text-5xl font-bold text-white leading-tight">
                Lima rasa untuk setiap selera karyawan.
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-[#D5CFC4] max-w-md">
              Setiap varian diracik dengan standar higienis modern dan bahan alami terbaik tanpa pemanis buatan.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {menuVariants.map((item, idx) => (
              <div
                key={item.id}
                className={`group relative rounded-3xl overflow-hidden border border-white/15 bg-[#173F2B] shadow-lg ${
                  idx === 0 ? 'sm:col-span-2 lg:col-span-1' : ''
                }`}
              >
                <div className="relative h-64 w-full overflow-hidden">
                  <Image
                    src={item.image}
                    alt={item.name}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                    unoptimized
                  />
                  <div className={`absolute inset-0 bg-gradient-to-t ${item.color} via-transparent to-transparent`}></div>
                </div>
                <div className="p-6 relative bg-[#173F2B]/95 border-t border-white/10">
                  <span className="text-[10px] uppercase tracking-wider font-extrabold text-[#E1BD73] block mb-1">
                    {item.tag}
                  </span>
                  <h3 className="font-serif font-bold text-xl text-white mb-2">{item.name}</h3>
                  <p className="text-xs text-[#D8D0C4] leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 text-center text-xs text-[#D8D0C4]">
            <span>✨ Semua varian disajikan dalam gelas cup leak-proof dengan sedotan ramah lingkungan.</span>
          </div>
        </div>
      </section>

      {/* PACKAGES & INTERACTIVE BUDGET CALCULATOR */}
      <section id="paket" className="py-20 sm:py-28 bg-[#FBF8F1]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <span className="text-xs uppercase font-black tracking-widest text-[#C99A45] block mb-2">
              Investasi & Skala Acara
            </span>
            <h2 className="font-serif text-3xl sm:text-5xl font-bold text-[#173F2B] leading-tight">
              Satu harga, semua fasilitas sudah termasuk.
            </h2>
            <p className="text-sm sm:text-base text-[#766D60] mt-3">
              Standar porsi tiap paket: <strong>1 cup dawet pilihan + 3 jajan pasar premium / orang</strong>.
            </p>
          </div>

          {/* 3 Package Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-stretch mb-16">
            {/* Card 1: Pasar Mini */}
            <div className="bg-white rounded-3xl p-8 border border-[#DED4C3] shadow-sm flex flex-col justify-between relative hover:border-[#C99A45] transition-colors">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-[#68733D] block mb-2">
                  Skala Kecil / Per Divisi
                </span>
                <h3 className="font-serif text-2xl font-bold text-[#173F2B]">Pasar Mini</h3>
                <span className="text-xs text-[#766D60] block mt-0.5">50 – 150 Pax</span>

                <div className="my-6">
                  <span className="text-[11px] text-[#766D60] block">Mulai dari</span>
                  <div className="flex items-baseline gap-1">
                    <span className="font-serif font-black text-3xl sm:text-4xl text-[#173F2B]">Rp 32.000</span>
                    <span className="text-xs text-[#766D60]">/ pax</span>
                  </div>
                </div>

                <ul className="space-y-3 text-xs text-[#62594E] border-t border-[#DED4C3] pt-6 mb-6">
                  <li className="flex items-center gap-2">
                    <span className="text-[#C99A45]">✓</span>
                    <span>1 Live Station & 1 Pramusaji</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-[#C99A45]">✓</span>
                    <span>Dawet Signature Live Pouring</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-[#C99A45]">✓</span>
                    <span>3 Macam Jajan Pasar Pilihan / pax</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-[#C99A45]">✓</span>
                    <span>Sistem Kupon Co-Branded Perusahaan</span>
                  </li>
                </ul>
              </div>

              <button
                onClick={() => setPaxInput(100)}
                className="w-full text-center text-xs font-bold py-3 rounded-2xl bg-[#F5EFE3] text-[#173F2B] hover:bg-[#173F2B] hover:text-white transition-colors"
              >
                Pilih Estimasi 100 Pax
              </button>
            </div>

            {/* Card 2: Pasar Reguler (Featured) */}
            <div className="bg-[#173F2B] text-white rounded-3xl p-8 border-2 border-[#C99A45] shadow-2xl flex flex-col justify-between relative transform lg:-translate-y-4">
              <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-[#C99A45] text-[#173F2B] text-[10px] uppercase font-black tracking-widest px-4 py-1 rounded-full shadow-md">
                Paling Diminati Perusahaan
              </div>

              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-[#E1BD73] block mb-2 mt-2">
                  Acara Bulanan / Townhall Seluruh Kantor
                </span>
                <h3 className="font-serif text-2xl font-bold text-white">Pasar Reguler</h3>
                <span className="text-xs text-[#DDD6CA] block mt-0.5">151 – 500 Pax</span>

                <div className="my-6">
                  <span className="text-[11px] text-[#DDD6CA] block">Mulai dari</span>
                  <div className="flex items-baseline gap-1">
                    <span className="font-serif font-black text-3xl sm:text-4xl text-[#E1BD73]">Rp 31.000</span>
                    <span className="text-xs text-[#DDD6CA]">/ pax</span>
                  </div>
                </div>

                <ul className="space-y-3 text-xs text-[#DDD6CA] border-t border-white/20 pt-6 mb-6">
                  <li className="flex items-center gap-2">
                    <span className="text-[#E1BD73]">✓</span>
                    <span><strong>2–3 Live Station</strong> (Antrean Mengalir Cepat)</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-[#E1BD73]">✓</span>
                    <span>Hingga 3 Pramusaji & Full 5 Varian</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-[#E1BD73]">✓</span>
                    <span>Tampah Jajan Pasar Tradisional Mewah</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-[#E1BD73]">✓</span>
                    <span>Kupon Eksklusif + Laporan Transparansi Akhir</span>
                  </li>
                </ul>
              </div>

              <button
                onClick={() => setPaxInput(250)}
                className="w-full text-center text-xs font-black py-3.5 rounded-2xl bg-[#C99A45] text-[#173F2B] hover:bg-[#b58736] transition-colors shadow-lg"
              >
                Pilih Estimasi 250 Pax
              </button>
            </div>

            {/* Card 3: Pasar Festival */}
            <div className="bg-white rounded-3xl p-8 border border-[#DED4C3] shadow-sm flex flex-col justify-between relative hover:border-[#C99A45] transition-colors">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-[#68733D] block mb-2">
                  Anniversary / Perayaan Akbar
                </span>
                <h3 className="font-serif text-2xl font-bold text-[#173F2B]">Pasar Festival</h3>
                <span className="text-xs text-[#766D60] block mt-0.5">501+ Pax</span>

                <div className="my-6">
                  <span className="text-[11px] text-[#766D60] block">Mulai dari</span>
                  <div className="flex items-baseline gap-1">
                    <span className="font-serif font-black text-3xl sm:text-4xl text-[#173F2B]">Rp 30.000</span>
                    <span className="text-xs text-[#766D60]">/ pax</span>
                  </div>
                </div>

                <ul className="space-y-3 text-xs text-[#62594E] border-t border-[#DED4C3] pt-6 mb-6">
                  <li className="flex items-center gap-2">
                    <span className="text-[#C99A45]">✓</span>
                    <span>Booth Besar Gaya Kedai Pop-Up Tradisional</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-[#C99A45]">✓</span>
                    <span>Tim Penuh Multi-Station & Supervisor On-Site</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-[#C99A45]">✓</span>
                    <span>Full Varian + Tampah Jajan Pasar Akbar</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-[#C99A45]">✓</span>
                    <span>Prioritas Jadwal & Kustomisasi Branding Booth</span>
                  </li>
                </ul>
              </div>

              <button
                onClick={() => setPaxInput(600)}
                className="w-full text-center text-xs font-bold py-3 rounded-2xl bg-[#F5EFE3] text-[#173F2B] hover:bg-[#173F2B] hover:text-white transition-colors"
              >
                Pilih Estimasi 600 Pax
              </button>
            </div>
          </div>

          {/* INTERACTIVE LIVE CALCULATOR WIDGET */}
          <div className="bg-gradient-to-br from-[#173F2B] to-[#214D35] text-white rounded-3xl p-6 sm:p-10 border border-[#C99A45]/40 shadow-2xl">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-6 space-y-6">
                <div>
                  <span className="text-xs font-bold tracking-widest uppercase text-[#E1BD73] block mb-1">
                    Kalkulator Budget Instan
                  </span>
                  <h3 className="font-serif text-2xl sm:text-3xl font-bold text-white">
                    Berapa jumlah karyawan di kantor Anda?
                  </h3>
                  <p className="text-xs text-[#DDD6CA] mt-1">
                    Geser atau masukkan angka pax untuk melihat estimasi paket dan total investasi yang dibutuhkan.
                  </p>
                </div>

                <div className="space-y-4 bg-black/20 p-5 rounded-2xl border border-white/10">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-[#DDD6CA]">Jumlah Karyawan (Pax):</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min="50"
                        max="2000"
                        step="10"
                        value={paxInput}
                        onChange={(e) => setPaxInput(Math.max(50, parseInt(e.target.value) || 50))}
                        className="w-24 bg-white text-[#173F2B] font-bold text-right px-3 py-1.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#C99A45]"
                      />
                      <span className="text-xs text-[#DDD6CA]">pax</span>
                    </div>
                  </div>

                  <input
                    type="range"
                    min="50"
                    max="1000"
                    step="10"
                    value={paxInput}
                    onChange={(e) => setPaxInput(parseInt(e.target.value))}
                    className="w-full h-2 bg-white/20 rounded-lg appearance-none cursor-pointer accent-[#C99A45]"
                  />

                  <div className="pt-2">
                    <label className="text-[11px] font-semibold text-[#DDD6CA] block mb-1.5">
                      Nama Perusahaan / Instansi (Opsional):
                    </label>
                    <input
                      type="text"
                      placeholder="Contoh: PT Bank Jatim / Dispora"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      className="w-full bg-white/10 border border-white/20 text-white placeholder-white/40 text-xs px-3.5 py-2.5 rounded-xl focus:outline-none focus:ring-1 focus:ring-[#C99A45]"
                    />
                  </div>
                </div>
              </div>

              {/* Live Output Card */}
              <div className="lg:col-span-6 bg-white text-[#173F2B] rounded-2xl p-6 sm:p-8 shadow-xl space-y-4">
                <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-[#C99A45] block">Tier Paket Terpilih</span>
                    <h4 className="font-serif text-xl font-bold text-[#173F2B]">{tier.name}</h4>
                  </div>
                  <span className="bg-[#173F2B] text-[#E1BD73] text-[10px] font-bold px-3 py-1 rounded-full">
                    {tier.badge}
                  </span>
                </div>

                <div className="space-y-2 text-xs text-[#62594E]">
                  <div className="flex justify-between py-1 border-b border-gray-50">
                    <span>Harga Satuan:</span>
                    <span className="font-bold text-[#173F2B]">Rp {tier.pricePerPax.toLocaleString('id-ID')} / pax</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-gray-50">
                    <span>Fasilitas Station:</span>
                    <span className="font-bold text-[#173F2B]">{tier.stations}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-gray-50">
                    <span>Porsi Dawet + Jajan:</span>
                    <span className="font-bold text-[#173F2B]">{paxInput} Dawet + {paxInput * 3} Jajan Pasar</span>
                  </div>
                </div>

                <div className="bg-[#FBF8F1] p-4 rounded-xl border border-[#DED4C3] flex items-baseline justify-between">
                  <span className="text-xs font-bold text-[#766D60]">Estimasi Total Investasi:</span>
                  <div className="text-right">
                    <span className="font-serif font-black text-2xl text-[#173F2B]">
                      Rp {tier.total.toLocaleString('id-ID')}
                    </span>
                    <span className="text-[10px] text-gray-500 block">*Belum termasuk PPN / ongkir luar kota</span>
                  </div>
                </div>

                <a
                  href={waInquiryUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full flex items-center justify-center gap-2 bg-[#173F2B] hover:bg-[#0c2c1d] text-[#E1BD73] font-bold text-xs py-3.5 rounded-xl transition-all shadow-md text-center"
                >
                  <span>💬 Kunci Jadwal / Konsultasi via WhatsApp</span>
                  <span>→</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CORPORATE FAQ ACCORDION */}
      <section id="faq" className="py-20 bg-[#F5EFE3] border-t border-[#DED4C3]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-14">
            <span className="text-xs uppercase font-black tracking-widest text-[#C99A45] block mb-2">
              Pertanyaan Umum
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#173F2B]">
              Hal yang sering ditanyakan HRD & GA
            </h2>
          </div>

          <div className="space-y-4">
            {FAQ_ITEMS.map((faq, idx) => (
              <div
                key={idx}
                className="bg-white rounded-2xl border border-[#DED4C3] shadow-sm overflow-hidden transition-all"
              >
                <button
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  className="w-full text-left px-6 py-4.5 flex items-center justify-between gap-4 font-bold text-sm text-[#173F2B] hover:text-[#C99A45] transition-colors"
                >
                  <span>{faq.q}</span>
                  <span className="text-lg text-[#C99A45] font-serif font-bold">
                    {openFaq === idx ? '−' : '+'}
                  </span>
                </button>
                {openFaq === idx && (
                  <div className="px-6 pb-5 pt-1 text-xs sm:text-sm text-[#62594E] leading-relaxed border-t border-gray-100 bg-[#FBF8F1]">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA SECTION & TESTER CLAIM */}
      <section id="kontak" className="py-20 sm:py-28 bg-[#173F2B] text-white relative overflow-hidden">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-6">
              <span className="text-xs uppercase font-black tracking-widest text-[#E1BD73] block">
                Mari Mulai Hubungan Baik
              </span>
              <h2 className="font-serif text-3xl sm:text-5xl font-bold leading-tight text-white">
                Kami bawa paket tester cicip langsung ke kantor Anda.
              </h2>
              <p className="text-sm sm:text-base text-[#DDD6CA] leading-relaxed max-w-xl">
                Punya alokasi budget khusus atau ingin menentukan tanggal yang pas? Chat kami saja dulu. Kami dengan senang hati mampir ke kantor Anda membawakan 5 cup tester dawet gratis untuk dicicipi bersama tim HRD. Tanpa komitmen.
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
                <a
                  href="https://wa.me/6285231954540?text=Halo%20Dawet%20Rengganis%2C%20saya%20tertarik%20dengan%20paket%20corporate%20Pasar%20Rengganis.%20Boleh%20kirimkan%20proposal%20lengkap%20dan%20jadwal%20tester%20gratis%3F"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 bg-[#C99A45] hover:bg-[#b58736] text-[#173F2B] font-extrabold text-xs sm:text-sm px-6 py-3.5 rounded-full transition-all shadow-lg text-center"
                >
                  <span>WhatsApp: 0852-3195-4540</span>
                  <span>→</span>
                </a>
                <a
                  href="https://instagram.com/dawet.rengganis"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 bg-transparent hover:bg-white/10 text-white font-bold text-xs sm:text-sm border border-white/30 px-6 py-3.5 rounded-full transition-all text-center"
                >
                  <span>Instagram @dawet.rengganis</span>
                </a>
              </div>

              <div className="text-xs text-[#AAA398] pt-4">
                <strong>Dawet Rengganis</strong> · Bratang Gede / Rungkut, Surabaya · Melayani seluruh Jawa Timur
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="bg-white text-[#173F2B] p-7 sm:p-8 rounded-3xl shadow-2xl border border-[#C99A45]/30">
                <div className="text-center mb-6">
                  <span className="text-[10px] uppercase font-bold tracking-widest text-[#C99A45] block">Formulir Undangan</span>
                  <h3 className="font-serif text-xl font-bold text-[#173F2B] mt-1">Undang Kami Bawa Tester</h3>
                  <p className="text-xs text-gray-500 mt-1">Gratis 5 cup sample dawet untuk tim HRD & GA</p>
                </div>

                <form onSubmit={handleTesterSubmit} className="space-y-3.5 text-xs">
                  <div>
                    <label className="font-semibold text-gray-700 block mb-1">Nama PIC HRD / GA *</label>
                    <input
                      type="text"
                      required
                      placeholder="Nama lengkap Anda"
                      value={testerPicName}
                      onChange={(e) => setTesterPicName(e.target.value)}
                      className="w-full bg-[#FBF8F1] border border-[#DED4C3] rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-[#C99A45]"
                    />
                  </div>

                  <div>
                    <label className="font-semibold text-gray-700 block mb-1">Nama Perusahaan / Instansi *</label>
                    <input
                      type="text"
                      required
                      placeholder="Contoh: PT Telkom Akses / Astra"
                      value={testerCompany}
                      onChange={(e) => setTesterCompany(e.target.value)}
                      className="w-full bg-[#FBF8F1] border border-[#DED4C3] rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-[#C99A45]"
                    />
                  </div>

                  <div>
                    <label className="font-semibold text-gray-700 block mb-1">No. WhatsApp Aktif *</label>
                    <input
                      type="tel"
                      required
                      placeholder="0852xxxxxxxx"
                      value={testerPhone}
                      onChange={(e) => setTesterPhone(e.target.value)}
                      className="w-full bg-[#FBF8F1] border border-[#DED4C3] rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-[#C99A45]"
                    />
                  </div>

                  <div>
                    <label className="font-semibold text-gray-700 block mb-1">Alamat Kantor / Kota</label>
                    <input
                      type="text"
                      placeholder="Jl. Basuki Rahmat No. 10, Surabaya"
                      value={testerAddress}
                      onChange={(e) => setTesterAddress(e.target.value)}
                      className="w-full bg-[#FBF8F1] border border-[#DED4C3] rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-[#C99A45]"
                    />
                  </div>

                  <div>
                    <label className="font-semibold text-gray-700 block mb-1">Rencana Tanggal / Waktu Kunjungan</label>
                    <input
                      type="text"
                      placeholder="Contoh: Hari Kamis jam 14.00"
                      value={testerPreferredDate}
                      onChange={(e) => setTesterPreferredDate(e.target.value)}
                      className="w-full bg-[#FBF8F1] border border-[#DED4C3] rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-[#C99A45]"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-[#C99A45] hover:bg-[#b58736] text-[#173F2B] font-black py-3 rounded-xl transition-all shadow-md text-xs mt-2"
                  >
                    🎁 Kirim Permintaan Tester Gratis
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#102F20] text-[#9F998F] py-8 border-t border-[#173F2B] text-xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <strong className="text-[#E1BD73]">DAWET RENGGANIS</strong> · Tradisi. Rasa. Kenangan.
            <span className="block text-[11px] text-[#766D60] mt-0.5">Corporate Digital Brochure · Pasar Rengganis Experience</span>
          </div>
          <div className="flex items-center gap-4 text-[11px]">
            <Link href="/" className="hover:text-white transition-colors">Beranda Utama</Link>
            <span>·</span>
            <Link href="/order" className="hover:text-white transition-colors">Menu Reguler</Link>
            <span>·</span>
            <a href="https://wa.me/6285231954540" target="_blank" rel="noopener noreferrer" className="text-[#E1BD73] hover:underline">
              Customer Support
            </a>
          </div>
        </div>
      </footer>

      {/* STICKY BOTTOM MOBILE ACTION BAR */}
      <div className="md:hidden fixed bottom-0 inset-x-0 bg-[#173F2B] border-t border-[#C99A45]/40 p-3 z-30 shadow-2xl flex items-center gap-2">
        <button
          onClick={() => setIsTesterModalOpen(true)}
          className="flex-1 bg-[#214D35] text-[#E1BD73] border border-[#C99A45]/40 py-2.5 px-3 rounded-xl text-xs font-bold text-center"
        >
          🎁 Tester Gratis
        </button>
        <a
          href={waInquiryUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 bg-[#C99A45] text-[#173F2B] py-2.5 px-3 rounded-xl text-xs font-black text-center shadow-md flex items-center justify-center gap-1"
        >
          <span>💬 Chat WhatsApp</span>
        </a>
      </div>

      {/* MODAL POPUP: REQUEST TESTER GRATIS */}
      {isTesterModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl relative border border-gray-100 z-10 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 mb-5">
              <div>
                <span className="text-[10px] font-bold text-[#C99A45] uppercase tracking-wider">Khusus HRD & GA</span>
                <h3 className="text-xl font-serif font-bold text-[#173F2B] mt-0.5">Klaim Tester Gratis ke Kantor</h3>
              </div>
              <button
                onClick={() => setIsTesterModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 bg-gray-100 p-2 rounded-full text-xs"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-gray-600 mb-4 leading-relaxed">
              Tim Dawet Rengganis akan mengirimkan <strong>5 cup tester dawet segar</strong> langsung ke meja Anda untuk dicicipi bersama panitia. Tanpa biaya & tanpa komitmen!
            </p>

            <form onSubmit={handleTesterSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="font-semibold text-gray-700 block mb-1">Nama PIC *</label>
                <input
                  type="text"
                  required
                  placeholder="Nama lengkap Anda"
                  value={testerPicName}
                  onChange={(e) => setTesterPicName(e.target.value)}
                  className="w-full bg-[#FBF8F1] border border-[#DED4C3] rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-[#C99A45]"
                />
              </div>

              <div>
                <label className="font-semibold text-gray-700 block mb-1">Nama Perusahaan *</label>
                <input
                  type="text"
                  required
                  placeholder="Nama instansi / kantor"
                  value={testerCompany}
                  onChange={(e) => setTesterCompany(e.target.value)}
                  className="w-full bg-[#FBF8F1] border border-[#DED4C3] rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-[#C99A45]"
                />
              </div>

              <div>
                <label className="font-semibold text-gray-700 block mb-1">No. WhatsApp *</label>
                <input
                  type="tel"
                  required
                  placeholder="08xxxxxxxxxx"
                  value={testerPhone}
                  onChange={(e) => setTesterPhone(e.target.value)}
                  className="w-full bg-[#FBF8F1] border border-[#DED4C3] rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-[#C99A45]"
                />
              </div>

              <div>
                <label className="font-semibold text-gray-700 block mb-1">Alamat Kantor</label>
                <input
                  type="text"
                  placeholder="Alamat kantor pengiriman"
                  value={testerAddress}
                  onChange={(e) => setTesterAddress(e.target.value)}
                  className="w-full bg-[#FBF8F1] border border-[#DED4C3] rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-[#C99A45]"
                />
              </div>

              <div>
                <label className="font-semibold text-gray-700 block mb-1">Perkiraan Waktu Kunjungan</label>
                <input
                  type="text"
                  placeholder="Contoh: Hari Jumat jam 10 pagi"
                  value={testerPreferredDate}
                  onChange={(e) => setTesterPreferredDate(e.target.value)}
                  className="w-full bg-[#FBF8F1] border border-[#DED4C3] rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-[#C99A45]"
                />
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setIsTesterModalOpen(false)}
                  className="w-1/3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold py-3 rounded-xl transition-all text-xs"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="w-2/3 bg-[#C99A45] hover:bg-[#b58736] text-[#173F2B] font-black py-3 rounded-xl transition-all shadow-md text-xs"
                >
                  Kirim Pengajuan →
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
