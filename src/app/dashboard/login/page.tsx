'use client';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { db } from '@/lib/db';
import Link from 'next/link';

export default function AdminLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Pre-configured Admin credentials for mock
    if (username === 'admin' && password === 'admin') {
      db.setCurrentAdmin('admin');
      setSuccess(true);
      setTimeout(() => {
        router.push('/dashboard');
      }, 1000);
    } else {
      setError('Username atau Password admin salah. (Petunjuk: gunakan admin / admin)');
    }
  };

  return (
    <main className="min-h-screen bg-primaryHover flex items-center justify-center p-6 relative">
      <div className="absolute inset-0 opacity-5 bg-[url('https://www.transparenttextures.com/patterns/batik-subtle.png')] pointer-events-none"></div>
      
      <div className="max-w-md w-full bg-ivory rounded-3xl shadow-2xl p-8 border border-white/10 relative overflow-hidden">
        <div className="text-center mb-8">
          <span className="bg-gold/20 text-goldHover border border-gold/30 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider mb-2 inline-block">
            Sisi Pengelola
          </span>
          <h1 className="text-3xl font-serif font-bold text-primaryHover mt-2">Owner Dashboard</h1>
          <p className="text-sm text-gray-500 font-light mt-1">Silakan masuk menggunakan kredensial pengelola Dawet Rengganis.</p>
        </div>

        {error && (
          <div className="bg-red-50 text-red-700 text-sm p-4 rounded-xl mb-6 border border-red-100">
            ⚠️ {error}
          </div>
        )}

        {success && (
          <div className="bg-green-50 text-green-700 text-sm p-4 rounded-xl mb-6 border border-green-100 text-center animate-pulse">
            🎉 Login Pengelola Berhasil!
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <Input 
            label="Username Admin" 
            placeholder="admin" 
            required 
            value={username} 
            onChange={(e) => setUsername(e.target.value)} 
          />
          <Input 
            label="Password" 
            placeholder="••••••" 
            required 
            type="password"
            value={password} 
            onChange={(e) => setPassword(e.target.value)} 
          />

          <div className="pt-2">
            <Button fullWidth variant="primary" type="submit" disabled={success} className="bg-primary hover:bg-primaryHover text-ivory">
              Masuk Dashboard
            </Button>
          </div>
        </form>

        <div className="text-center mt-6 text-xs text-gray-400">
          Gunakan username: <strong className="text-primary font-medium">admin</strong> & password: <strong className="text-primary font-medium">admin</strong> untuk uji coba.
        </div>

        <div className="text-center mt-4">
          <Link href="/">
            <span className="text-xs text-gray-400 hover:text-primary transition-colors cursor-pointer">&larr; Kembali ke Beranda Customer</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
