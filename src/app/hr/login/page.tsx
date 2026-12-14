'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { getSupabaseBrowser } from '@/lib/supabaseBrowser';

/**
 * Satu-satunya pintu masuk pengelola: owner, admin, manager, dan staf.
 * Sesi Supabase Auth sungguhan, diperiksa di server sebelum tiap halaman
 * dikirim — menggantikan login peramban lama yang memakai satu username
 * dan password bersama.
 */
export default function HrLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);
  const [resetting, setResetting] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const supabase = getSupabaseBrowser();
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        // Pesan asli Supabase berbahasa Inggris dan menyebut "credentials";
        // yang dibaca orang di sini sebaiknya menyebut apa yang salah.
        setError(
          /invalid login/i.test(error.message)
            ? 'Email atau password salah.'
            : error.message
        );
        setLoading(false);
        return;
      }
      const params = new URLSearchParams(window.location.search);
      // Sebelum satu login, pintu ini hanya dipakai untuk payroll, jadi
      // tujuan bawaannya payroll. Sekarang semua orang masuk lewat sini,
      // dan masing-masing punya halaman pertama yang berbeda — staf
      // bahkan tidak boleh membuka dashboard sama sekali.
      const next = params.get('next');
      if (next) { router.push(next); return; }

      let peran = '';
      try {
        const me = await fetch('/api/hr/me').then((r) => r.json());
        peran = me.success ? String(me.peran ?? '') : '';
      } catch { /* jatuh ke tujuan paling aman di bawah */ }

      if (peran === 'owner' || peran === 'admin') router.push('/dashboard');
      else if (peran === 'manager') router.push('/dashboard/mitra-pesanan');
      else router.push('/portal');
      router.refresh();
    } catch {
      setError('Gagal menghubungi server.');
      setLoading(false);
    }
  }

  async function kirimReset() {
    setError(''); setInfo('');
    if (!email) { setError('Isi dulu emailmu, lalu tekan Lupa password.'); return; }
    setResetting(true);
    try {
      const { error } = await getSupabaseBrowser().auth.resetPasswordForEmail(email);
      if (error) { setError(error.message); return; }
      setInfo(`Tautan ganti password dikirim ke ${email}. Periksa juga folder spam.`);
    } catch {
      setError('Gagal menghubungi server.');
    } finally { setResetting(false); }
  }

  return (
    <main className="min-h-screen bg-[#efe2cc] flex items-center justify-center p-6">
      <div className="w-full max-w-sm bg-[#fffbf3] border border-[#e6d6ba] rounded-2xl shadow-lg p-7">
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-xl bg-[#0b5b3b] text-[#f7ecdc] text-2xl grid place-items-center mx-auto mb-3">
            &#128273;
          </div>
          <h1 className="text-xl font-bold text-[#0b5b3b]">Masuk Pengelola</h1>
          <p className="text-xs text-[#8a8068] mt-1">Dawet Rengganis &middot; owner, admin, manager, staf</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-[#8a8068] mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full rounded-lg border border-[#e6d6ba] bg-[#fffdf8] px-3 py-2 text-sm outline-none focus:border-[#0b5b3b]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#8a8068] mb-1">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full rounded-lg border border-[#e6d6ba] bg-[#fffdf8] px-3 py-2 text-sm outline-none focus:border-[#0b5b3b]"
            />
          </div>
          {error && <p className="text-xs text-[#d1431f]">{error}</p>}
          {info && <p className="text-xs text-[#4a7329]">{info}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[#0b5b3b] text-[#f7ecdc] py-2.5 text-sm font-bold disabled:opacity-60"
          >
            {loading ? 'Memproses...' : 'Masuk'}
          </button>
        </form>

        <button
          type="button"
          onClick={kirimReset}
          disabled={resetting}
          className="mt-3 w-full text-center text-xs text-[#0b5b3b] underline disabled:opacity-60"
        >
          {resetting ? 'Mengirim tautan...' : 'Lupa password'}
        </button>

        <p className="mt-5 text-[11px] text-[#8a8068] leading-relaxed">
          Satu akun per orang. Akun baru dibuat di Supabase (Authentication), lalu diberi
          peran lewat tabel <code className="mx-1">app_users</code>.
        </p>
      </div>
    </main>
  );
}
