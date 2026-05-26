'use client';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { db } from '@/lib/db';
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

    // Check if phone or email already registered
    const members = await db.getMembers();
    const existing = members.find(m => m.phone === phone || m.email === email);
    if (existing) {
      setError('Nomor WhatsApp atau Email ini sudah terdaftar sebagai member.');
      return;
    }

    // Register
    const newMember = await db.addMember({
      name,
      phone,
      email
    });

    // Set logged in session
    db.setCurrentMember(newMember);
    setSuccess(true);
    
    // Auto redirect after 2 seconds
    setTimeout(() => {
      router.push('/');
    }, 2000);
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
