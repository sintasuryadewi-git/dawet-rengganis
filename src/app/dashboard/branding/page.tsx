'use client';
import { AdminLayout } from '@/components/AdminLayout';
import { useEffect, useState } from 'react';
import { db, BrandingSettings, PromoBanner } from '@/lib/db';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import Image from 'next/image';

const compressImage = (file: File, maxWidth = 800, maxHeight = 800, quality = 0.7): Promise<string> => {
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

export default function BrandingSettingsCMS() {
  // States
  const [branding, setBranding] = useState<BrandingSettings>({
    logoText: '',
    logoLetter: '',
    logoImageUrl: '',
    address: '',
    hours: ''
  });
  
  const [banners, setBanners] = useState<PromoBanner[]>([]);
  const [activeBannerIdx, setActiveBannerIdx] = useState<number>(0);
  
  // Banner Form State
  const [bannerTitle, setBannerTitle] = useState('');
  const [bannerSubtitle, setBannerSubtitle] = useState('');
  const [bannerTag, setBannerTag] = useState('');
  const [bannerImageUrl, setBannerImageUrl] = useState('');

  const [toast, setToast] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = () => {
    const brand = db.getBranding();
    const bans = db.getPromoBanners();
    setBranding({
      logoText: brand.logoText || 'Dawet Rengganis',
      logoLetter: brand.logoLetter || 'R',
      logoImageUrl: brand.logoImageUrl || '',
      address: brand.address || '',
      hours: brand.hours || ''
    });
    setBanners(bans);
    
    if (bans.length > 0) {
      loadBannerIntoForm(bans[0]);
    }
  };

  const loadBannerIntoForm = (banner: PromoBanner) => {
    setBannerTitle(banner.title);
    setBannerSubtitle(banner.subtitle);
    setBannerTag(banner.tag);
    setBannerImageUrl(banner.imageUrl);
  };

  const handleActiveBannerChange = (idx: number) => {
    setActiveBannerIdx(idx);
    loadBannerIntoForm(banners[idx]);
  };

  const handleSaveBranding = (e: React.FormEvent) => {
    e.preventDefault();
    db.saveBranding(branding);
    showToast('Identitas gerai & Logo berhasil diperbarui!');
  };

  const handleSaveBanner = (e: React.FormEvent) => {
    e.preventDefault();
    
    const updatedBanners = [...banners];
    updatedBanners[activeBannerIdx] = {
      id: banners[activeBannerIdx].id,
      title: bannerTitle,
      subtitle: bannerSubtitle,
      tag: bannerTag,
      imageUrl: bannerImageUrl
    };
    
    db.savePromoBanners(updatedBanners);
    setBanners(updatedBanners);
    showToast(`Banner Promo Slide ${activeBannerIdx + 1} berhasil diperbarui!`);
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
            <h3 className="text-xl font-serif font-bold text-primaryHover mb-6">Logo & Informasi Outlet</h3>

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
                            const compressed = await compressImage(file, 800, 800, 0.7);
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
            <span className="text-[10px] font-bold text-goldHover uppercase tracking-wider bg-gold/10 px-3 py-1 rounded-full mb-3 inline-block">
              Gofood-Style Promo Banners
            </span>
            <h3 className="text-xl font-serif font-bold text-primaryHover mb-4">Kelola 3 Gambar Slider</h3>
            
            {/* Banner Toggle Tabs */}
            <div className="flex bg-gray-50 p-1.5 rounded-2xl mb-6 border border-gray-100 text-xs font-semibold">
              {[0, 1, 2].map((idx) => (
                <button
                  key={idx}
                  onClick={() => handleActiveBannerChange(idx)}
                  className={`flex-1 py-2 rounded-xl transition-all ${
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
                    required
                    value={bannerTitle}
                    onChange={(e) => setBannerTitle(e.target.value)}
                  />
                </div>
                <div>
                  <Input
                    label="Label Tag"
                    required
                    placeholder="Contoh: Diskon"
                    value={bannerTag}
                    onChange={(e) => setBannerTag(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex flex-col mb-4">
                <label className="mb-2 text-sm font-medium text-foreground">Subtitle / Deskripsi Promo</label>
                <textarea
                  className="px-4 py-3 rounded-lg border bg-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent border-gray-200 text-xs resize-none"
                  placeholder="Keterangan promo menarik..."
                  rows={2}
                  required
                  value={bannerSubtitle}
                  onChange={(e) => setBannerSubtitle(e.target.value)}
                />
              </div>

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
                            const compressed = await compressImage(file, 800, 800, 0.7);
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
              </div>

              <div className="pt-2">
                <Button type="submit" variant="primary" className="w-full text-xs bg-gold hover:bg-goldHover text-primary">
                  Simpan Slide {activeBannerIdx + 1}
                </Button>
              </div>
            </form>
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
    </AdminLayout>
  );
}
