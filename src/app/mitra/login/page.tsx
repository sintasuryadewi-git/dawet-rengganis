'use client';

import { useState } from 'react';
import { getSupabaseBrowser } from '@/lib/supabaseBrowser';

const C = { forest: '#173F32', ivory: '#F7F3E9', cream: '#FFFDF7', gold: '#C5A66B', brown: '#382E25', taupe: '#B5A58F' };

/** Login mitra (akun dibuatkan admin setelah aktivasi diverifikasi). */
export default function MitraLoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    setLoading(true);
    try {
      const supa = getSupabaseBrowser();
      const { error } = await supa.auth.signInWithPassword({ email: email.trim(), password });
      if (error) {
        setErr('Email atau password salah. Hubungi admin bila lupa password.');
        return;
      }
      const params = new URLSearchParams(window.location.search);
      window.location.href = params.get('next') || '/mitra';
    } catch {
      setErr('Gagal terhubung. Coba lagi.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen grid place-items-center p-5" style={{ background: C.ivory }}>
      <div className="w-full max-w-sm">
        <div className="text-center mb-6">
          <p className="text-[11px] tracking-[0.3em] uppercase mb-2" style={{ color: C.gold }}>Dawet Rengganis</p>
          <h1 className="font-serif text-3xl" style={{ color: C.forest }}>Dashboard Mitra</h1>
          <p className="text-sm mt-1" style={{ color: C.brown }}>Masuk untuk melihat target & strategimu</p>
        </div>

        <form onSubmit={submit} className="rounded-3xl p-6 space-y-4" style={{ background: C.cream, border: `1px solid ${C.taupe}55` }}>
          <div>
            <label htmlFor="email" className="block text-xs font-semibold mb-1.5" style={{ color: C.taupe }}>Email</label>
            <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required
              className="w-full rounded-xl px-4 py-3 text-sm outline-none"
              style={{ background: '#fff', border: `1px solid ${C.taupe}66`, color: C.brown }} />
          </div>
          <div>
            <label htmlFor="pw" className="block text-xs font-semibold mb-1.5" style={{ color: C.taupe }}>Password</label>
            <input id="pw" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required
              className="w-full rounded-xl px-4 py-3 text-sm outline-none"
              style={{ background: '#fff', border: `1px solid ${C.taupe}66`, color: C.brown }} />
          </div>
          {err && <p className="text-sm" style={{ color: '#C0392B' }}>{err}</p>}
          <button type="submit" disabled={loading}
            className="w-full rounded-full py-3.5 text-sm font-bold text-white disabled:opacity-60" style={{ background: C.forest }}>
            {loading ? 'Masuk…' : 'Masuk'}
          </button>
          <p className="text-[11px] text-center" style={{ color: C.taupe }}>
            Belum punya akun? Akun dibuatkan admin setelah aktivasi kemitraanmu diverifikasi.
          </p>
        </form>

        <p className="text-center text-xs mt-5">
          <a href="/kemitraan" className="underline" style={{ color: C.forest }}>← Kembali ke halaman kemitraan</a>
        </p>
      </div>
    </main>
  );
}
