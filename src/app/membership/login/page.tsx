'use client';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { db } from '@/lib/db';
import Link from 'next/link';

export default function LoginPage() {
  const router = useRouter();
  const [phoneOrEmail, setPhoneOrEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [demoMembers, setDemoMembers] = useState<any[]>([]);

  useEffect(() => {
    const loadData = async () => {
      setDemoMembers(await db.getMembers());
    };
    loadData();
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!phoneOrEmail || !password) {
      setError('Harap isi semua kolom.');
      return;
    }

    // Lookup member in local DB mock (match phone or email)
    const members = await db.getMembers();
    const found = members.find(m => m.phone === phoneOrEmail || m.email === phoneOrEmail);

    if (!found) {
      setError('Member tidak ditemukan. Silakan periksa kembali data Anda atau daftar baru.');
      return;
    }

    // Success login (simulated password matches everything for ease of testing)
    db.setCurrentMember(found);
    setSuccess(true);

    setTimeout(() => {
      router.push('/');
    }, 1500);
  };

  const handleQuickDemoLogin = async (phone: string) => {
    const members = await db.getMembers();
    const found = members.find(m => m.phone === phone);
    if (found) {
      db.setCurrentMember(found);
      setSuccess(true);
      setTimeout(() => {
        router.push('/');
      }, 1000);
    }
  };

  return (
    <main className="min-h-screen bg-ivory flex items-center justify-center p-6 relative">
      <div className="absolute inset-0 opacity-5 bg-[url('https://www.transparenttextures.com/patterns/batik-subtle.png')] pointer-events-none"></div>
      
      <div className="max-w-md w-full bg-white rounded-3xl shadow-xl p-8 border border-gray-100 relative overflow-hidden">
        {/* Decorative top accent */}
        <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-primary via-gold to-primary"></div>
        
        <div className="text-center mb-8">
          <span className="font-serif italic text-gold text-lg">Sugeng Rawuh</span>
          <h1 className="text-3xl font-serif font-bold text-primaryHover mt-1">Masuk Membership</h1>
          <p className="text-sm text-gray-500 font-light mt-2">Masuk ke dalam dashboard untuk melacak pesanan dan memantau poin belanja.</p>
        </div>

        {error && (
          <div className="bg-red-50 text-red-700 text-sm p-4 rounded-xl mb-6 border border-red-100">
            ⚠️ {error}
          </div>
        )}

        {success && (
          <div className="bg-green-50 text-green-700 text-sm p-4 rounded-xl mb-6 border border-green-100 text-center animate-pulse">
            🎉 Berhasil Masuk! Mengalihkan ke Beranda...
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <Input 
            label="Nomor WhatsApp atau Email" 
            placeholder="Contoh: 081234567890 / budi@mail.com" 
            required 
            value={phoneOrEmail} 
            onChange={(e) => setPhoneOrEmail(e.target.value)} 
          />
          <Input 
            label="Kata Sandi (Password)" 
            placeholder="Masukkan password Anda" 
            required 
            type="password"
            value={password} 
            onChange={(e) => setPassword(e.target.value)} 
          />

          <div className="pt-2">
            <Button fullWidth variant="primary" type="submit" disabled={success}>
              Masuk
            </Button>
          </div>
        </form>

        {/* Demo Credentials Box */}
        {demoMembers.length > 0 && (
          <div className="mt-8 bg-gold/5 border border-gold/20 rounded-2xl p-4">
            <h3 className="text-xs font-semibold text-goldHover uppercase tracking-wider mb-2">Akun Demo (Klik untuk Masuk Cepat):</h3>
            <div className="space-y-2">
              {demoMembers.slice(0, 2).map((m) => (
                <button
                  key={m.id}
                  onClick={() => handleQuickDemoLogin(m.phone)}
                  type="button"
                  className="w-full text-left bg-white p-2.5 rounded-xl border border-gold/20 text-xs flex justify-between hover:bg-gold/10 transition-colors"
                >
                  <span className="font-semibold text-primary">{m.name}</span>
                  <span className="text-gray-500">{m.phone}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="text-center mt-6 text-sm text-gray-600">
          Belum terdaftar sebagai member?{' '}
          <Link href="/membership/daftar">
            <span className="text-primary font-semibold hover:underline cursor-pointer">Daftar sekarang</span>
          </Link>
        </div>
        
        <div className="text-center mt-4">
          <Link href="/">
            <span className="text-xs text-gray-400 hover:text-primary transition-colors cursor-pointer">&larr; Kembali ke Beranda</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
