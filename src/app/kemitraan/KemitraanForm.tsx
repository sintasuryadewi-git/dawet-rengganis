'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { C, rp } from './_components/theme';
import { MODELS, BIAYA_AKTIVASI_MITRA } from './_components/business';
import { useModel } from './_components/useModel';
import { track } from './_components/track';

/**
 * Formulir pendaftaran. Model kemitraan yang dipilih di section sebelumnya
 * terbawa ke sini dan ikut tersimpan, sehingga admin tahu calon mitra
 * mendaftar sebagai Dropshipper atau Stockist.
 */
export default function KemitraanForm() {
  const router = useRouter();
  const [model, setModel] = useModel();
  const [form, setForm] = useState({ nama: '', no_hp: '', kota: '', pengalaman: '', website: '' });
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const [started, setStarted] = useState(false);

  function up(k: keyof typeof form, v: string) {
    if (!started) { setStarted(true); track('partnership_registration_start', { model }); }
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(''); setLoading(true);
    try {
      const res = await fetch('/api/kemitraan', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, model }),
      });
      const json = await res.json();
      if (!json.success) { setErr(json.error || 'Gagal mendaftar. Coba lagi.'); return; }
      track('partnership_registration_success', { model });
      if (json.id) router.push(`/kemitraan/aktivasi/${json.id}`);
      else setErr('Pendaftaran tersimpan, tetapi halaman aktivasi tidak bisa dibuka. Hubungi admin via WhatsApp.');
    } catch {
      setErr('Gagal terhubung. Cek koneksi lalu coba lagi.');
    } finally { setLoading(false); }
  }

  const inputCls = 'w-full rounded-xl px-4 py-3 text-sm outline-none';
  const inputStyle = { background: '#fff', border: `1px solid ${C.taupe}66`, color: C.brown };
  const labelCls = 'block text-xs font-semibold mb-1.5';

  return (
    <form onSubmit={submit} className="rounded-[1.75rem] p-6 sm:p-8 space-y-4" style={{ background: C.cream, border: `1px solid ${C.taupe}55` }}>
      {/* Model terpilih — bisa diubah langsung di sini */}
      <div>
        <span className={labelCls} style={{ color: C.taupe }}>Model kemitraan</span>
        <div className="grid grid-cols-2 gap-2">
          {(['dropshipper', 'stockist'] as const).map((id) => (
            <button key={id} type="button" onClick={() => setModel(id)} aria-pressed={id === model}
              className="py-2.5 rounded-xl text-[13px] font-bold transition-colors"
              style={id === model
                ? { background: C.forest, color: C.ivory }
                : { background: '#fff', color: C.brown, border: `1px solid ${C.taupe}66` }}>
              {MODELS[id].label}
            </button>
          ))}
        </div>
      </div>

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

      <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden"
        value={form.website} onChange={(e) => setForm((f) => ({ ...f, website: e.target.value }))} />

      {err && <p className="text-sm" style={{ color: '#C0392B' }}>{err}</p>}

      <button type="submit" disabled={loading}
        className="w-full rounded-full py-3.5 text-sm font-bold disabled:opacity-60"
        style={{ background: C.gold, color: '#3A2D12' }}>
        {loading ? 'Memproses…' : `Gabung sebagai ${MODELS[model].label}`}
      </button>
      <p className="text-[11px] text-center leading-relaxed" style={{ color: C.muted }}>
        Lanjut ke halaman aktivasi {rp(BIAYA_AKTIVASI_MITRA)} via QRIS atau transfer — seluruhnya
        menjadi saldo belanja pertamamu.
      </p>
    </form>
  );
}
