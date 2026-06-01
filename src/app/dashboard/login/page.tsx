'use client';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { db } from '@/lib/db';
import Link from 'next/link';

export default function AdminLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    // Pre-trigger branding settings fetch to synchronize latest admin credentials in background
    db.getBranding();
  }, []);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const creds = db.getAdminCredentials();
    if (username === creds.username && password === creds.password) {
      db.setCurrentAdmin(username);
      setSuccess(true);
      setTimeout(() => {
        router.push('/dashboard');
      }, 1000);
    } else {
      setError('Username atau Password admin salah.');
    }
  };

  return (
    <main className="min-h-screen bg-primaryHover flex items-center justify-center p-6 relative">
      <div className="absolute inset-0 opacity-5 bg-[url('https://www.transparenttextures.com/patterns/batik-subtle.png')] pointer-events-none"></div>
      
      <div className="max-w-md w-full bg-white rounded-3xl shadow-2xl p-8 border border-gray-150 relative overflow-hidden">
        <div className="text-center mb-8">
          <span className="bg-gold/25 text-goldHover border border-gold/35 px-4 py-1.5 rounded-full text-sm font-bold uppercase tracking-wider mb-3.5 inline-block">
            Sisi Pengelola
          </span>
          <h1 className="text-4xl md:text-5xl font-serif font-black text-[#04342C] mt-2.5 tracking-tight">Owner Dashboard</h1>
          <p className="text-base text-gray-600 font-normal mt-2">Silakan masuk menggunakan kredensial pengelola Dawet Rengganis.</p>
        </div>

        {error && (
          <div className="bg-red-50 text-red-700 text-base p-4.5 rounded-xl mb-6 border border-red-100 font-semibold">
            ⚠️ {error}
          </div>
        )}

        {success && (
          <div className="bg-green-50 text-green-700 text-base p-4.5 rounded-xl mb-6 border border-green-100 text-center animate-pulse font-bold">
            🎉 Login Pengelola Berhasil!
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-5">
          <Input 
            label="Username Admin" 
            placeholder="Username pengelola" 
            required 
            value={username} 
            onChange={(e) => setUsername(e.target.value)} 
            className="text-base py-3"
          />
          <Input 
            label="Password" 
            placeholder="••••••" 
            required 
            type="password"
            value={password} 
            onChange={(e) => setPassword(e.target.value)} 
            className="text-base py-3"
          />

          <div className="pt-2">
            <Button fullWidth variant="primary" type="submit" disabled={success} className="bg-[#0c4e40] hover:bg-[#04342C] text-white text-base py-3.5 font-bold rounded-xl shadow-md transition-all">
              Masuk Dashboard
            </Button>
          </div>
        </form>

        <div className="text-center mt-6.5">
          <Link href="/">
            <span className="text-sm text-gray-500 hover:text-primary transition-colors cursor-pointer font-semibold">&larr; Kembali ke Beranda Customer</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
