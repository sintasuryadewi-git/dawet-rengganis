'use client';
import { AdminLayout } from '@/components/AdminLayout';
import { useEffect, useState } from 'react';
import { db, BrandingSettings, PromoBanner, PasarRengganisMedia, DEFAULT_PASAR_RENGGANIS_MEDIA, KemitraanMedia, DEFAULT_KEMITRAAN_MEDIA } from '@/lib/db';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import Image from 'next/image';

const compressImage = (file: File, maxWidth = 1200, maxHeight = 1200, quality = 0.85): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new window.Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);
        
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.onerror = (err) => reject(err);
    };
    reader.onerror = (err) => reject(err);
  });
};

type KemitraanSlot = {
  key: keyof KemitraanMedia;
  no: number;
  judul: string;
  ukuran: string;
  w: number;
  h: number;
  konsep: string;
  dipakai: string;
};

/**
 * Slot foto landing page /kemitraan.
 * Ukuran piksel adalah batas kompresi di sisi klien; foto asli boleh lebih besar.
 */
const KEMITRAAN_SLOTS: KemitraanSlot[] = [
  {
    key: 'heroLandscapeUrl', no: 1, judul: 'Banner hero (lanskap)', ukuran: '2400 x 1200 px · rasio 2:1', w: 2400, h: 1200,
    konsep: 'Botol 150 ml dan 250 ml berjajar di meja kayu, cahaya alami dari samping. Letakkan botol di tengah dengan ruang napas di kiri-kanan — foto tampil melebar penuh di bawah judul.',
    dipakai: 'Bagian paling atas halaman kemitraan',
  },
  {
    key: 'botol150Url', no: 2, judul: 'Kemasan botol 150 ml', ukuran: '1600 x 2000 px · rasio 4:5', w: 1600, h: 2000,
    konsep: 'Satu botol berdiri tegak, label menghadap kamera dan terbaca jelas, latar polos krem atau kayu, bayangan lembut. Tanpa properti yang ramai.',
    dipakai: 'Bagian Produk — menggantikan kotak "foto botol menyusul"',
  },
  {
    key: 'botol250Url', no: 3, judul: 'Kemasan botol 250 ml', ukuran: '1600 x 2000 px · rasio 4:5', w: 1600, h: 2000,
    konsep: 'Sama persis dengan botol 150 ml: sudut, jarak, dan pencahayaan dibuat seragam supaya perbedaan ukuran terlihat jujur saat dibandingkan.',
    dipakai: 'Bagian Produk — menggantikan kotak "foto botol menyusul"',
  },
  {
    key: 'prosesUrl', no: 4, judul: 'Proses produksi', ukuran: '1600 x 1200 px · rasio 4:3', w: 1600, h: 1200,
    konsep: 'Tangan sedang menuang kuah gula aren, menyaring cendol, atau menutup botol. Fokus ke tangan dan bahan, wajah tidak perlu masuk.',
    dipakai: 'Bagian alur kemitraan',
  },
  {
    key: 'komunitasUrl', no: 5, judul: 'Pendampingan mitra', ukuran: '1600 x 1200 px · rasio 4:3', w: 1600, h: 1200,
    konsep: 'Suasana serah terima dus ke mitra, atau meja kerja mitra dengan botol dan ponsel berisi katalog. Hangat dan apa adanya, bukan gaya korporat.',
    dipakai: 'Bagian dukungan untuk mitra',
  },
  {
    key: 'teksturUrl', no: 6, judul: 'Close-up tekstur', ukuran: '1600 x 1600 px · rasio 1:1', w: 1600, h: 1600,
    konsep: 'Sangat dekat: bulir cendol, gula aren mengalir, atau es serut. Dipakai sebagai aksen kecil antar-bagian, jadi detail lebih penting daripada komposisi.',
    dipakai: 'Aksen antar-bagian',
  },
];

