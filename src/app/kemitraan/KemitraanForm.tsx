'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { C, rp, BIAYA_AKTIVASI } from './_components/theme';
import { track } from './_components/track';

/**
 * Form pendaftaran mitra. Setelah tersimpan, pendaftar langsung diarahkan ke
 * halaman checkout aktivasi (QRIS / transfer) — bukan berhenti di layar sukses.
 */
export default function KemitraanForm() {
  const router = useRouter();
  const [form, setForm] = useState({ nama: '', no_hp: '', kota: '', pengalaman: '', website: '' });
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const [started, setStarted] = useState(false);

  function up(k: keyof typeof form, v: string) {
    if (!started) { setStarted(true); track('partnership_registration_start'); }
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    setLoading(true);
    try {
      const res = await fetch('/api/kemitraan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!json.success) {
        setErr(json.error || 'Gagal mendaftar. Coba lagi.');
        return;
      }
      track('partnership_registration_success');
      if (json.id) {
        router.push(`/kemitraan/aktivasi/${json.id}`);
      } else {
        setErr('Pendaftaran tersimpan, tetapi halaman aktivasi tidak bisa dibuka. Hubungi admin via WhatsApp.');
      }
    } catch {
      setErr('Gagal terhubung. Cek koneksi lalu coba lagi.');
    } finally {
      setLoading(false);
    }
  }

  const inputCls = 'w-full rounded-xl px-4 py-3 text-sm outline-none transition-colors';
  const inputStyle = { background: '#fff', border: `1px solid ${C.taupe}66`, color: C.brown };
  const labelCls = 'block text-xs font-semibold mb-1.5';

  return (
    <form onSubmit={submit} className="rounded-[1.75rem] p-6 sm:p-8 space-y-4" style={{ background: C.cream, border: `1px solid ${C.taupe}55` }}>
      <div>
        <label htmlFor="nama" className={labelCls} style={{ color: C.taupe }}>Nama lengkap *</label>
        <input id="nama" value={form.nama} onChange={(e) => up('nama', e.target.value)} required
          className={inputCls} style={inputStyle} placeholder="Nama kamu" />
      </div>
      <div>
        <label htmlFor="wa" className={labelCls} style={{ color: C.taupe }}>Nomor WhatsApp *</label>
        <input id="wa" value={form.no_hp} onChange={(e) => up('no_hp', e.target.value)} required inputMode="numeric"
          className={inputCls} style={inputStyle} placeholder="08xxxxxxxxxx" />
      </div>
      <div>
        <label htmlFor="kota" className={labelCls} style={{ color: C.taupe }}>Kota / Kecamatan</label>
        <input id="kota" value={form.kota} onChange={(e) => up('kota', e.target.value)}
          className={inputCls} style={inputStyle} placeholder="mis. Rungkut, Surabaya" />
      </div>
      <div>
        <label htmlFor="pengalaman" className={labelCls} style={{ color: C.taupe }}>Pengalaman jualan online (opsional)</label>
        <textarea id="pengalaman" value={form.pengalaman} onChange={(e) => up('pengalaman', e.target.value)} rows={2}
          className={`${inputCls} resize-none`} style={inputStyle}
          placeholder="Belum pernah juga tidak apa-apa — kami bantu dari nol." />
      </div>

      {/* Honeypot anti-bot */}
      <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden"
        value={form.website} onChange={(e) => setForm((f) => ({ ...f, website: e.target.value }))} />

      {err && <p className="text-sm" style={{ color: '#C0392B' }}>{err}</p>}

      <button type="submit" disabled={loading}
        className="w-full rounded-full py-3.5 text-sm font-bold text-white disabled:opacity-60"
        style={{ background: C.gold }}>
        {loading ? 'Memproses…' : 'Gabung Jadi Mitra'}
      </button>
      <p className="text-[11px] text-center leading-relaxed" style={{ color: C.taupe }}>
        Setelah ini kamu diarahkan ke halaman aktivasi untuk membayar {rp(BIAYA_AKTIVASI)} via QRIS
        atau transfer — seluruhnya menjadi saldo belanja pertamamu.
      </p>
    </form>
  );
}
