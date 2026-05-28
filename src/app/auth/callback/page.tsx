'use client';
import { useEffect, useState, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import { supabase, db } from '@/lib/db';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';

function AuthCallbackContent() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [phoneRequired, setPhoneRequired] = useState(false);
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [userProfile, setUserProfile] = useState<{ name: string; email: string; id: string } | null>(null);

  useEffect(() => {
    const handleAuth = async () => {
      try {
        // Fetch current active Supabase Auth session
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        
        if (sessionError || !session?.user) {
          console.log('[Auth Callback] No active session found or session error');
          router.push('/membership/login');
          return;
        }

        const user = session.user;
        const email = user.email || '';
        const name = user.user_metadata?.full_name || user.user_metadata?.name || 'Member Rengganis';
        const id = user.id;

        // Check if member already exists in 'members' table
        const { data: memberData, error: dbError } = await supabase
          .from('members')
          .select('*')
          .eq('email', email)
          .single();

        if (memberData) {
          // Member already registered, save to local cache and redirect
          db.setCurrentMember({
            id: memberData.id,
            name: memberData.name,
            phone: memberData.phone,
            email: memberData.email,
            balance: memberData.balance || 0,
            createdAt: memberData.created_at
          });
          
          router.push('/');
        } else {
          // Member is signing in for the first time via Google, phone number is required
          setUserProfile({ name, email, id });
          setPhoneRequired(true);
          setLoading(false);
        }
      } catch (err) {
        console.error('[Auth Callback Exception]', err);
        router.push('/membership/login');
      }
    };

    handleAuth();
  }, [router]);

  const handleSubmitPhone = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!phone) {
      setError('Nomor WhatsApp wajib diisi.');
      return;
    }

    if (!userProfile) return;

    try {
      // 1. Check if phone is already registered in members table
      const { data: existingPhone } = await supabase
        .from('members')
        .select('id')
        .eq('phone', phone)
        .single();

      if (existingPhone) {
        setError('Nomor WhatsApp ini sudah terdaftar dengan email lain.');
        return;
      }

      // 2. Insert new member into Supabase members table
      const { data: newMember, error: insertError } = await supabase
        .from('members')
        .insert({
          id: userProfile.id,
          name: userProfile.name,
          phone: phone,
          email: userProfile.email,
          balance: 0
        })
        .select()
        .single();

      if (insertError) {
        setError(insertError.message);
        return;
      }

      // 3. Save to local cache & redirect to homepage
      db.setCurrentMember({
        id: newMember.id,
        name: newMember.name,
        phone: newMember.phone,
        email: newMember.email,
        balance: 0,
        createdAt: newMember.created_at
      });

      router.push('/');
    } catch (err: any) {
      setError(err.message || 'Terjadi kesalahan saat melengkapi profil.');
    }
  };

  if (loading) {
    return (
      <div className="text-center space-y-4">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
        <p className="text-gray-500 font-light text-sm">Menyinkronkan otentikasi Google Anda...</p>
      </div>
    );
  }

  if (phoneRequired) {
    return (
      <div className="max-w-md w-full bg-white rounded-3xl shadow-xl p-8 border border-gray-100 relative overflow-hidden">
        {/* Decorative top accent */}
        <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-primary via-gold to-primary"></div>
        
        <div className="text-center mb-6">
          <span className="text-2xl mb-2 inline-block">📱</span>
          <h2 className="text-2xl font-serif font-bold text-primaryHover">Langkah Terakhir!</h2>
          <p className="text-xs text-gray-500 mt-1 max-w-[280px] mx-auto">
            Selamat datang <strong className="font-semibold">{userProfile?.name}</strong>! Harap masukkan nomor WhatsApp aktif Anda untuk menyelesaikan pendaftaran.
          </p>
        </div>

        {error && (
          <div className="bg-red-50 text-red-700 text-xs p-4 rounded-xl mb-6 border border-red-100">
            ⚠️ {error}
          </div>
        )}

        <form onSubmit={handleSubmitPhone} className="space-y-4">
          <Input
            label="Nomor WhatsApp Aktif"
            placeholder="Contoh: 081234567890"
            required
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />

          <div className="pt-2">
            <Button fullWidth variant="primary" type="submit">
              Selesaikan & Masuk
            </Button>
          </div>
        </form>
      </div>
    );
  }

  return null;
}

export default function AuthCallbackPage() {
  return (
    <main className="min-h-screen bg-ivory flex items-center justify-center p-6 relative">
      <div className="absolute inset-0 opacity-5 bg-[url('https://www.transparenttextures.com/patterns/batik-subtle.png')] pointer-events-none"></div>
      <Suspense fallback={
        <div className="max-w-md w-full bg-white rounded-3xl shadow-xl p-8 border border-gray-100 text-center font-light text-gray-500">
          Memproses otentikasi...
        </div>
      }>
        <AuthCallbackContent />
      </Suspense>
    </main>
  );
}