export default function BrandingSettingsCMS() {
  // States
  const [branding, setBranding] = useState<BrandingSettings>({
    logoText: '',
    logoLetter: '',
    logoImageUrl: '',
    address: '',
    hours: '',
    qrisImageUrl: '',
    bankAccounts: [],
    affiliateBannerUrl: ''
  });
  
  const [banners, setBanners] = useState<PromoBanner[]>([]);
  const [activeBannerIdx, setActiveBannerIdx] = useState<number>(0);
  
  // Pasar Rengganis Media State
  const [pasarMedia, setPasarMedia] = useState<PasarRengganisMedia>(DEFAULT_PASAR_RENGGANIS_MEDIA);
  
  // Banner Form State
  const [bannerTitle, setBannerTitle] = useState('');
  const [bannerSubtitle, setBannerSubtitle] = useState('');
  const [bannerTag, setBannerTag] = useState('');
  const [bannerImageUrl, setBannerImageUrl] = useState('');
  const [bannerRedirectUrl, setBannerRedirectUrl] = useState('');

  // Multi-Bank Form State
  const [newBankName, setNewBankName] = useState('');
  const [newAccountNumber, setNewAccountNumber] = useState('');
  const [newAccountHolder, setNewAccountHolder] = useState('');

  // Security Form State
  const [adminUsername, setAdminUsername] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [toast, setToast] = useState('');

  const [isSavingPasarMedia, setIsSavingPasarMedia] = useState(false);

  // Foto landing page kemitraan
  const [kemitraanMedia, setKemitraanMedia] = useState<KemitraanMedia>(DEFAULT_KEMITRAAN_MEDIA);
  const [isSavingKemitraanMedia, setIsSavingKemitraanMedia] = useState(false);

  useEffect(() => {
    loadData();
    const creds = db.getAdminCredentials();
    setAdminUsername(creds.username);

    const handleMediaSync = () => {
      setPasarMedia(db.getPasarRengganisMedia());
    };
    const handleKemitraanSync = () => {
      setKemitraanMedia(db.getKemitraanMedia());
    };
    window.addEventListener('rengganis_pasar_media_updated', handleMediaSync);
    window.addEventListener('rengganis_kemitraan_media_updated', handleKemitraanSync);
    return () => {
      window.removeEventListener('rengganis_pasar_media_updated', handleMediaSync);
      window.removeEventListener('rengganis_kemitraan_media_updated', handleKemitraanSync);
    };
  }, []);

  const loadData = async () => {
    const brand = db.getBranding();
    const bans = await db.getPromoBanners();
    const pMedia = await db.fetchPasarRengganisMedia();
    const kMedia = await db.fetchKemitraanMedia();
    setBranding({
      logoText: brand.logoText || 'Dawet Rengganis',
      logoLetter: brand.logoLetter || 'R',
      logoImageUrl: brand.logoImageUrl || '',
      address: brand.address || '',
      hours: brand.hours || '',
      qrisImageUrl: brand.qrisImageUrl || '',
      bankAccounts: brand.bankAccounts || [],
      affiliateBannerUrl: brand.affiliateBannerUrl || ''
    });
    setBanners(bans);
    setPasarMedia(pMedia);
    setKemitraanMedia(kMedia);
    
    if (bans.length > 0) {
      loadBannerIntoForm(bans[0]);
    }
  };

  const loadBannerIntoForm = (banner: PromoBanner) => {
    setBannerTitle(banner.title);
    setBannerSubtitle(banner.subtitle);
    setBannerTag(banner.tag);
    setBannerImageUrl(banner.imageUrl);
    setBannerRedirectUrl(banner.redirectUrl || '');
  };

  const handleActiveBannerChange = (idx: number) => {
    setActiveBannerIdx(idx);
    loadBannerIntoForm(banners[idx]);
  };

  const handleSaveBranding = (e: React.FormEvent) => {
    e.preventDefault();
    db.saveBranding(branding);
    showToast('Identitas gerai, Logo & QRIS berhasil diperbarui!');
  };

  const handleSavePasarMedia = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsSavingPasarMedia(true);
    showToast('⏳ Mengunggah foto ke Supabase Storage & menyimpan...');
    try {
      await db.savePasarRengganisMedia(pasarMedia);
      showToast('🎉 Berhasil! Seluruh gambar Pasar Rengganis tersimpan ke Database Supabase.');
    } catch (err) {
      console.error(err);
      showToast('Gagal menyimpan gambar ke server Supabase.');
    } finally {
      setIsSavingPasarMedia(false);
    }
  };

  const handleSaveKemitraanMedia = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsSavingKemitraanMedia(true);
    showToast('Mengunggah foto kemitraan ke Supabase Storage...');
    try {
      const saved = await db.saveKemitraanMedia(kemitraanMedia);
      setKemitraanMedia(saved);
      showToast('Foto landing page kemitraan tersimpan.');
    } catch (err) {
      console.error(err);
      showToast('Gagal menyimpan foto kemitraan ke server.');
    } finally {
      setIsSavingKemitraanMedia(false);
    }
  };

  const handleUploadKemitraanSlot = async (slot: KemitraanSlot, file: File) => {
    try {
      const compressed = await compressImage(file, slot.w, slot.h, 0.85);
      const updated = { ...kemitraanMedia, [slot.key]: compressed };
      setKemitraanMedia(updated);
      showToast(`Mengunggah "${slot.judul}"...`);
      const saved = await db.saveKemitraanMedia(updated);
      setKemitraanMedia(saved);
      showToast(`Foto "${slot.judul}" tersimpan.`);
    } catch (err) {
      console.error(err);
      showToast(`Gagal mengunggah "${slot.judul}".`);
    }
  };

  const jumlahFotoKemitraan = KEMITRAAN_SLOTS.filter((s) => (kemitraanMedia[s.key] || '').trim() !== '').length;

  const handleAddBank = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBankName || !newAccountNumber || !newAccountHolder) return;
    
    const newBank = {
      id: 'bank-' + Math.random().toString(36).substr(2, 9),
      bankName: newBankName,
      accountNumber: newAccountNumber,
      accountHolder: newAccountHolder
    };
    
    const updatedAccounts = [...(branding.bankAccounts || []), newBank];
    const updatedBranding = { ...branding, bankAccounts: updatedAccounts };
    setBranding(updatedBranding);
    db.saveBranding(updatedBranding);
    
    // Reset Form
    setNewBankName('');
    setNewAccountNumber('');
    setNewAccountHolder('');
    showToast('Rekening bank baru berhasil ditambahkan!');
  };

  const handleRemoveBank = (id: string) => {
    const updatedAccounts = (branding.bankAccounts || []).filter(acc => acc.id !== id);
    const updatedBranding = { ...branding, bankAccounts: updatedAccounts };
    setBranding(updatedBranding);
    db.saveBranding(updatedBranding);
    showToast('Rekening bank berhasil dihapus!');
  };

  const handleSaveBanner = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (banners.length === 0) return;
    const updatedBanners = [...banners];
    updatedBanners[activeBannerIdx] = {
      id: banners[activeBannerIdx].id,
      title: bannerTitle,
      subtitle: bannerSubtitle,
      tag: bannerTag,
      imageUrl: bannerImageUrl,
      couponCode: banners[activeBannerIdx].couponCode,
      redirectUrl: bannerRedirectUrl
    };
    
    db.savePromoBanners(updatedBanners);
    setBanners(updatedBanners);
    showToast(`Banner Promo Slide ${activeBannerIdx + 1} berhasil diperbarui!`);
  };

  const handleAddBanner = () => {
    if (banners.length >= 8) {
      alert('Maksimal banner promo yang diperbolehkan adalah 8 slide.');
      return;
    }
    const newSlide: PromoBanner = {
      id: Math.max(...banners.map(b => b.id), 0) + 1,
      title: 'Promo Baru Rengganis',
      subtitle: 'Keterangan promo menarik baru yang patut dicoba hari ini!',
      imageUrl: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=1000&q=80',
      tag: 'Promo Baru'
    };
    const updated = [...banners, newSlide];
    db.savePromoBanners(updated);
    setBanners(updated);
    setActiveBannerIdx(updated.length - 1);
    loadBannerIntoForm(newSlide);
    showToast('Slide banner baru berhasil ditambahkan!');
  };

  const handleDeleteBanner = (idx: number) => {
    if (banners.length <= 1) {
      alert('Minimal harus memiliki 1 slide banner promo.');
      return;
    }
    if (confirm('Apakah Anda yakin ingin menghapus slide banner promo ini?')) {
      const updated = banners.filter((_, i) => i !== idx);
      db.savePromoBanners(updated);
      setBanners(updated);
      const newActiveIdx = Math.max(0, idx - 1);
      setActiveBannerIdx(newActiveIdx);
      loadBannerIntoForm(updated[newActiveIdx]);
      showToast('Slide banner berhasil dihapus!');
    }
  };

  const handleSaveCredentials = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminUsername) {
      alert('Username tidak boleh kosong!');
      return;
    }
    if (adminPassword && adminPassword !== confirmPassword) {
      alert('Konfirmasi password tidak cocok!');
      return;
    }
    
    const currentCreds = db.getAdminCredentials();
    const updated = {
      username: adminUsername,
      password: adminPassword || currentCreds.password
    };
    db.saveAdminCredentials(updated);
    setAdminPassword('');
    setConfirmPassword('');
    showToast('Kredensial login admin berhasil diperbarui!');
  };

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  return (
    <AdminLayout title="Kelola Media & Branding">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-primary text-ivory border border-gold px-6 py-3 rounded-2xl shadow-xl text-sm font-medium">
          ✨ {toast}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        
        {/* Left Column: Store Identity & Logo Settings */}
        <div className="space-y-8">
          <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm">
            <span className="text-[10px] font-bold text-goldHover uppercase tracking-wider bg-gold/10 px-3 py-1 rounded-full mb-3 inline-block">
              Identitas & Logogram
            </span>
            <h3 className="text-2xl font-serif font-black text-[#04342C] mb-6">Logo & Informasi Outlet</h3>

            <form onSubmit={handleSaveBranding} className="space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <div className="col-span-2">
                  <Input
                    label="Teks Brand Logo"
                    required
                    value={branding.logoText}
                    onChange={(e) => setBranding({ ...branding, logoText: e.target.value })}
                  />
                </div>
                <div>
                  <Input
                    label="Logogram (Inisial)"
                    required
                    maxLength={2}
                    value={branding.logoLetter}
                    onChange={(e) => setBranding({ ...branding, logoLetter: e.target.value })}
                    className="text-center"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-foreground">Gambar Logogram (Rasio 1:1)</label>
                <div className="flex gap-3 items-center">
                  <div className="flex-1">
                    <Input
                      placeholder="https://images.unsplash.com/... atau pilih file"
                      value={branding.logoImageUrl || ''}
                      onChange={(e) => setBranding({ ...branding, logoImageUrl: e.target.value })}
                    />
                  </div>
                  <div className="relative">
                    <input
                      type="file"
                      id="logo-upload"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          try {
                            const compressed = await compressImage(file, 1200, 1200, 0.85);
                            setBranding({ ...branding, logoImageUrl: compressed });
                          } catch (err) {
                            console.error('Gagal mengompresi gambar logo', err);
                          }
                        }
                      }}
                    />
                    <label
                      htmlFor="logo-upload"
                      className="bg-primary text-white hover:bg-primaryHover text-xs font-semibold px-4 py-3.5 rounded-xl cursor-pointer transition-all block text-center shadow-sm shrink-0 whitespace-nowrap"
                    >
                      Pilih File
                    </label>
                  </div>
                </div>
                <p className="text-[10px] text-gray-400">
                  Tempelkan URL gambar atau klik tombol untuk mengunggah file gambar lokal.
                </p>
              </div>

              <Input
                label="Alamat Kedai Fisik"
                required
                value={branding.address}
                onChange={(e) => setBranding({ ...branding, address: e.target.value })}
              />

              <Input
                label="Jam Operasional Kedai"
                required
                value={branding.hours}
                onChange={(e) => setBranding({ ...branding, hours: e.target.value })}
              />

              <div className="pt-2">
                <Button type="submit" variant="primary" className="w-full text-xs">
                  Simpan Identitas & Logo
                </Button>
              </div>
            </form>
          </div>

          {/* Logo Preview Panel */}
          <div className="bg-primary text-ivory rounded-3xl p-6 shadow-md relative overflow-hidden">
            <div className="absolute inset-0 opacity-10 bg-[url('https://www.transparenttextures.com/patterns/batik-subtle.png')] pointer-events-none"></div>
            <h4 className="text-xs font-semibold text-gold uppercase tracking-wider mb-4 relative z-10">Pratinjau Live Header Logo:</h4>
            
            <div className="flex items-center gap-3 relative z-10 bg-white/10 backdrop-blur p-4 rounded-2xl border border-white/10">
              {branding.logoImageUrl ? (
                <div className="w-10 h-10 rounded-full overflow-hidden relative shadow bg-ivory shrink-0 border border-white/20">
                  <Image 
                    src={branding.logoImageUrl} 
                    alt="Logo Preview" 
                    fill 
                    className="object-cover"
                    unoptimized
                  />
                </div>
              ) : (
                <div className="w-10 h-10 rounded-full bg-ivory flex items-center justify-center text-primary font-bold font-serif shadow text-lg shrink-0">
                  {branding.logoLetter || 'R'}
                </div>
              )}
              <div>
                <span className="font-serif font-bold text-lg text-ivory">
                  {branding.logoText || 'Dawet Rengganis'}
                </span>
                <p className="text-[10px] text-gold font-light mt-0.5">
                  📍 {branding.address || 'Alamat Outlet'} | 🕒 {branding.hours || 'Jam Operasional'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Promo Banner Slider Settings */}
        <div className="space-y-8">
          <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm">
            <div className="flex justify-between items-center mb-3">
              <span className="text-[10px] font-bold text-goldHover uppercase tracking-wider bg-gold/10 px-3 py-1 rounded-full">
                Gofood-Style Promo Banners
              </span>
              <span className="text-xs font-semibold text-gray-400">
                {banners.length}/8 Slide Aktif
              </span>
            </div>
            
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-2xl font-serif font-black text-[#04342C]">Kelola Banner Slider</h3>
              <button
                type="button"
                onClick={handleAddBanner}
                disabled={banners.length >= 8}
                className="bg-primary hover:bg-primaryHover disabled:bg-gray-200 disabled:text-gray-400 text-white text-xs font-semibold px-3 py-1.5 rounded-xl transition-all"
              >
                ➕ Tambah Slide
              </button>
            </div>
            
            {/* Banner Toggle Tabs */}
            {banners.length > 0 ? (
              <>
                <div className="flex flex-wrap gap-1.5 bg-gray-50 p-1.5 rounded-2xl mb-6 border border-gray-100 text-xs font-semibold">
                  {banners.map((_, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleActiveBannerChange(idx)}
                      className={`px-3 py-2 rounded-xl transition-all ${
                        activeBannerIdx === idx ? 'bg-primary text-ivory shadow-sm' : 'text-gray-500 hover:text-primary'
                      }`}
                    >
                      Slide {idx + 1}
                    </button>
                  ))}
                </div>

                <form onSubmit={handleSaveBanner} className="space-y-4">
                  <div className="grid grid-cols-3 gap-4">
                    <div className="col-span-2">
                      <Input
                        label="Judul Promo Banner"
                        placeholder="Opsional — kosongkan jika gambar sudah ada teks"
                        value={bannerTitle}
                        onChange={(e) => setBannerTitle(e.target.value)}
                      />
                    </div>
                    <div>
                      <Input
                        label="Label Tag"
                        placeholder="Opsional — Contoh: Diskon"
                        value={bannerTag}
                        onChange={(e) => setBannerTag(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="flex flex-col mb-4">
                    <label className="mb-2 text-sm font-medium text-foreground">Subtitle / Deskripsi Promo</label>
                    <textarea
                      className="px-4 py-3 rounded-lg border bg-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent border-gray-200 text-xs resize-none"
                      placeholder="Opsional — kosongkan jika gambar sudah berisi informasi lengkap"
                      rows={2}
                      value={bannerSubtitle}
                      onChange={(e) => setBannerSubtitle(e.target.value)}
                    />
                  </div>

                  <Input
                    label="Tautan Redirect Klik (Opsional)"
                    placeholder="Contoh: /affiliate/daftar atau https://google.com"
                    value={bannerRedirectUrl}
                    onChange={(e) => setBannerRedirectUrl(e.target.value)}
                  />

                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-medium text-foreground">Foto/Gambar Promo (Slide)</label>
                    <div className="flex gap-3 items-center">
                      <div className="flex-1">
                        <Input
                          placeholder="https://images.unsplash.com/... atau pilih file"
                          required
                          value={bannerImageUrl}
                          onChange={(e) => setBannerImageUrl(e.target.value)}
                        />
                      </div>
                      <div className="relative">
                        <input
                          type="file"
                          id="banner-upload"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              try {
                                const compressed = await compressImage(file, 1200, 600, 0.85);
                                setBannerImageUrl(compressed);
                              } catch (err) {
                                console.error('Gagal mengompresi gambar banner', err);
                              }
                            }
                          }}
                        />
                        <label
                          htmlFor="banner-upload"
                          className="bg-primary text-white hover:bg-primaryHover text-xs font-semibold px-4 py-3.5 rounded-xl cursor-pointer transition-all block text-center shadow-sm shrink-0 whitespace-nowrap"
                        >
                          Pilih File
                        </label>
                      </div>
                    </div>
                    <div className="bg-emerald-50 border border-emerald-200/50 rounded-2xl p-4 mt-2">
                      <p className="text-[10px] text-emerald-800 font-medium leading-relaxed">
                        💡 <strong>Rekomendasi Resolusi</strong>: Gunakan resolusi lebar <strong>1200 x 600 px</strong> (rasio aspek lanskap 2:1). Kami otomatis mengompresi gambar banner ini ke <strong>1200x600 px kualitas 85%</strong> agar tampak menakjubkan dan tajam di layar handphone High-DPI pembeli!
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => handleDeleteBanner(activeBannerIdx)}
                      disabled={banners.length <= 1}
                      className="w-1/3 text-xs bg-red-50 text-red-600 hover:bg-red-100 disabled:opacity-50 disabled:cursor-not-allowed border border-red-100 font-bold py-3 rounded-xl transition-all"
                    >
                      🗑️ Hapus Slide
                    </button>
                    <Button type="submit" variant="primary" className="w-2/3 text-xs bg-gold hover:bg-goldHover text-primary">
                      Simpan Slide {activeBannerIdx + 1}
                    </Button>
                  </div>
                </form>
              </>
            ) : (
              <div className="text-center py-10 bg-gray-50 rounded-3xl border border-dashed border-gray-200">
                <span className="text-3xl block mb-2">📢</span>
                <p className="text-xs text-gray-400 font-light italic">Belum ada slide banner promo aktif.</p>
              </div>
            )}
          </div>

          {/* Banner Preview Card */}
          {bannerImageUrl && (
            <div className="relative w-full h-40 rounded-3xl overflow-hidden shadow border border-gray-100 bg-gray-50">
              <Image 
                src={bannerImageUrl} 
                alt="Banner Live Preview" 
                fill 
                className="object-cover brightness-[0.4]"
                unoptimized
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent"></div>
              
              <div className="absolute bottom-4 left-6 right-6 text-white z-10">
                <span className="bg-gold text-primary font-bold text-[9px] px-2 py-0.5 rounded uppercase tracking-wider mb-2.5 inline-block">
                  {bannerTag || 'Tag'}
                </span>
                <h4 className="text-lg font-serif font-bold mb-1">{bannerTitle || 'Judul Banner'}</h4>
                <p className="text-[10px] text-gray-200 font-light max-w-sm">{bannerSubtitle || 'Deskripsi banner promo'}</p>
              </div>
            </div>
          )}
        </div>

      </div>

      {/* New Section: Dynamic QRIS & Multi-Bank configuration */}
      <div className="mt-10 grid grid-cols-1 lg:grid-cols-2 gap-10 border-t border-gray-100 pt-10">
        
        {/* Card 1: Dynamic QRIS Uploader */}
        <div className="bg-white rounded-3xl p-6.5 border border-gray-150 shadow-sm flex flex-col justify-between">
          <div>
            <span className="text-xs font-bold text-goldHover uppercase tracking-wider bg-gold/10 px-3 py-1 rounded-full mb-3 inline-block">
              Setelan Pembayaran QRIS
            </span>
            <h3 className="text-2xl font-serif font-black text-[#04342C] mb-2">Unggah Barcode QRIS</h3>
            <p className="text-sm text-gray-600 font-normal mb-6">
              Unggah gambar barcode QRIS resmi Anda untuk dipindai otomatis oleh pembeli.
            </p>

            <form onSubmit={handleSaveBranding} className="space-y-6">
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-foreground">File Gambar QRIS Resmi (Rasio 1:1)</label>
                <div className="flex gap-3 items-center">
                  <div className="flex-1">
                    <Input
                      placeholder="https://... atau klik Pilih File untuk mengunggah"
                      value={branding.qrisImageUrl || ''}
                      onChange={(e) => setBranding({ ...branding, qrisImageUrl: e.target.value })}
                    />
                  </div>
                  <div className="relative">
                    <input
                      type="file"
                      id="qris-upload"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          try {
                            const compressed = await compressImage(file, 1200, 1200, 0.85);
                            setBranding({ ...branding, qrisImageUrl: compressed });
                          } catch (err) {
                            console.error('Gagal mengompresi gambar QRIS', err);
                          }
                        }
                      }}
                    />
                    <label
                      htmlFor="qris-upload"
                      className="bg-primary text-white hover:bg-primaryHover text-xs font-semibold px-4 py-3.5 rounded-xl cursor-pointer transition-all block text-center shadow-sm shrink-0 whitespace-nowrap"
                    >
                      Pilih File
                    </label>
                  </div>
                </div>
                <div className="bg-emerald-50 border border-emerald-200/50 rounded-2xl p-4 mt-2">
                  <p className="text-[10px] text-emerald-800 font-medium leading-relaxed">
                    💡 <strong>Rekomendasi Resolusi</strong>: Gunakan resolusi <strong>800 x 800 px</strong> (rasio persegi 1:1, up to 1200 x 1200 px). Sistem kami akan mengompres file dengan kualitas <strong>85% ultra-tajam</strong> secara asinkron agar barcode tetap terbaca sempurna di HP pembeli tanpa membuat web berat!
                  </p>
                </div>
              </div>

              <Button type="submit" variant="primary" className="w-full text-xs">
                Simpan Setelan QRIS
              </Button>
            </form>
          </div>

          {/* Live QRIS Preview */}
          <div className="mt-6 border-t border-gray-50 pt-6">
            <h4 className="text-xs font-semibold text-primary uppercase tracking-wider mb-3">Live Pratinjau QRIS di Success Screen:</h4>
            <div className="bg-gray-50 rounded-2xl p-4 border border-gray-100 flex items-center justify-center gap-6">
              {branding.qrisImageUrl ? (
                <div className="w-28 h-28 bg-white border border-gray-200 rounded-xl relative p-2 shadow-sm shrink-0 overflow-hidden">
                  <Image 
                    src={branding.qrisImageUrl} 
                    alt="QRIS Live Preview" 
                    fill 
                    className="object-contain p-1"
                    unoptimized
                  />
                </div>
              ) : (
                <div className="w-28 h-28 bg-white border border-gray-200 rounded-xl flex items-center justify-center p-2 shadow-inner shrink-0">
                  <div className="text-center text-gray-300">
                    <span className="text-2xl block mb-1">📸</span>
                    <span className="text-[9px] block font-medium">BCA QRIS Fallback</span>
                  </div>
                </div>
              )}
              <div className="text-left">
                <span className="bg-gold text-primary font-bold text-[9px] px-2 py-0.5 rounded uppercase tracking-wider block mb-1 w-max">
                  Pembayaran QRIS
                </span>
                <h5 className="font-serif font-bold text-sm text-primaryHover">Scan QRIS Rengganis</h5>
                <p className="text-[10px] text-gray-400 font-light mt-1">
                  {branding.qrisImageUrl ? 'Menampilkan QRIS kustom unggahan admin.' : 'Menampilkan QRIS default BCA Rengganis.'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Card 2: Multi-Bank Account Management */}
        <div className="bg-white rounded-3xl p-6.5 border border-gray-150 shadow-sm flex flex-col justify-between">
          <div>
            <span className="text-xs font-bold text-goldHover uppercase tracking-wider bg-gold/10 px-3 py-1 rounded-full mb-3 inline-block">
              Multi-Bank Transfer CMS
            </span>
            <h3 className="text-2xl font-serif font-black text-[#04342C] mb-2">Kelola Rekening Bank</h3>
            <p className="text-sm text-gray-600 font-normal mb-6">
              Atur daftar bank tujuan transfer manual. Pembeli akan melihat dan dapat memilih rekening ini saat checkout.
            </p>

            {/* List of Configured Banks */}
            <div className="space-y-3 mb-6 max-h-56 overflow-y-auto pr-1">
              {(branding.bankAccounts || []).length === 0 ? (
                <p className="text-xs text-gray-400 font-light italic text-center py-4 bg-gray-50 rounded-2xl border">
                  Belum ada rekening bank yang dikonfigurasi.
                </p>
              ) : (
                (branding.bankAccounts || []).map((acc) => (
                  <div key={acc.id} className="bg-gray-50 rounded-2xl p-4 border border-gray-100 flex items-center justify-between gap-4">
                    <div className="text-left">
                      <span className="font-bold text-xs text-primary block">{acc.bankName}</span>
                      <span className="font-mono font-bold text-sm text-primaryHover block mt-0.5">{acc.accountNumber}</span>
                      <span className="text-[10px] text-gray-400 font-medium block">a/n {acc.accountHolder}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveBank(acc.id)}
                      className="bg-red-50 hover:bg-red-100 text-red-600 border border-red-100 font-bold text-[10px] px-3 py-2 rounded-xl transition-all"
                    >
                      🗑️ Hapus
                    </button>
                  </div>
                ))
              )}
            </div>

            {/* Form to Add New Bank Account */}
            <form onSubmit={handleAddBank} className="bg-gray-50/50 rounded-2xl p-4 border border-gray-100 space-y-3">
              <span className="text-[9px] font-bold text-primary uppercase tracking-wider block mb-1">Tambah Rekening Baru</span>
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Nama Bank"
                  placeholder="Contoh: Bank Mandiri"
                  required
                  value={newBankName}
                  onChange={(e) => setNewBankName(e.target.value)}
                />
                <Input
                  label="Nomor Rekening"
                  placeholder="Contoh: 14000-xxxx-xxxx"
                  required
                  value={newAccountNumber}
                  onChange={(e) => setNewAccountNumber(e.target.value)}
                />
              </div>
              <Input
                label="Nama Pemilik Rekening (a/n)"
                placeholder="Contoh: Rengganis Surabaya"
                required
                value={newAccountHolder}
                onChange={(e) => setNewAccountHolder(e.target.value)}
              />
              <button
                type="submit"
                className="w-full bg-primary hover:bg-primaryHover text-white font-bold text-xs py-3 rounded-xl transition-all shadow-sm"
              >
                + Tambahkan & Simpan Rekening
              </button>
            </form>
          </div>
        </div>

      </div>

      {/* New Section: Affiliate Landing Page Banner settings */}
      <div className="mt-10 border-t border-gray-100 pt-10">
        <div className="bg-white rounded-3xl p-6.5 border border-gray-150 shadow-sm max-w-4xl">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-4">
            <div>
              <span className="text-xs font-bold text-goldHover uppercase tracking-wider bg-gold/10 px-3 py-1 rounded-full mb-2.5 inline-block">
                Kemitraan Afiliasi Banner
              </span>
              <h3 className="text-2xl font-serif font-black text-[#04342C] mb-1">Setelan Gambar Banner Halaman Afiliasi</h3>
              <p className="text-sm text-gray-600 font-normal">
                Unggah spanduk promo/banner untuk menghiasi bagian atas halaman pendaftaran afiliasi Anda.
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveBranding} className="space-y-6">
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-foreground">File Gambar Banner Afiliasi (Rasio Rekomendasi 1920x640 px)</label>
              <div className="flex gap-3 items-center">
                <div className="flex-1">
                  <Input
                    placeholder="https://... atau klik Pilih File untuk mengunggah"
                    value={branding.affiliateBannerUrl || ''}
                    onChange={(e) => setBranding({ ...branding, affiliateBannerUrl: e.target.value })}
                  />
                </div>
                <div className="relative">
                  <input
                    type="file"
                    id="affiliate-banner-upload"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        try {
                          // Compress with 1920x640 settings to ensure beautiful looks
                          const compressed = await compressImage(file, 1920, 640, 0.85);
                          setBranding({ ...branding, affiliateBannerUrl: compressed });
                        } catch (err) {
                          console.error('Gagal mengompresi gambar banner afiliasi', err);
                        }
                      }
                    }}
                  />
                  <label
                    htmlFor="affiliate-banner-upload"
                    className="bg-primary text-white hover:bg-primaryHover text-xs font-semibold px-4 py-3.5 rounded-xl cursor-pointer transition-all block text-center shadow-sm shrink-0 whitespace-nowrap"
                  >
                    Pilih File
                  </label>
                </div>
              </div>
              <div className="bg-emerald-50 border border-emerald-200/50 rounded-2xl p-4 mt-2">
                <p className="text-[10px] text-emerald-800 font-medium leading-relaxed">
                  💡 <strong>Panduan Banner Afiliasi</strong>: Desain banner Anda harus berukuran aspek rasio 3:1 (<strong>Rasio 1920 x 640 piksel</strong>). Kami mengompresi gambar ini secara otomatis demi akses cepat di HP dan PC pasukan affiliate Anda, lalu menyinkronkannya langsung ke cloud storage Supabase agar tersimpan permanen!
                </p>
              </div>
            </div>

            {/* Live Banner Preview */}
            {branding.affiliateBannerUrl && (
              <div className="space-y-2 mt-4">
                <span className="text-xs font-bold text-gray-500 uppercase tracking-wider block">Pratinjau Live Banner Halaman Afiliasi (Skala Desktop 3:1):</span>
                <div className="relative w-full aspect-[3/1] rounded-2xl overflow-hidden shadow border border-gray-150 bg-gray-50">
                  <Image
                    src={branding.affiliateBannerUrl}
                    alt="Affiliate Program Live Banner Preview"
                    fill
                    className="object-cover"
                    unoptimized
                  />
                  <div className="absolute top-2 left-2 bg-black/50 text-[9px] text-white px-2 py-0.5 rounded font-mono">
                    Rasio Aspek 3:1 (1920x640px)
                  </div>
                </div>
              </div>
            )}

            <Button type="submit" variant="primary" className="text-xs px-6 py-3">
              Simpan Banner Afiliasi
            </Button>
          </form>
        </div>
      </div>

      {/* New Section: Pasar Rengganis Corporate Landing Page Media CMS */}
      <div className="mt-10 border-t border-gray-100 pt-10">
        <div className="bg-white rounded-3xl p-6.5 border-2 border-emerald-900/20 shadow-md max-w-5xl relative overflow-hidden">
          <div className="absolute top-0 right-0 bg-[#C99A45] text-[#173F2B] text-[10px] uppercase font-black tracking-widest px-4 py-1.5 rounded-bl-2xl">
            B2B Landing Page Media
          </div>

          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4 mb-6">
            <div className="max-w-2xl">
              <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider bg-emerald-50 px-3 py-1 rounded-full mb-2.5 inline-block border border-emerald-200">
                Corporate Landing Page CMS
              </span>
              <h3 className="text-2xl font-serif font-black text-[#04342C] mb-1">
                Kelola Aset Gambar "Pasar Rengganis"
              </h3>
              <p className="text-sm text-gray-600 font-normal">
                Sesuaikan seluruh foto yang tampil di landing page <a href="/pasar-rengganis" target="_blank" className="text-emerald-700 font-bold underline hover:text-emerald-900">/pasar-rengganis</a>. Unggah foto langsung dari perangkat Anda atau masukkan URL gambar online.
              </p>
            </div>

            {/* Top Action Buttons */}
            <div className="flex items-center gap-2.5 shrink-0 self-start sm:self-center">
              <button
                type="button"
                disabled={isSavingPasarMedia}
                onClick={() => handleSavePasarMedia()}
                className="bg-[#173F2B] hover:bg-[#0c2c1d] disabled:opacity-50 text-[#E1BD73] font-bold text-xs px-5 py-2.5 rounded-xl transition-all shadow-md flex items-center gap-2 border border-[#C99A45]/30 cursor-pointer"
              >
                <span>{isSavingPasarMedia ? '⏳' : '💾'}</span>
                <span>{isSavingPasarMedia ? 'Mengunggah ke Cloud...' : 'Simpan Perubahan'}</span>
              </button>
              <a
                href="/pasar-rengganis"
                target="_blank"
                className="bg-emerald-50 border border-emerald-200 text-emerald-800 hover:bg-emerald-100 font-bold text-xs px-3.5 py-2.5 rounded-xl transition-all flex items-center gap-1.5"
              >
                <span>Lihat Web</span>
                <span>↗</span>
              </a>
            </div>
          </div>

          <form onSubmit={handleSavePasarMedia} className="space-y-8">
            {/* Section 1: Hero & Experience Images */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Hero Image */}
              <div className="bg-[#FBF8F1] p-5 rounded-2xl border border-[#DED4C3] space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-[#173F2B]">1. Foto Utama Hero Section</label>
                  <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded">
                    Rasio 4:3 (800 x 600 px)
                  </span>
                </div>
                <p className="text-[11px] text-gray-500">
                  Tampil di kartu live station di samping headline utama halaman atas.
                </p>

                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="https://... atau pilih file foto"
                    value={pasarMedia.heroImageUrl}
                    onChange={(e) => setPasarMedia({ ...pasarMedia, heroImageUrl: e.target.value })}
                    className="flex-1 bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-[#C99A45]"
                  />
                  <div className="relative shrink-0">
                    <input
                      type="file"
                      id="hero-img-upload"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          try {
                            const compressed = await compressImage(file, 1200, 900, 0.85);
                            const updated = { ...pasarMedia, heroImageUrl: compressed };
                            setPasarMedia(updated);
                            db.savePasarRengganisMedia(updated);
                            showToast('🎉 Foto Hero Section berhasil diunggah & otomatis disimpan!');
                          } catch (err) {
                            console.error(err);
                            showToast('Gagal memproses gambar hero.');
                          }
                        }
                      }}
                    />
                    <label
                      htmlFor="hero-img-upload"
                      className="bg-[#173F2B] text-white hover:bg-[#0c2c1d] text-xs font-bold px-3 py-2.5 rounded-xl cursor-pointer block text-center shadow-sm"
                    >
                      Pilih Foto
                    </label>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSavePasarMedia()}
                    className="bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold px-3 py-2.5 rounded-xl shrink-0 shadow-sm"
                    title="Simpan URL Hero Image"
                  >
                    Simpan
                  </button>
                </div>

                {pasarMedia.heroImageUrl && (
                  <div className="relative w-full h-44 rounded-xl overflow-hidden border border-gray-200 bg-gray-100 mt-2">
                    <Image
                      src={pasarMedia.heroImageUrl}
                      alt="Hero Preview"
                      fill
                      className="object-cover"
                      unoptimized
                    />
                  </div>
                )}
              </div>

              {/* Experience Section Image */}
              <div className="bg-[#FBF8F1] p-5 rounded-2xl border border-[#DED4C3] space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-[#173F2B]">2. Foto Suasana Live Station (Experience)</label>
                  <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded">
                    Rasio 5:4 (1000 x 800 px)
                  </span>
                </div>
                <p className="text-[11px] text-gray-500">
                  Tampil pada section *The Rengganis Experience* (suasana jajan siang di kantor).
                </p>

                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="https://... atau pilih file foto"
                    value={pasarMedia.experienceImageUrl}
                    onChange={(e) => setPasarMedia({ ...pasarMedia, experienceImageUrl: e.target.value })}
                    className="flex-1 bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-[#C99A45]"
                  />
                  <div className="relative shrink-0">
                    <input
                      type="file"
                      id="exp-img-upload"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          try {
                            const compressed = await compressImage(file, 1200, 960, 0.85);
                            const updated = { ...pasarMedia, experienceImageUrl: compressed };
                            setPasarMedia(updated);
                            db.savePasarRengganisMedia(updated);
                            showToast('🎉 Foto Suasana Live Station berhasil diunggah & otomatis disimpan!');
                          } catch (err) {
                            console.error(err);
                            showToast('Gagal memproses gambar suasana.');
                          }
                        }
                      }}
                    />
                    <label
                      htmlFor="exp-img-upload"
                      className="bg-[#173F2B] text-white hover:bg-[#0c2c1d] text-xs font-bold px-3 py-2.5 rounded-xl cursor-pointer block text-center shadow-sm"
                    >
                      Pilih Foto
                    </label>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSavePasarMedia()}
                    className="bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold px-3 py-2.5 rounded-xl shrink-0 shadow-sm"
                    title="Simpan URL Experience Image"
                  >
                    Simpan
                  </button>
                </div>

                {pasarMedia.experienceImageUrl && (
                  <div className="relative w-full h-44 rounded-xl overflow-hidden border border-gray-200 bg-gray-100 mt-2">
                    <Image
                      src={pasarMedia.experienceImageUrl}
                      alt="Experience Preview"
                      fill
                      className="object-cover"
                      unoptimized
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Section 2: 5 Varian Rasa Dawet Showcase */}
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-gray-200 pb-2 gap-2">
                <div>
                  <h4 className="font-serif font-bold text-lg text-[#173F2B]">
                    Foto 5 Pilihan Varian Rasa (Rekomendasi: 800 x 600 px / Rasio 4:3)
                  </h4>
                  <span className="text-xs text-gray-500">Tampil di menu showcase varian landing page</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleSavePasarMedia()}
                  className="text-xs bg-[#173F2B] hover:bg-[#0c2c1d] text-[#E1BD73] font-bold px-3.5 py-1.5 rounded-lg shrink-0 self-start sm:self-auto shadow-sm"
                >
                  💾 Simpan Semua
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* 1. Original */}
                <div className="bg-[#FBF8F1] p-4 rounded-2xl border border-[#DED4C3] space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#173F2B]">1. Original Aren Keraton</span>
                    <span className="text-[9px] text-gray-500">800x600 px</span>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={pasarMedia.variantOriginalUrl}
                      onChange={(e) => setPasarMedia({ ...pasarMedia, variantOriginalUrl: e.target.value })}
                      placeholder="URL foto..."
                      className="flex-1 bg-white border border-gray-200 rounded-xl px-2.5 py-1.5 text-xs focus:outline-none"
                    />
                    <label className="bg-[#173F2B] hover:bg-[#0c2c1d] text-white text-[11px] font-bold px-2.5 py-1.5 rounded-xl cursor-pointer shrink-0">
                      Upload
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const c = await compressImage(file, 800, 600);
                            const updated = { ...pasarMedia, variantOriginalUrl: c };
                            setPasarMedia(updated);
                            db.savePasarRengganisMedia(updated);
                            showToast('🎉 Foto Varian Original berhasil diunggah & disimpan!');
                          }
                        }}
                      />
                    </label>
                  </div>
                  {pasarMedia.variantOriginalUrl && (
                    <div className="relative h-28 rounded-lg overflow-hidden border border-gray-200">
                      <Image src={pasarMedia.variantOriginalUrl} alt="Original" fill className="object-cover" unoptimized />
                    </div>
                  )}
                </div>

                {/* 2. Pandan */}
                <div className="bg-[#FBF8F1] p-4 rounded-2xl border border-[#DED4C3] space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#173F2B]">2. Pandan Suji Segar</span>
                    <span className="text-[9px] text-gray-500">800x600 px</span>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={pasarMedia.variantPandanUrl}
                      onChange={(e) => setPasarMedia({ ...pasarMedia, variantPandanUrl: e.target.value })}
                      placeholder="URL foto..."
                      className="flex-1 bg-white border border-gray-200 rounded-xl px-2.5 py-1.5 text-xs focus:outline-none"
                    />
                    <label className="bg-[#173F2B] hover:bg-[#0c2c1d] text-white text-[11px] font-bold px-2.5 py-1.5 rounded-xl cursor-pointer shrink-0">
                      Upload
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const c = await compressImage(file, 800, 600);
                            const updated = { ...pasarMedia, variantPandanUrl: c };
                            setPasarMedia(updated);
                            db.savePasarRengganisMedia(updated);
                            showToast('🎉 Foto Varian Pandan berhasil diunggah & disimpan!');
                          }
                        }}
                      />
                    </label>
                  </div>
                  {pasarMedia.variantPandanUrl && (
                    <div className="relative h-28 rounded-lg overflow-hidden border border-gray-200">
                      <Image src={pasarMedia.variantPandanUrl} alt="Pandan" fill className="object-cover" unoptimized />
                    </div>
                  )}
                </div>

                {/* 3. Salted Caramel */}
                <div className="bg-[#FBF8F1] p-4 rounded-2xl border border-[#DED4C3] space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#173F2B]">3. Salted Caramel Twist</span>
                    <span className="text-[9px] text-gray-500">800x600 px</span>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={pasarMedia.variantSaltedCaramelUrl}
                      onChange={(e) => setPasarMedia({ ...pasarMedia, variantSaltedCaramelUrl: e.target.value })}
                      placeholder="URL foto..."
                      className="flex-1 bg-white border border-gray-200 rounded-xl px-2.5 py-1.5 text-xs focus:outline-none"
                    />
                    <label className="bg-[#173F2B] hover:bg-[#0c2c1d] text-white text-[11px] font-bold px-2.5 py-1.5 rounded-xl cursor-pointer shrink-0">
                      Upload
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const c = await compressImage(file, 800, 600);
                            const updated = { ...pasarMedia, variantSaltedCaramelUrl: c };
                            setPasarMedia(updated);
                            db.savePasarRengganisMedia(updated);
                            showToast('🎉 Foto Varian Salted Caramel berhasil diunggah & disimpan!');
                          }
                        }}
                      />
                    </label>
                  </div>
                  {pasarMedia.variantSaltedCaramelUrl && (
                    <div className="relative h-28 rounded-lg overflow-hidden border border-gray-200">
                      <Image src={pasarMedia.variantSaltedCaramelUrl} alt="Salted Caramel" fill className="object-cover" unoptimized />
                    </div>
                  )}
                </div>

                {/* 4. Creme Brulee */}
                <div className="bg-[#FBF8F1] p-4 rounded-2xl border border-[#DED4C3] space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#173F2B]">4. Creme Brulee Lux</span>
                    <span className="text-[9px] text-gray-500">800x600 px</span>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={pasarMedia.variantCremeBruleeUrl}
                      onChange={(e) => setPasarMedia({ ...pasarMedia, variantCremeBruleeUrl: e.target.value })}
                      placeholder="URL foto..."
                      className="flex-1 bg-white border border-gray-200 rounded-xl px-2.5 py-1.5 text-xs focus:outline-none"
                    />
                    <label className="bg-[#173F2B] hover:bg-[#0c2c1d] text-white text-[11px] font-bold px-2.5 py-1.5 rounded-xl cursor-pointer shrink-0">
                      Upload
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const c = await compressImage(file, 800, 600);
                            const updated = { ...pasarMedia, variantCremeBruleeUrl: c };
                            setPasarMedia(updated);
                            db.savePasarRengganisMedia(updated);
                            showToast('🎉 Foto Varian Creme Brulee berhasil diunggah & disimpan!');
                          }
                        }}
                      />
                    </label>
                  </div>
                  {pasarMedia.variantCremeBruleeUrl && (
                    <div className="relative h-28 rounded-lg overflow-hidden border border-gray-200">
                      <Image src={pasarMedia.variantCremeBruleeUrl} alt="Creme Brulee" fill className="object-cover" unoptimized />
                    </div>
                  )}
                </div>

                {/* 5. Taro Velvet */}
                <div className="bg-[#FBF8F1] p-4 rounded-2xl border border-[#DED4C3] space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#173F2B]">5. Taro Velvet</span>
                    <span className="text-[9px] text-gray-500">800x600 px</span>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={pasarMedia.variantTaroUrl}
                      onChange={(e) => setPasarMedia({ ...pasarMedia, variantTaroUrl: e.target.value })}
                      placeholder="URL foto..."
                      className="flex-1 bg-white border border-gray-200 rounded-xl px-2.5 py-1.5 text-xs focus:outline-none"
                    />
                    <label className="bg-[#173F2B] hover:bg-[#0c2c1d] text-white text-[11px] font-bold px-2.5 py-1.5 rounded-xl cursor-pointer shrink-0">
                      Upload
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const c = await compressImage(file, 800, 600);
                            const updated = { ...pasarMedia, variantTaroUrl: c };
                            setPasarMedia(updated);
                            db.savePasarRengganisMedia(updated);
                            showToast('🎉 Foto Varian Taro Velvet berhasil diunggah & disimpan!');
                          }
                        }}
                      />
                    </label>
                  </div>
                  {pasarMedia.variantTaroUrl && (
                    <div className="relative h-28 rounded-lg overflow-hidden border border-gray-200">
                      <Image src={pasarMedia.variantTaroUrl} alt="Taro" fill className="object-cover" unoptimized />
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-gray-100">
              <div className="flex items-center gap-3">
                <button
                  type="submit"
                  disabled={isSavingPasarMedia}
                  className="bg-[#173F2B] hover:bg-[#0c2c1d] disabled:opacity-50 text-[#E1BD73] font-bold text-xs px-6 py-3 rounded-xl transition-all shadow-md flex items-center gap-2 cursor-pointer border border-[#C99A45]/30"
                >
                  <span>{isSavingPasarMedia ? '⏳' : '💾'}</span>
                  <span>{isSavingPasarMedia ? 'Mengunggah & Menyimpan ke Cloud...' : 'Simpan Semua Perubahan Gambar'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (confirm('Kembalikan semua gambar ke foto default bawaan?')) {
                      setPasarMedia(DEFAULT_PASAR_RENGGANIS_MEDIA);
                      db.savePasarRengganisMedia(DEFAULT_PASAR_RENGGANIS_MEDIA);
                      showToast('Gambar Pasar Rengganis dikembalikan ke default.');
                    }
                  }}
                  className="bg-gray-100 hover:bg-gray-200 text-gray-600 font-bold text-xs px-4 py-3 rounded-xl transition-all cursor-pointer"
                >
                  Reset ke Default
                </button>
              </div>

              <a
                href="/pasar-rengganis"
                target="_blank"
                className="text-xs font-bold text-emerald-800 hover:text-emerald-950 underline flex items-center gap-1"
              >
                <span>Lihat Halaman Pasar Rengganis</span>
                <span>↗</span>
              </a>
            </div>
          </form>
        </div>
      </div>

      {/* New Section: Foto Landing Page Kemitraan */}
      <div className="mt-10 border-t border-gray-100 pt-10">
        <div className="bg-white rounded-3xl p-6.5 border-2 border-emerald-900/20 shadow-md max-w-5xl relative overflow-hidden">
          <div className="absolute top-0 right-0 bg-[#C99A45] text-[#173F2B] text-[10px] uppercase font-black tracking-widest px-4 py-1.5 rounded-bl-2xl">
            Foto Halaman Kemitraan
          </div>

          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4 mb-6">
            <div className="max-w-2xl">
              <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider bg-emerald-50 px-3 py-1 rounded-full mb-2.5 inline-block border border-emerald-200">
                {jumlahFotoKemitraan} dari {KEMITRAAN_SLOTS.length} foto terisi
              </span>
              <h3 className="text-2xl font-serif font-black text-[#04342C] mb-1">
                Unggah Foto Halaman Kemitraan
              </h3>
              <p className="text-sm text-gray-600 font-normal">
                Foto di bawah ini tampil di{' '}
                <a href="/kemitraan" target="_blank" className="text-emerald-700 font-bold underline hover:text-emerald-900">/kemitraan</a>.
                Selama sebuah slot masih kosong, halaman memakai placeholder apa adanya — bukan foto pengganti yang tidak mewakili produk.
              </p>
            </div>

            <div className="flex items-center gap-2.5 shrink-0 self-start sm:self-center">
              <button
                type="button"
                disabled={isSavingKemitraanMedia}
                onClick={() => handleSaveKemitraanMedia()}
                className="bg-[#173F2B] hover:bg-[#0c2c1d] disabled:opacity-50 text-[#E1BD73] font-bold text-xs px-5 py-2.5 rounded-xl transition-all shadow-md flex items-center gap-2 border border-[#C99A45]/30 cursor-pointer"
              >
                <span>{isSavingKemitraanMedia ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
              </button>
              <a
                href="/kemitraan"
                target="_blank"
                className="bg-emerald-50 border border-emerald-200 text-emerald-800 hover:bg-emerald-100 font-bold text-xs px-3.5 py-2.5 rounded-xl transition-all flex items-center gap-1.5"
              >
                <span>Lihat Web</span>
                <span>&#8599;</span>
              </a>
            </div>
          </div>

          <div className="bg-[#FBF8F1] border border-[#DED4C3] rounded-2xl p-4 mb-6 text-xs text-gray-700 leading-relaxed">
            <b className="text-[#173F2B]">Panduan singkat memotret.</b> Pakai cahaya matahari tidak langsung (dekat jendela, pagi atau sore),
            jangan lampu kuning ruangan. Latar polos satu warna: krem, kayu, atau kain linen. Potret dari ketinggian label, bukan dari atas.
            Kirim file aslinya — sistem yang akan mengecilkan ukurannya. Hindari tulisan, bingkai, dan filter berwarna.
          </div>

          <form onSubmit={handleSaveKemitraanMedia} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {KEMITRAAN_SLOTS.map((slot) => {
                const nilai = kemitraanMedia[slot.key] || '';
                return (
                  <div key={slot.key} className="bg-[#FBF8F1] p-5 rounded-2xl border border-[#DED4C3] space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="text-sm font-bold text-[#173F2B]">{slot.no}. {slot.judul}</span>
                        <p className="text-[10.5px] text-gray-500 mt-0.5">{slot.ukuran}</p>
                      </div>
                      <span
                        className={
                          nilai
                            ? 'text-[9.5px] font-bold uppercase tracking-wider px-2 py-1 rounded-full bg-emerald-100 text-emerald-800 shrink-0'
                            : 'text-[9.5px] font-bold uppercase tracking-wider px-2 py-1 rounded-full bg-amber-100 text-amber-800 shrink-0'
                        }
                      >
                        {nilai ? 'Terisi' : 'Kosong'}
                      </span>
                    </div>

                    <p className="text-[11.5px] text-gray-600 leading-relaxed">{slot.konsep}</p>
                    <p className="text-[10.5px] text-gray-500 italic">Dipakai di: {slot.dipakai}</p>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={nilai}
                        onChange={(e) => setKemitraanMedia({ ...kemitraanMedia, [slot.key]: e.target.value })}
                        placeholder="Tempel URL foto, atau unggah"
                        className="flex-1 min-w-0 bg-white border border-gray-200 rounded-xl px-2.5 py-1.5 text-xs focus:outline-none"
                      />
                      <label className="bg-[#173F2B] hover:bg-[#0c2c1d] text-white text-[11px] font-bold px-2.5 py-1.5 rounded-xl cursor-pointer shrink-0 flex items-center">
                        Unggah
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (file) await handleUploadKemitraanSlot(slot, file);
                            e.target.value = '';
                          }}
                        />
                      </label>
                    </div>

                    {nilai ? (
                      <div className="relative h-36 rounded-lg overflow-hidden border border-gray-200 bg-white">
                        <Image src={nilai} alt={slot.judul} fill className="object-cover" unoptimized />
                      </div>
                    ) : (
                      <div className="h-36 rounded-lg border border-dashed border-[#C7B89C] bg-white/60 flex items-center justify-center text-[11px] text-gray-400 text-center px-4">
                        Belum ada foto — halaman memakai placeholder
                      </div>
                    )}

                    {nilai && (
                      <button
                        type="button"
                        onClick={async () => {
                          if (!confirm(`Hapus foto "${slot.judul}" dari halaman kemitraan?`)) return;
                          const updated = { ...kemitraanMedia, [slot.key]: '' };
                          setKemitraanMedia(updated);
                          await db.saveKemitraanMedia(updated);
                          showToast(`Foto "${slot.judul}" dihapus.`);
                        }}
                        className="text-[11px] font-bold text-red-600 hover:text-red-800 underline"
                      >
                        Hapus foto ini
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-gray-100">
              <button
                type="submit"
                disabled={isSavingKemitraanMedia}
                className="bg-[#173F2B] hover:bg-[#0c2c1d] disabled:opacity-50 text-[#E1BD73] font-bold text-xs px-6 py-3 rounded-xl transition-all shadow-md cursor-pointer border border-[#C99A45]/30"
              >
                {isSavingKemitraanMedia ? 'Mengunggah & Menyimpan...' : 'Simpan Semua Foto Kemitraan'}
              </button>
              <span className="text-[11px] text-gray-500">
                Setiap unggahan sudah tersimpan otomatis. Tombol ini untuk menyimpan perubahan URL yang kamu ketik manual.
              </span>
            </div>
          </form>
        </div>
      </div>

      {/* New Section: Security & Credentials Settings */}
      <div className="mt-10 border-t border-gray-100 pt-10">
        <div className="bg-white rounded-3xl p-6.5 border border-gray-150 shadow-sm max-w-2xl">
          <span className="text-xs font-bold text-goldHover uppercase tracking-wider bg-gold/10 px-3 py-1 rounded-full mb-3 inline-block">
            Keamanan & Akses Pengelola
          </span>
          <h3 className="text-2xl font-serif font-black text-[#04342C] mb-2">Ubah Kredensial Login</h3>
          <p className="text-sm text-gray-600 font-normal mb-6">
            Demi keamanan, ubah kredensial default untuk mengakses dashboard pengelola Dawet Rengganis.
          </p>

          <form onSubmit={handleSaveCredentials} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input
                label="Username Baru"
                required
                value={adminUsername}
                onChange={(e) => setAdminUsername(e.target.value)}
              />
              <Input
                label="Password Baru"
                type="password"
                placeholder="Kosongkan jika tidak diubah"
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
              />
              <Input
                label="Konfirmasi Password"
                type="password"
                placeholder="Ulangi password baru"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>
            
            <div className="pt-2">
              <Button type="submit" variant="primary" className="text-xs px-6 py-3">
                Simpan Kredensial Baru
              </Button>
            </div>
          </form>
        </div>
      </div>

    </AdminLayout>
  );
}
