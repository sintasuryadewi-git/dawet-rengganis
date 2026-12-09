'use client';

import { useState } from 'react';

const WA_NUMBER = '6285231954540';

export default function KemitraanForm() {
  const [form, setForm] = useState({ nama: '', no_hp: '', kota: '', pengalaman: '', website: '' });
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState('');

  function up(k: keyof typeof form, v: string) {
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
      if (!json.success) setErr(json.error || 'Gagal mendaftar. Coba lagi.');
      else setDone(true);
    } catch {
      setErr('Gagal terhubung. Cek koneksi lalu coba lagi.');
    } finally {
      setLoading(false);
    }
  }

  const waText = encodeURIComponent(
    `Halo admin Dawet Rengganis 👋 Saya ${form.nama || '(nama)'} baru mendaftar jadi mitra dropshipper. Saya mau lanjut aktivasi (saldo Rp80.000) & gabung grup WA mitra.`
  );
  const waLink = `https://wa.me/${WA_NUMBER}?text=${waText}`;

  if (done) {
    return (
      <div className="rounded-3xl bg-[#0b5b3b] text-[#f7ecdc] p-8 text-center">
        <div className="text-4xl mb-3">🎉</div>
        <h3 className="text-xl font-bold mb-2">Pendaftaranmu masuk!</h3>
        <p className="text-sm text-[#f7ecdc]/85 mb-5 leading-relaxed">
          Satu langkah lagi: lanjut ke WhatsApp admin untuk <b>aktivasi saldo Rp80.000</b> (langsung
          jadi saldo belanja pertamamu) dan <b>undangan ke Grup Mitra</b> — tempat katalog & konten
          harian dibagikan.
        </p>
        <a
          href={waLink}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-block rounded-full bg-[#25D366] text-white px-7 py-3 text-sm font-bold"
        >
          Lanjut Aktivasi via WhatsApp →
        </a>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="rounded-3xl bg-[#fffbf3] border border-[#e6d6ba] p-6 sm:p-8 space-y-4">
      <div>
        <label className="block text-xs font-semibold text-[#8a7a5c] mb-1">Nama lengkap *</label>
        <input
          value={form.nama} onChange={(e) => up('nama', e.target.value)} required
          className="w-full rounded-xl border border-[#e6d6ba] bg-white px-4 py-3 text-sm outline-none focus:border-[#0b5b3b]"
          placeholder="Nama kamu"
        />
      </div>
      <div>
        <label className="block text-xs font-semibold text-[#8a7a5c] mb-1">Nomor WhatsApp *</label>
        <input
          value={form.no_hp} onChange={(e) => up('no_hp', e.target.value)} required inputMode="numeric"
          className="w-full rounded-xl border border-[#e6d6ba] bg-white px-4 py-3 text-sm outline-none focus:border-[#0b5b3b]"
          placeholder="08xxxxxxxxxx"
        />
      </div>
      <div>
        <label className="block text-xs font-semibold text-[#8a7a5c] mb-1">Kota / Kecamatan</label>
        <input
          value={form.kota} onChange={(e) => up('kota', e.target.value)}
          className="w-full rounded-xl border border-[#e6d6ba] bg-white px-4 py-3 text-sm outline-none focus:border-[#0b5b3b]"
          placeholder="mis. Rungkut, Surabaya"
        />
      </div>
      <div>
        <label className="block text-xs font-semibold text-[#8a7a5c] mb-1">Pengalaman jualan online (opsional)</label>
        <textarea
          value={form.pengalaman} onChange={(e) => up('pengalaman', e.target.value)} rows={2}
          className="w-full rounded-xl border border-[#e6d6ba] bg-white px-4 py-3 text-sm outline-none focus:border-[#0b5b3b] resize-none"
          placeholder="Belum pernah juga nggak apa-apa — kami bantu dari nol 🙂"
        />
      </div>

      {/* Honeypot — disembunyikan dari manusia */}
      <input
        type="text" tabIndex={-1} autoComplete="off" value={form.website}
        onChange={(e) => up('website', e.target.value)}
        className="hidden" aria-hidden="true"
      />

      {err && <p className="text-sm text-[#d1431f]">{err}</p>}

      <button
        type="submit" disabled={loading}
        className="w-full rounded-full bg-[#c46a1b] text-white py-3.5 text-sm font-bold shadow-sm disabled:opacity-60"
      >
        {loading ? 'Mengirim…' : 'Daftar Jadi Mitra Sekarang'}
      </button>
      <p className="text-[11px] text-center text-[#8a7a5c]">
        Gratis mendaftar. Aktivasi Rp80.000 (jadi saldo belanja) dilakukan via WhatsApp setelah ini.
      </p>
    </form>
  );
}
