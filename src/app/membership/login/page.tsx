'use client';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { db, supabase } from '@/lib/db';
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
      // Load current members to show in quick login box if any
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

    try {
      // Find email if user entered phone number
      const members = await db.getMembers();
      const found = members.find(m => m.phone === phoneOrEmail || m.email === phoneOrEmail);

      if (!found) {
        setError('Member tidak ditemukan. Silakan periksa kembali data Anda atau daftar baru.');
        return;
      }

      // Real Supabase Auth login
      const { data, error: loginError } = await supabase.auth.signInWithPassword({
        email: found.email,
        password: password
      });

      if (loginError) {
        setError('Kata sandi yang Anda masukkan salah. Silakan coba lagi.');
        return;
      }

      // Store in local cache
      db.setCurrentMember({
        id: found.id,
        name: found.name,
        phone: found.phone,
        email: found.email,
        balance: found.balance || 0,
        createdAt: found.createdAt
      });

      setSuccess(true);
      setTimeout(() => {
        router.push('/');
      }, 1500);
    } catch (err: any) {
      setError(err.message || 'Gagal masuk. Silakan coba beberapa saat lagi.');
    }
  };

  const handleGoogleLogin = async () => {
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

        {/* Premium Google Auth Button */}
        <div className="mb-6">
          <button
            type="button"
            onClick={handleGoogleLogin}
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
            Masuk Cepat dengan Google
          </button>
          <div className="relative my-6 flex items-center justify-center">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-150"></div>
            </div>
            <span className="relative bg-white px-4 text-xs font-semibold text-gray-400 uppercase tracking-widest">Atau Manual</span>
          </div>
        </div>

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
