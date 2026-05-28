'use client';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { db, supabase } from '@/lib/db';
import Link from 'next/link';

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const prefillPhone = searchParams.get('phone');
    const prefillName = searchParams.get('name');
    if (prefillPhone) setPhone(prefillPhone);
    if (prefillName) setName(prefillName);
  }, [searchParams]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name || !phone || !email || !password) {
      setError('Harap isi semua kolom data.');
      return;
    }

    try {
      // 1. Verify local uniqueness
      const members = await db.getMembers();
      const existing = members.find(m => m.phone === phone || m.email === email);
      if (existing) {
        setError('Nomor WhatsApp atau Email ini sudah terdaftar sebagai member.');
        return;
      }

      // 2. Real Supabase Auth signup
      const { data: authData, error: signupError } = await supabase.auth.signUp({
        email,
        password,
      });

      if (signupError) {
        setError(signupError.message);
        return;
      }

      if (!authData.user) {
        setError('Pendaftaran gagal. Silakan coba kembali.');
        return;
      }

      // 3. Write user details to Supabase members table (using the exact same Auth user.id!)
      const { error: dbError } = await supabase
        .from('members')
        .insert({
          id: authData.user.id,
          name,
          phone,
          email,
          balance: 0
        });

      if (dbError) {
        setError(dbError.message);
        return;
      }

      // 4. Save to local cache fallbacks
      const newMember = {
        id: authData.user.id,
        name,
        phone,
        email,
        balance: 0,
        createdAt: new Date().toISOString()
      };
      
      const updatedMembers = [...members, newMember];
      await setStorageFallback('rengganis_members', updatedMembers);
      db.setCurrentMember(newMember);
      
      setSuccess(true);
      setTimeout(() => {
        router.push('/');
      }, 2000);
    } catch (err: any) {
      setError(err.message || 'Terjadi kesalahan saat pendaftaran.');
    }
  };

  const setStorageFallback = async (key: string, value: any) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem(key, JSON.stringify(value));
    }
  };

  const handleGoogleRegister = async () => {
    setError('');
    try {
      const { error: googleError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`
        }
      });
      if (googleError) {
        setError(googleError.message);
      }
    } catch (err: any) {
      setError(err.message || 'Gagal terhubung ke Google Auth.');
    }
  };

  return (
    <div className="max-w-md w-full bg-white rounded-3xl shadow-xl p-8 border border-gray-100 relative overflow-hidden">
      {/* Decorative top accent */}
      <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-primary via-gold to-primary"></div>
      
      <div className="text-center mb-8">
        <span className="font-serif italic text-gold text-lg">Pendaftaran Anggota</span>
        <h1 className="text-3xl font-serif font-bold text-primaryHover mt-1">Membership Rengganis</h1>
        <p className="text-sm text-gray-500 font-light mt-2">Dapatkan info eksklusif, promo menarik, dan kemudahan riwayat pesanan.</p>
      </div>

      {error && (
        <div className="bg-red-50 text-red-700 text-sm p-4 rounded-xl mb-6 border border-red-100">
          ⚠️ {error}
        </div>
      )}

      {success && (
        <div className="bg-green-50 text-green-700 text-sm p-4 rounded-xl mb-6 border border-green-100 text-center animate-bounce">
          🎉 Pendaftaran Berhasil! Mengalihkan ke Beranda...
        </div>
      )}

      {/* Premium 1-Click Google Sign-In Button */}
      <div className="mb-6">
        <button
          type="button"
          onClick={handleGoogleRegister}
          className="w-full py-3 border border-gray-200 rounded-xl hover:bg-gray-50 flex items-center justify-center gap-3 transition-colors shadow-sm font-semibold text-gray-700 text-sm bg-white"
        >
          <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            />
          </svg>
          Daftar Cepat dengan Google
        </button>
        <div className="relative my-6 flex items-center justify-center">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gray-150"></div>
          </div>
          <span className="relative bg-white px-4 text-xs font-semibold text-gray-400 uppercase tracking-widest">Atau Manual</span>
        </div>
      </div>

      <form onSubmit={handleRegister} className="space-y-4">
        <Input 
          label="Nama Lengkap" 
          placeholder="Nama Anda..." 
          required 
          value={name} 
          onChange={(e) => setName(e.target.value)} 
        />
        <Input 
          label="Nomor WhatsApp" 
          placeholder="Contoh: 081234567890" 
          required 
          type="tel"
          value={phone} 
          onChange={(e) => setPhone(e.target.value)} 
        />
        <Input 
          label="Alamat Email" 
          placeholder="nama@email.com" 
          required 
          type="email"
          value={email} 
          onChange={(e) => setEmail(e.target.value)} 
        />
        <Input 
          label="Kata Sandi (Password)" 
          placeholder="Minimal 6 karakter" 
          required 
          type="password"
          value={password} 
          onChange={(e) => setPassword(e.target.value)} 
        />

        <div className="pt-2">
          <Button fullWidth variant="primary" type="submit" disabled={success}>
            Daftar Sekarang
          </Button>
        </div>
      </form>

      <div className="text-center mt-6 text-sm text-gray-600">
        Sudah memiliki membership?{' '}
        <Link href="/membership/login">
          <span className="text-primary font-semibold hover:underline cursor-pointer">Masuk di sini</span>
        </Link>
      </div>
      
      <div className="text-center mt-4">
        <Link href="/">
          <span className="text-xs text-gray-400 hover:text-primary transition-colors cursor-pointer">&larr; Kembali ke Beranda</span>
        </Link>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <main className="min-h-screen bg-ivory flex items-center justify-center p-6 relative">
      <div className="absolute inset-0 opacity-5 bg-[url('https://www.transparenttextures.com/patterns/batik-subtle.png')] pointer-events-none"></div>
      <Suspense fallback={
        <div className="max-w-md w-full bg-white rounded-3xl shadow-xl p-8 border border-gray-100 text-center font-light text-gray-500">
          Memuat formulir pendaftaran...
        </div>
      }>
        <RegisterForm />
      </Suspense>
    </main>
  );
}
