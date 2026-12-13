'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';

type Pendaftar = {
  id: string;
  nama: string;
  no_hp: string;
  email: string | null;
  kota: string | null;
  pengalaman: string | null;
  status: 'baru' | 'diproses' | 'aktif' | 'ditolak';
  catatan: string | null;
  hasAccount: boolean;
  created_at: string;
};

const STATUS: Array<Pendaftar['status']> = ['baru', 'diproses', 'aktif', 'ditolak'];

const STATUS_STYLE: Record<Pendaftar['status'], { bg: string; fg: string; label: string }> = {
  baru:     { bg: '#fdf0d8', fg: '#a85716', label: 'Baru' },
  diproses: { bg: '#e2ecf7', fg: '#1f5c94', label: 'Menunggu verifikasi' },
  aktif:    { bg: 'rgba(94,143,52,0.15)', fg: '#4a7329', label: 'Aktif' },
  ditolak:  { bg: '#fbe3df', fg: '#c0392b', label: 'Ditolak' },
};

const waLink = (no: string, nama: string) => {
  const digits = no.replace(/\D/g, '');
  const intl = digits.startsWith('62') ? digits : digits.startsWith('0') ? '62' + digits.slice(1) : digits;
  return `https://wa.me/${intl}?text=${encodeURIComponent(`Halo ${nama}, ini admin Dawet Rengganis terkait pendaftaran kemitraanmu.`)}`;
};

const inp = 'w-full rounded-lg border border-[#e6d6ba] bg-[#fffdf8] px-3 py-2 text-sm outline-none focus:border-[#0b5b3b]';

