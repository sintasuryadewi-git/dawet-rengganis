'use client';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { useState, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

function RegisterAffiliateForm() {
  const router = useRouter();
  
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [registeredAffiliate, setRegisteredAffiliate] = useState<any | null>(null);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    if (!name || !phone || !email) {
      setError('Harap isi semua kolom data.');
      setIsLoading(false);
      return;
    }

    try {
      const res = await fetch('/api/affiliate/manage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'register',
          name,
          phone,
          email
        })
      });

      const data = await res.json();
      if (!data.success) {
        setError(data.error || 'Gagal mendaftarkan afiliasi.');
        setIsLoading(false);
        return;
      }

      // Success registration
      setRegisteredAffiliate(data.affiliate);
      
      // Store registered code in localStorage for easy access
      if (typeof window !== 'undefined') {
        localStorage.setItem('rengganis_my_affiliate', JSON.stringify(data.affiliate));
      }
    } catch (err: any) {
      setError(err.message || 'Terjadi kesalahan saat pendaftaran.');
    } finally {
      setIsLoading(false);
    }
  };

  if (registeredAffiliate) {
    return (
      <div className="max-w-2xl w-full bg-white rounded-3xl shadow-xl p-8 border border-gray-100 relative overflow-hidden animate-fade-in">
        {/* Decorative top accent */}
        <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-emerald-600 via-gold to-emerald-700"></div>
        
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center text-3xl mx-auto mb-4 animate-bounce">
            🎉
          </div>
          <span className="font-serif italic text-gold text-lg">Pendaftaran Sukses!</span>
          <h2 className="text-3xl font-serif font-bold text-primaryHover mt-1">Selamat bergabung, {registeredAffiliate.name}!</h2>
          <p className="text-sm text-gray-500 font-light mt-2">
            Kamu telah resmi bergabung sebagai pasukan Keagenan Afiliasi Dawet Rengganis Surabaya.
          </p>
        </div>

        {/* Affiliate Codes Widget */}
        <div className="bg-gray-50 rounded-2xl p-6 border border-gray-100 space-y-4 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white p-4 rounded-xl border border-gray-250/20 text-center">
              <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Kode Referral Anda</span>
              <span className="text-xl font-mono font-bold text-primary block mt-1">{registeredAffiliate.code}</span>
            </div>
            <div className="bg-white p-4 rounded-xl border border-gray-250/20 text-center">
              <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Kode Kupon Anda</span>
              <span className="text-xl font-mono font-bold text-goldHover block mt-1">{registeredAffiliate.coupon_code}</span>
            </div>
          </div>
          <p className="text-[11px] text-gray-400 text-center font-light leading-relaxed">
            Gunakan kode di atas untuk membagikan link promosi Anda. Setiap pembelian menggunakan kode referral atau kode kupon Anda akan memberikan komisi langsung ke dompet Anda!
          </p>
        </div>

        {/* Action Buttons with High Engagement Focus */}
        <div className="space-y-4">
          <a
            href="https://chat.whatsapp.com/K7lXv2N6Y5oEaDawetRengganis" 
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-4 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white font-bold text-center rounded-2xl transition-all shadow-lg shadow-emerald-600/30 flex items-center justify-center gap-3 text-base"
          >
            <span className="text-xl">💬</span>
            Gabung Grup WA Bimbingan Premium
          </a>
          
          <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-100 text-center">
            <p className="text-xs text-emerald-800 font-medium leading-relaxed">
              ⚠️ <strong>Penting:</strong> Di dalam grup WhatsApp, admin kami akan membagikan <strong>Outreach Copywriting Kit</strong>, materi spanduk promosi premium harian, serta bimbingan coaching jualan gratis!
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-gray-100">
            <Link href={`/affiliate/dashboard?code=${registeredAffiliate.code}`} className="w-full">
              <button className="w-full py-3.5 bg-primary hover:bg-primaryHover text-white font-bold text-sm rounded-xl transition-all shadow-md">
                🖥️ Buka Dashboard Afiliasi
              </button>
            </Link>
            <Link href="/" className="w-full">
              <button className="w-full py-3.5 bg-gray-100 hover:bg-gray-250 text-gray-700 font-bold text-sm rounded-xl transition-all border border-gray-200">
                🏪 Kembali ke Beranda
              </button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl w-full bg-white rounded-3xl shadow-xl p-8 md:p-10 border border-gray-100 relative overflow-hidden">
      {/* Decorative top accent */}
      <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-emerald-600 via-gold to-emerald-700"></div>
      
      <div className="text-center mb-8">
        <span className="font-serif italic text-gold text-lg">Peluang Kemitraan</span>
        <h1 className="text-3xl md:text-4xl font-serif font-bold text-primaryHover mt-1">Gabung Pasukan Afiliasi</h1>
        <p className="text-sm text-gray-500 font-light mt-2 max-w-md mx-auto">
          Bagikan kesegaran Dawet Rengganis Surabaya ke teman-temanmu dan raih penghasilan tanpa batas!
        </p>
      </div>

      {/* Feature Highlighting Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8 bg-emerald-50/50 p-5 rounded-2xl border border-emerald-100">
        <div className="flex gap-3">
          <span className="text-2xl shrink-0">💸</span>
          <div>
            <h4 className="font-bold text-primary text-sm">Komisi Berkelimpahan</h4>
            <p className="text-xs text-gray-500 font-light mt-0.5">Dapatkan komisi instan Rp 1.500 dari setiap cup dawet reguler/large yang terjual lewat link kamu.</p>
          </div>
        </div>
        <div className="flex gap-3">
          <span className="text-2xl shrink-0">🔒</span>
          <div>
            <h4 className="font-bold text-primary text-sm">30 Days Customer Lock</h4>
            <p className="text-xs text-gray-500 font-light mt-0.5">Sistem mengunci cookies pelanggan selama 30 hari. Pembelian berulang dari mereka tetap jadi milikmu!</p>
          </div>
        </div>
        <div className="flex gap-3">
          <span className="text-2xl shrink-0">💬</span>
          <div>
            <h4 className="font-bold text-primary text-sm">Grup Coaching Khusus</h4>
            <p className="text-xs text-gray-500 font-light mt-0.5">Akses ke WhatsApp Group khusus pasca-daftar untuk dibimbing langsung copywriting & promotion kit.</p>
          </div>
        </div>
        <div className="flex gap-3">
          <span className="text-2xl shrink-0">🏦</span>
          <div>
            <h4 className="font-bold text-primary text-sm">Pencairan Real-Time</h4>
            <p className="text-xs text-gray-500 font-light mt-0.5">Tarik dana komisi Anda langsung ke GoPay, OVO, DANA, LinkAja, atau rekening bank pilihan.</p>
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 text-red-700 text-sm p-4 rounded-xl mb-6 border border-red-100">
          ⚠️ {error}
        </div>
      )}

      <form onSubmit={handleRegister} className="space-y-5">
        <Input 
          label="Nama Lengkap" 
          placeholder="Nama asli sesuai rekening bank / e-wallet..." 
          required 
          value={name} 
          onChange={(e) => setName(e.target.value)} 
          disabled={isLoading}
        />
        <Input 
          label="Nomor WhatsApp Aktif" 
          placeholder="Contoh: 081234567890 (Wajib aktif untuk bimbingan)" 
          required 
          type="tel"
          value={phone} 
          onChange={(e) => setPhone(e.target.value)} 
          disabled={isLoading}
        />
        <Input 
          label="Alamat Email" 
          placeholder="nama@email.com" 
          required 
          type="email"
          value={email} 
          onChange={(e) => setEmail(e.target.value)} 
          disabled={isLoading}
        />

        <div className="pt-3">
          <Button fullWidth variant="primary" type="submit" disabled={isLoading}>
            {isLoading ? 'Mendaftarkan Kemitraan...' : 'Daftar Mitra Afiliasi Sekarang'}
          </Button>
        </div>
      </form>

      <div className="text-center mt-6 text-sm text-gray-600">
        Sudah mendaftar sebelumnya?{' '}
        <button 
          onClick={() => {
            const promptCode = prompt("Masukkan Kode Referral Anda:");
            if (promptCode) {
              router.push(`/affiliate/dashboard?code=${promptCode.toUpperCase()}`);
            }
          }}
          className="text-primary font-semibold hover:underline cursor-pointer bg-transparent border-none"
        >
          Masuk ke Dashboard
        </button>
      </div>
      
      <div className="text-center mt-4">
        <Link href="/">
          <span className="text-xs text-gray-400 hover:text-primary transition-colors cursor-pointer">&larr; Kembali ke Beranda</span>
        </Link>
      </div>
    </div>
  );
}

export default function RegisterAffiliatePage() {
  return (
    <main className="min-h-screen bg-ivory flex items-center justify-center p-6 relative">
      <div className="absolute inset-0 opacity-5 bg-[url('https://www.transparenttextures.com/patterns/batik-subtle.png')] pointer-events-none"></div>
      <Suspense fallback={
        <div className="max-w-md w-full bg-white rounded-3xl shadow-xl p-8 border border-gray-100 text-center font-light text-gray-500">
          Memuat formulir pendaftaran...
        </div>
      }>
        <RegisterAffiliateForm />
      </Suspense>
    </main>
  );
}
