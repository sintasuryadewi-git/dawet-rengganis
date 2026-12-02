'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Antrean validasi SOP untuk manager. Menampilkan staff yang sudah submit,
 * manager memilih satu, mengambil/mengunggah foto bukti, lalu approve.
 */
type QueueItem = {
  employeeId: string;
  nama: string;
  tanggal: string;
  doneCount: number;
  totalSop: number;
  approved: boolean;
  hasPhoto: boolean;
};

export default function ValidasiClient() {
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [tanggal, setTanggal] = useState('');
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [active, setActive] = useState<string | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setMsg('');
    try {
      const res = await fetch('/api/hr/validate');
      const json = await res.json();
      if (!json.success) {
        setMsg(json.error || 'Gagal memuat antrean.');
      } else {
        setQueue(json.queue);
        setTanggal(json.tanggal);
      }
    } catch {
      setMsg('Gagal menghubungi server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function pickPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setPhoto(reader.result as string);
    reader.readAsDataURL(file);
  }

  async function approve(item: QueueItem) {
    if (!photo) {
      setMsg('Ambil/unggah foto bukti dulu sebelum validasi.');
      return;
    }
    setSaving(true);
    setMsg('');
    try {
      const res = await fetch('/api/hr/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ employeeId: item.employeeId, tanggal: item.tanggal, photoBase64: photo }),
      });
      const json = await res.json();
      if (!json.success) {
        setMsg(json.error || 'Gagal validasi.');
      } else {
        setMsg(`Validasi ${item.nama} tersimpan.`);
        setActive(null);
        setPhoto(null);
        if (fileRef.current) fileRef.current.value = '';
        await load();
      }
    } catch {
      setMsg('Gagal menghubungi server.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#efe2cc] p-4 flex justify-center">
      <div className="w-full max-w-lg">
        <div className="bg-[#fffbf3] border border-[#e6d6ba] rounded-2xl p-5 mb-4 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold text-[#0b5b3b]">Validasi SOP</h1>
            <p className="text-xs text-[#8a8068]">{tanggal || '—'} · foto bukti wajib</p>
          </div>
          <button
            onClick={load}
            disabled={loading}
            className="rounded-lg bg-[#f7ecdc] border border-[#e6d6ba] text-[#243528] px-3 py-2 text-xs font-semibold disabled:opacity-60"
          >
            ↻ Muat ulang
          </button>
        </div>

        {msg && (
          <div className="bg-[#fffbf3] border border-[#e6d6ba] rounded-xl px-4 py-2 mb-3 text-sm text-[#243528]">
            {msg}
          </div>
        )}

        {loading ? (
          <p className="text-sm text-[#8a8068] px-2">Memuat…</p>
        ) : queue.length === 0 ? (
          <div className="bg-[#fffbf3] border border-[#e6d6ba] rounded-2xl p-6 text-center text-sm text-[#8a8068]">
            Belum ada SOP yang disubmit untuk divalidasi hari ini.
          </div>
        ) : (
          <div className="space-y-3">
            {queue.map((item) => {
              const complete = item.doneCount >= item.totalSop && item.totalSop > 0;
              const isActive = active === item.employeeId;
              return (
                <div key={item.employeeId} className="bg-[#fffbf3] border border-[#e6d6ba] rounded-2xl p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <b className="text-sm text-[#243528]">{item.nama}</b>
                      <p className="text-xs text-[#8a8068]">
                        SOP {item.doneCount}/{item.totalSop}
                        {complete ? ' · lengkap' : ' · belum lengkap'}
                      </p>
                    </div>
                    {item.approved ? (
                      <span className="text-[11px] font-bold text-[#4a7329]">
                        ✓ Tervalidasi{item.hasPhoto ? ' · 📷' : ''}
                      </span>
                    ) : (
                      <button
                        onClick={() => {
                          setActive(isActive ? null : item.employeeId);
                          setPhoto(null);
                          setMsg('');
                        }}
                        className="rounded-lg bg-[#0b5b3b] text-[#f7ecdc] px-3 py-1.5 text-xs font-bold"
                      >
                        {isActive ? 'Tutup' : 'Validasi'}
                      </button>
                    )}
                  </div>

                  {isActive && !item.approved && (
                    <div className="mt-3 border-t border-[#e6d6ba] pt-3">
                      {!complete && (
                        <p className="text-xs text-[#a85716] mb-2">
                          Catatan: staff ini belum menyelesaikan semua SOP.
                        </p>
                      )}
                      <input
                        ref={fileRef}
                        type="file"
                        accept="image/*"
                        capture="environment"
                        onChange={pickPhoto}
                        className="block w-full text-xs text-[#243528] mb-3 file:mr-3 file:rounded-lg file:border-0 file:bg-[#f7ecdc] file:px-3 file:py-2 file:text-xs file:font-semibold"
                      />
                      {photo && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={photo}
                          alt="bukti"
                          className="w-full max-h-52 object-cover rounded-xl border border-[#e6d6ba] mb-3"
                        />
                      )}
                      <button
                        onClick={() => approve(item)}
                        disabled={saving || !photo}
                        className="w-full rounded-xl bg-[#0b5b3b] text-[#f7ecdc] py-2.5 text-sm font-bold disabled:opacity-60"
                      >
                        {saving ? 'Menyimpan…' : 'Approve dengan foto bukti'}
                      </button>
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