export default function MitraAdminClient() {
  const [rows, setRows] = useState<Pendaftar[]>([]);
  const [filter, setFilter] = useState<'semua' | Pendaftar['status']>('semua');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [creds, setCreds] = useState<{ email: string; password: string | null; linked?: boolean } | null>(null);
  const [acctFor, setAcctFor] = useState<Pendaftar | null>(null);
  const [acctEmail, setAcctEmail] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setMsg('');
    try {
      const res = await fetch('/api/mitra/pendaftar');
      const json = await res.json();
      if (!json.success) setMsg(json.error || 'Gagal memuat.');
      else setRows(json.pendaftar);
    } catch {
      setMsg('Gagal menghubungi server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const shown = useMemo(
    () => (filter === 'semua' ? rows : rows.filter((r) => r.status === filter)),
    [rows, filter]
  );

  const counts = useMemo(() => {
    const c: Record<string, number> = { semua: rows.length };
    for (const s of STATUS) c[s] = rows.filter((r) => r.status === s).length;
    return c;
  }, [rows]);

  async function ubahStatus(p: Pendaftar, status: Pendaftar['status']) {
    setBusy(true);
    setMsg('');
    try {
      const res = await fetch('/api/mitra/pendaftar', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: p.id, status }),
      });
      const json = await res.json();
      if (!json.success) setMsg(json.error || 'Gagal mengubah status.');
      else await load();
    } catch {
      setMsg('Gagal menghubungi server.');
    } finally {
      setBusy(false);
    }
  }

  async function buatAkun() {
    if (!acctFor) return;
    setBusy(true);
    setMsg('');
    setCreds(null);
    try {
      const res = await fetch('/api/mitra/account', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mitraId: acctFor.id, email: acctEmail }),
      });
      const json = await res.json();
      if (!json.success) { setMsg(json.error || 'Gagal membuat akun.'); return; }
      setCreds({ email: json.email, password: json.password, linked: json.linkedExisting });
      setAcctFor(null);
      setAcctEmail('');
      await load();
    } catch {
      setMsg('Gagal menghubungi server.');
    } finally {
      setBusy(false);
    }
  }

  async function resetPassword(p: Pendaftar) {
    if (!window.confirm(`Reset password akun mitra ${p.nama}?`)) return;
    setBusy(true);
    setMsg('');
    setCreds(null);
    try {
      const res = await fetch('/api/mitra/account', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mitraId: p.id }),
      });
      const json = await res.json();
      if (!json.success) setMsg(json.error || 'Gagal reset password.');
      else setCreds({ email: json.email, password: json.password });
    } catch {
      setMsg('Gagal menghubungi server.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#efe2cc] p-4 flex justify-center">
      <div className="w-full max-w-3xl space-y-4">
        <div className="bg-[#0b5b3b] text-[#f7ecdc] rounded-2xl p-5 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold leading-tight">Pendaftar Mitra</h1>
            <p className="text-xs opacity-80">Verifikasi pembayaran, aktifkan, dan buatkan akun dashboard</p>
          </div>
          <a href="/dashboard" className="text-xs underline opacity-90">← Dashboard</a>
        </div>

        {msg && <div className="bg-[#fffbf3] border border-[#e6d6ba] rounded-xl px-4 py-2 text-sm text-[#d1431f]">{msg}</div>}

        {creds && (
          <div className="bg-[rgba(94,143,52,0.12)] border border-[rgba(94,143,52,0.4)] rounded-2xl p-4">
            <p className="text-sm font-bold text-[#4a7329] mb-1">
              {creds.linked ? '✓ Akun lama ditautkan' : '✓ Akun mitra siap — salin & berikan'}
            </p>
            <p className="text-sm text-[#243528]">Email: <b>{creds.email}</b></p>
            {creds.password
              ? <p className="text-sm text-[#243528]">Password: <b className="font-mono">{creds.password}</b></p>
              : <p className="text-xs text-[#8a8068]">Email ini sudah punya akun — password lamanya tetap dipakai.</p>}
            <p className="text-[11px] text-[#8a8068] mt-1">Mitra login di /mitra/login</p>
            <button onClick={() => setCreds(null)} className="mt-2 text-xs text-[#0b5b3b] font-semibold">Tutup</button>
          </div>
        )}

        {/* Filter */}
        <div className="flex gap-2 flex-wrap">
          {(['semua', ...STATUS] as const).map((s) => (
            <button key={s} onClick={() => setFilter(s)}
              className={`text-xs px-3 py-1.5 rounded-full border font-semibold ${
                filter === s ? 'bg-[#0b5b3b] text-[#f7ecdc] border-[#0b5b3b]' : 'bg-[#fffbf3] text-[#243528] border-[#e6d6ba]'
              }`}>
              {s === 'semua' ? 'Semua' : STATUS_STYLE[s].label} ({counts[s] ?? 0})
            </button>
          ))}
        </div>

        {loading ? (
          <p className="text-sm text-[#8a8068] px-2">Memuat…</p>
        ) : shown.length === 0 ? (
          <div className="bg-[#fffbf3] border border-[#e6d6ba] rounded-2xl p-6 text-center text-sm text-[#8a8068]">
            Belum ada pendaftar pada filter ini.
          </div>
        ) : (
          <div className="space-y-3">
            {shown.map((p) => {
              const st = STATUS_STYLE[p.status];
              return (
                <div key={p.id} className="bg-[#fffbf3] border border-[#e6d6ba] rounded-2xl p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <b className="text-sm text-[#243528]">{p.nama}</b>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ background: st.bg, color: st.fg }}>
                          {st.label}
                        </span>
                        {p.hasAccount && <span className="text-[10px] text-[#4a7329] font-bold">🔑 punya akun</span>}
                      </div>
                      <p className="text-xs text-[#8a8068] mt-0.5">
                        {p.no_hp}{p.kota ? ` · ${p.kota}` : ''}{p.email ? ` · ${p.email}` : ''}
                      </p>
                      {p.pengalaman && <p className="text-[11px] text-[#8a8068] mt-1 italic">“{p.pengalaman}”</p>}
                      <p className="text-[10px] text-[#b5a58f] mt-1">
                        Daftar: {new Date(p.created_at).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}
                      </p>
                    </div>
                    <a href={waLink(p.no_hp, p.nama)} target="_blank" rel="noopener noreferrer"
                      className="shrink-0 text-xs rounded-lg bg-[#25D366] text-white px-3 py-1.5 font-semibold">
                      WA
                    </a>
                  </div>

                  <div className="mt-3 border-t border-[#e6d6ba] pt-3 flex flex-wrap gap-2">
                    {STATUS.filter((s) => s !== p.status).map((s) => (
                      <button key={s} onClick={() => ubahStatus(p, s)} disabled={busy}
                        className="text-xs rounded-lg border border-[#e6d6ba] bg-[#f7ecdc] text-[#243528] px-3 py-1.5 font-semibold disabled:opacity-50">
                        → {STATUS_STYLE[s].label}
                      </button>
                    ))}
                    {p.hasAccount ? (
                      <button onClick={() => resetPassword(p)} disabled={busy}
                        className="text-xs rounded-lg px-3 py-1.5 font-semibold bg-[#fde8d8] border border-[#e6c3a3] text-[#a85716] disabled:opacity-50">
                        Reset password
                      </button>
                    ) : (
                      <button onClick={() => { setAcctFor(p); setAcctEmail(p.email || ''); setCreds(null); }}
                        className="text-xs rounded-lg px-3 py-1.5 font-bold bg-[#0b5b3b] text-[#f7ecdc]">
                        Buat akun dashboard
                      </button>
                    )}
                  </div>

                  {acctFor?.id === p.id && (
                    <div className="mt-3 rounded-xl bg-[#f7ecdc] border border-[#e6d6ba] p-3 space-y-2">
                      <label className="block text-[11px] font-medium text-[#8a8068]">Email mitra (untuk login dashboard)</label>
                      <input className={inp} value={acctEmail} onChange={(e) => setAcctEmail(e.target.value)} placeholder="nama@email.com" />
                      <p className="text-[11px] text-[#8a8068]">Password dibuat otomatis dan ditampilkan sekali.</p>
                      <div className="flex gap-2">
                        <button onClick={() => setAcctFor(null)} className="flex-1 rounded-lg bg-[#fffdf8] border border-[#e6d6ba] text-[#243528] py-2 text-xs font-semibold">Batal</button>
                        <button onClick={buatAkun} disabled={busy} className="flex-1 rounded-lg bg-[#0b5b3b] text-[#f7ecdc] py-2 text-xs font-bold disabled:opacity-60">
                          {busy ? '…' : 'Buat akun'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
