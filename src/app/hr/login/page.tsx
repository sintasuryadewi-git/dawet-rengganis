'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { getSupabaseBrowser } from '@/lib/supabaseBrowser';

/**
 * Login HR (Supabase Auth) untuk peran staff/manager/owner.
 * Berbeda dari login "Sisi Pengelola" lama yang hanya cek di client —
 * ini sesi server sungguhan yang dipakai menggerbangi halaman payroll.
 */
export default function HrLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const supabase = getSupabaseBrowser();
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setError(error.message);
        setLoading(false);
        return;
      }
      const params = new URLSearchParams(window.location.search);
      const next = params.get('next') || '/dashboard/payroll';
      router.push(next);
      router.refresh();
    } catch {
      setError('Gagal menghubungi server.');
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#efe2cc] flex items-center justify-center p-6">
      <div className="w-full max-w-sm bg-[#fffbf3] border border-[#e6d6ba] rounded-2xl shadow-lg p-7">
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-xl bg-[#0b5b3b] text-[#f7ecdc] text-2xl grid place-items-center mx-auto mb-3">
            &#128273;
          </div>
          <h1 className="text-xl font-bold text-[#0b5b3b]">Login HR</h1>
          <p className="text-xs text-[#8a8068] mt-1">Dawet Rengganis &middot; staff / manager / owner</p>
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
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[#0b5b3b] text-[#f7ecdc] py-2.5 text-sm font-bold disabled:opacity-60"
          >
            {loading ? 'Memproses...' : 'Masuk'}
          </button>
        </form>

        <p className="mt-5 text-[11px] text-[#8a8068] leading-relaxed">
          Akun dibuat di Supabase (Authentication) dan diberi peran lewat tabel
          <code className="mx-1">app_users</code>. Lihat catatan di PR untuk cara membuat akun owner pertama.
        </p>
      </div>
    </main>
  );
}
