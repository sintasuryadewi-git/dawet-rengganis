'use client';

import { useCallback, useEffect, useState } from 'react';

/**
 * Checklist SOP harian. Karyawan = sesi login (server membaca dari cookie
 * Supabase Auth); tidak ada input UUID. Submit hanya aktif bila semua lengkap.
 */
type SopItem = { id: string; urutan: number; teks: string };
type SopState = {
  sopMaster: SopItem[];
  done: string[];
  submitted: boolean;
  approved: boolean;
  tanggal: string;
};

export default function SopClient() {
  const [state, setState] = useState<SopState | null>(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setMsg('');
    try {
      const res = await fetch('/api/hr/sop');
      const json = await res.json();
      if (!json.success) setMsg(json.error || 'Gagal memuat.');
      else setState(json);
    } catch {
      setMsg('Gagal menghubungi server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function toggle(id: string) {
    if (!state || state.approved) return;
    const done = state.done.includes(id)
      ? state.done.filter((x) => x !== id)
      : [...state.done, id];
    setState({ ...state, done });
  }

  async function save(submit: boolean) {
    if (!state) return;
    setLoading(true);
    setMsg('');
    try {
      const res = await fetch('/api/hr/sop', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ doneItemIds: state.done, submit }),
      });
      const json = await res.json();
      if (!json.success) setMsg(json.error || 'Gagal menyimpan.');
      else {
        setState({ ...state, submitted: json.submitted });
        setMsg(submit ? 'Hasil kerja disubmit, menunggu validasi manager.' : 'Tersimpan.');
      }
    } catch {
      setMsg('Gagal menghubungi server.');
    } finally {
      setLoading(false);
    }
  }

  const all = state ? state.done.length >= state.sopMaster.length && state.sopMaster.length > 0 : false;

  return (
    <main className="min-h-screen bg-[#efe2cc] p-4 flex justify-center">
      <div className="w-full max-w-md">
        <div className="bg-[#fffbf3] border border-[#e6d6ba] rounded-2xl p-5 mb-4 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold text-[#0b5b3b]">SOP Harian</h1>
            <p className="text-xs text-[#8a8068]">Dawet Rengganis · {state?.tanggal || '…'}</p>
          </div>
          <a href="/portal" className="text-xs text-[#0b5b3b] font-semibold">← Dashboard</a>
        </div>

        {loading && !state ? (
          <p className="text-sm text-[#8a8068] px-2">Memuat…</p>
        ) : state ? (
          <div className="bg-[#fffbf3] border border-[#e6d6ba] rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <b className="text-sm text-[#243528]">Checklist</b>
              {state.approved ? (
                <span className="text-[11px] font-bold text-[#4a7329]">✓ Tervalidasi</span>
              ) : state.submitted ? (
                <span className="text-[11px] font-bold text-[#a85716]">⏳ Menunggu manager</span>
              ) : null}
            </div>

            <div className="space-y-2">
              {state.sopMaster.map((it) => {
                const checked = state.done.includes(it.id);
                return (
                  <div
                    key={it.id}
                    onClick={() => toggle(it.id)}
                    className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer select-none ${
                      checked
                        ? 'bg-[rgba(94,143,52,0.1)] border-[rgba(94,143,52,0.4)]'
                        : 'bg-[#f7ecdc] border-[#e6d6ba]'
                    } ${state.approved ? 'opacity-70 cursor-default' : ''}`}
                  >
                    <div
                      className={`w-6 h-6 rounded-md grid place-items-center text-white text-sm font-bold shrink-0 ${
                        checked ? 'bg-[#5e8f34]' : 'bg-[#fffdf8] border-2 border-[#e6d6ba]'
                      }`}
                    >
                      {checked ? '✓' : ''}
                    </div>
                    <span className="text-sm font-medium text-[#243528]">{it.teks}</span>
                  </div>
                );
              })}
            </div>

            {msg && <p className="text-xs text-[#8a8068] mt-3">{msg}</p>}

            {!state.approved && (
              <div className="flex gap-2 mt-4">
                <button
                  onClick={() => save(false)}
                  disabled={loading}
                  className="flex-1 rounded-xl bg-[#f7ecdc] border border-[#e6d6ba] text-[#243528] py-2.5 text-sm font-semibold disabled:opacity-60"
                >
                  Simpan
                </button>
                <button
                  onClick={() => save(true)}
                  disabled={loading || !all || state.submitted}
                  className="flex-1 rounded-xl bg-[#0b5b3b] text-[#f7ecdc] py-2.5 text-sm font-bold disabled:opacity-60"
                >
                  Submit Hasil Kerja
                </button>
              </div>
            )}
          </div>
        ) : (
          msg && <p className="text-sm text-[#d1431f] px-2">{msg}</p>
        )}
      </div>
    </main>
  );
}
