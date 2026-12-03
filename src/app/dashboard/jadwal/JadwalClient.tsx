'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';

/** Util tanggal (aman TZ: pakai siang UTC). */
const ymd = (d: Date) => d.toISOString().slice(0, 10);
const parseYMD = (s: string) => new Date(s + 'T12:00:00Z');
const addDays = (s: string, n: number) => { const d = parseYMD(s); d.setUTCDate(d.getUTCDate() + n); return ymd(d); };
function mondayToday(): string {
  const now = new Date(Date.now() + 7 * 3600 * 1000);
  const s = now.toISOString().slice(0, 10);
  const dow = (parseYMD(s).getUTCDay() + 6) % 7;
  return addDays(s, -dow);
}
const DOW = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

const SHIFT_INFO: Record<string, string> = {
  P: 'Pagi 08–16', S: 'Siang 13–21', M: 'Malam 14–22', REG: 'Reguler 08–17', OFF: 'Libur',
};
const GRID_CODES = ['', 'P', 'S', 'M', 'REG', 'OFF'];

type Emp = { id: string; nama: string; posisi: string | null };
type Sched = { employee_id: string; tanggal: string; kode: string; jam_in: string | null; jam_out: string | null; nama_event: string | null };

const key = (emp: string, tgl: string) => `${emp}|${tgl}`;

export default function JadwalClient() {
  const [weekStart, setWeekStart] = useState(mondayToday());
  const [emps, setEmps] = useState<Emp[]>([]);
  const [grid, setGrid] = useState<Map<string, string>>(new Map());           // key -> kode ('' | P/S/M/REG/OFF | EVT)
  const [orig, setOrig] = useState<Map<string, string>>(new Map());
  const [events, setEvents] = useState<Sched[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  const [evForm, setEvForm] = useState<{ employee_id: string; tanggal: string; jam_in: string; jam_out: string; nama_event: string } | null>(null);

  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart]);

  const load = useCallback(async () => {
    setLoading(true);
    setMsg('');
    try {
      const end = addDays(weekStart, 6);
      const res = await fetch(`/api/hr/schedules?start=${weekStart}&end=${end}`);
      const json = await res.json();
      if (!json.success) { setMsg(json.error || 'Gagal memuat.'); return; }
      setEmps(json.employees);
      const g = new Map<string, string>();
      const evs: Sched[] = [];
      for (const s of json.schedules as Sched[]) {
        g.set(key(s.employee_id, s.tanggal), s.kode);
        if (s.kode === 'EVT') evs.push(s);
      }
      setGrid(new Map(g));
      setOrig(new Map(g));
      setEvents(evs);
    } catch {
      setMsg('Gagal menghubungi server.');
    } finally {
      setLoading(false);
    }
  }, [weekStart]);

  useEffect(() => { load(); }, [load]);

  function setCell(emp: string, tgl: string, kode: string) {
    const g = new Map(grid);
    if (kode === '') g.set(key(emp, tgl), '');
    else g.set(key(emp, tgl), kode);
    setGrid(g);
  }

  const dirty = useMemo(() => {
    for (const e of emps) {
      for (const d of days) {
        const k = key(e.id, d);
        const v = grid.get(k) ?? '';
        if (v === 'EVT') continue;
        const o = orig.get(k) ?? '';
        if (o === 'EVT') continue;
        if (v !== o) return true;
      }
    }
    return false;
  }, [grid, orig, emps, days]);

  async function saveGrid() {
    const items: Array<Record<string, unknown>> = [];
    for (const emp of emps) {
      for (const tgl of days) {
        const k = key(emp.id, tgl);
        const cur = grid.get(k) ?? '';
        if (cur === 'EVT') continue;             // event dikelola di panel bawah
        const was = orig.get(k) ?? '';
        if (was === 'EVT') continue;
        if (cur !== was) items.push({ employee_id: emp.id, tanggal: tgl, kode: cur === '' ? null : cur });
      }
    }
    if (items.length === 0) { setMsg('Tidak ada perubahan.'); return; }
    setSaving(true);
    setMsg('');
    try {
      const res = await fetch('/api/hr/schedules', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items }),
      });
      const json = await res.json();
      if (!json.success) setMsg(json.error || 'Gagal menyimpan.');
      else { setMsg(`Tersimpan (${json.upserted} diisi, ${json.deleted} dikosongkan).`); await load(); }
    } catch { setMsg('Gagal menghubungi server.'); }
    finally { setSaving(false); }
  }

  async function saveEvent() {
    if (!evForm) return;
    if (!evForm.employee_id || !evForm.tanggal || !evForm.jam_in || !evForm.jam_out) {
      setMsg('Lengkapi karyawan, tanggal, jam mulai & selesai event.'); return;
    }
    setSaving(true); setMsg('');
    try {
      const res = await fetch('/api/hr/schedules', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: [{ ...evForm, kode: 'EVT' }] }),
      });
      const json = await res.json();
      if (!json.success) setMsg(json.error || 'Gagal.');
      else { setEvForm(null); await load(); }
    } catch { setMsg('Gagal menghubungi server.'); }
    finally { setSaving(false); }
  }

  async function deleteEvent(ev: Sched) {
    if (!window.confirm(`Hapus event ${ev.nama_event || ''} (${ev.tanggal})?`)) return;
    setSaving(true); setMsg('');
    try {
      await fetch('/api/hr/schedules', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: [{ employee_id: ev.employee_id, tanggal: ev.tanggal, kode: null }] }),
      });
      await load();
    } catch { setMsg('Gagal menghubungi server.'); }
    finally { setSaving(false); }
  }

  const empName = (id: string) => emps.find((e) => e.id === id)?.nama ?? id;

  return (
    <main className="min-h-screen bg-[#efe2cc] p-4 flex justify-center">
      <div className="w-full max-w-4xl space-y-4">
        {/* Header */}
        <div className="bg-[#0b5b3b] text-[#f7ecdc] rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold leading-tight">Jadwal Shift</h1>
              <p className="text-xs opacity-80">Roster mingguan + jadwal event jam custom</p>
            </div>
            <a href="/dashboard" className="text-xs underline opacity-90">← Dashboard</a>
          </div>
          <div className="flex items-center gap-2 mt-3 flex-wrap">
            <button onClick={() => setWeekStart(addDays(weekStart, -7))} className="text-xs px-3 py-1.5 rounded-full border border-[#f7ecdc]/40">← Minggu lalu</button>
            <input
              type="date" value={weekStart}
              onChange={(e) => e.target.value && setWeekStart(addDays(e.target.value, -((parseYMD(e.target.value).getUTCDay() + 6) % 7)))}
              className="text-xs rounded-lg px-2 py-1.5 text-[#243528]"
            />
            <button onClick={() => setWeekStart(addDays(weekStart, 7))} className="text-xs px-3 py-1.5 rounded-full border border-[#f7ecdc]/40">Minggu depan →</button>
            <span className="text-[11px] opacity-80">{weekStart} s/d {addDays(weekStart, 6)}</span>
          </div>
        </div>

        {/* Legend */}
        <div className="bg-[#fffbf3] border border-[#e6d6ba] rounded-xl px-4 py-2 text-[11px] text-[#8a8068] flex gap-3 flex-wrap">
          {Object.entries(SHIFT_INFO).map(([k, v]) => (<span key={k}><b className="text-[#0b5b3b]">{k}</b> {v}</span>))}
          <span><b className="text-[#c46a1b]">EVT</b> event (atur di bawah)</span>
        </div>

        {msg && <div className="bg-[#fffbf3] border border-[#e6d6ba] rounded-xl px-4 py-2 text-sm text-[#243528]">{msg}</div>}

        {/* Grid */}
        {loading ? (
          <p className="text-sm text-[#8a8068] px-2">Memuat…</p>
        ) : emps.length === 0 ? (
          <div className="bg-[#fffbf3] border border-[#e6d6ba] rounded-2xl p-6 text-center text-sm text-[#8a8068]">
            Belum ada karyawan aktif. Tambah dulu di Kelola Karyawan.
          </div>
        ) : (
          <div className="bg-[#fffbf3] border border-[#e6d6ba] rounded-2xl p-3 overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr>
                  <th className="text-left p-2 text-xs text-[#8a8068] sticky left-0 bg-[#fffbf3]">Karyawan</th>
                  {days.map((d, i) => (
                    <th key={d} className="p-2 text-center text-[11px] text-[#8a8068] font-semibold whitespace-nowrap">
                      {DOW[i]}<br /><span className="font-normal">{d.slice(8)}/{d.slice(5, 7)}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {emps.map((e) => (
                  <tr key={e.id} className="border-t border-[#f0e6d2]">
                    <td className="p-2 text-[#243528] font-medium whitespace-nowrap sticky left-0 bg-[#fffbf3]">{e.nama}</td>
                    {days.map((d) => {
                      const k = key(e.id, d);
                      const val = grid.get(k) ?? '';
                      if (val === 'EVT') {
                        const ev = events.find((x) => x.employee_id === e.id && x.tanggal === d);
                        return (
                          <td key={d} className="p-1 text-center">
                            <span className="inline-block text-[10px] font-bold text-[#c46a1b] bg-[#fde8d8] border border-[#e6c3a3] rounded px-1.5 py-1 leading-tight">
                              EVT<br />{ev?.jam_in}–{ev?.jam_out}
                            </span>
                          </td>
                        );
                      }
                      return (
                        <td key={d} className="p-1 text-center">
                          <select
                            value={val}
                            onChange={(ev) => setCell(e.id, d, ev.target.value)}
                            className={`w-full rounded-md border px-1 py-1.5 text-xs outline-none ${
                              val === 'OFF' ? 'bg-[#f3eadd] text-[#8a8068] border-[#e6d6ba]'
                              : val === '' ? 'bg-[#fffdf8] text-[#bbb] border-[#eadfca]'
                              : 'bg-[rgba(94,143,52,0.1)] text-[#4a7329] border-[rgba(94,143,52,0.35)] font-semibold'
                            }`}
                          >
                            {GRID_CODES.map((c) => (<option key={c} value={c}>{c === '' ? '—' : c}</option>))}
                          </select>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="flex items-center justify-between mt-3">
              <span className="text-[11px] text-[#8a8068]">“—” = belum diatur (dianggap libur). Perubahan grid disimpan sekaligus.</span>
              <button onClick={saveGrid} disabled={saving || !dirty} className="rounded-xl bg-[#0b5b3b] text-[#f7ecdc] px-4 py-2 text-sm font-bold disabled:opacity-50">
                {saving ? 'Menyimpan…' : 'Simpan jadwal'}
              </button>
            </div>
          </div>
        )}

        {/* Jadwal Event */}
        {emps.length > 0 && (
          <div className="bg-[#fffbf3] border border-[#e6d6ba] rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-[#c46a1b]">Jadwal Event (jam custom)</h2>
              {!evForm && (
                <button onClick={() => setEvForm({ employee_id: emps[0].id, tanggal: days[0], jam_in: '', jam_out: '', nama_event: '' })} className="text-xs rounded-lg bg-[#fde8d8] border border-[#e6c3a3] text-[#a85716] px-3 py-1.5 font-semibold">+ Tambah event</button>
              )}
            </div>

            {evForm && (
              <div className="rounded-xl bg-[#f7ecdc] border border-[#e6d6ba] p-3 space-y-2 mb-3">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] text-[#8a8068] mb-1">Karyawan</label>
                    <select value={evForm.employee_id} onChange={(e) => setEvForm({ ...evForm, employee_id: e.target.value })} className="w-full rounded-lg border border-[#e6d6ba] bg-[#fffdf8] px-2 py-2 text-sm">
                      {emps.map((e) => (<option key={e.id} value={e.id}>{e.nama}</option>))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#8a8068] mb-1">Tanggal</label>
                    <select value={evForm.tanggal} onChange={(e) => setEvForm({ ...evForm, tanggal: e.target.value })} className="w-full rounded-lg border border-[#e6d6ba] bg-[#fffdf8] px-2 py-2 text-sm">
                      {days.map((d, i) => (<option key={d} value={d}>{DOW[i]} {d}</option>))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#8a8068] mb-1">Jam mulai</label>
                    <input type="time" value={evForm.jam_in} onChange={(e) => setEvForm({ ...evForm, jam_in: e.target.value })} className="w-full rounded-lg border border-[#e6d6ba] bg-[#fffdf8] px-2 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#8a8068] mb-1">Jam selesai</label>
                    <input type="time" value={evForm.jam_out} onChange={(e) => setEvForm({ ...evForm, jam_out: e.target.value })} className="w-full rounded-lg border border-[#e6d6ba] bg-[#fffdf8] px-2 py-2 text-sm" />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-[11px] text-[#8a8068] mb-1">Nama event (opsional)</label>
                    <input value={evForm.nama_event} onChange={(e) => setEvForm({ ...evForm, nama_event: e.target.value })} placeholder="mis. Catering 100 porsi" className="w-full rounded-lg border border-[#e6d6ba] bg-[#fffdf8] px-2 py-2 text-sm" />
                  </div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => setEvForm(null)} className="flex-1 rounded-lg bg-[#fffdf8] border border-[#e6d6ba] text-[#243528] py-2 text-xs font-semibold">Batal</button>
                  <button onClick={saveEvent} disabled={saving} className="flex-1 rounded-lg bg-[#c46a1b] text-white py-2 text-xs font-bold disabled:opacity-60">Simpan event</button>
                </div>
              </div>
            )}

            {events.length === 0 ? (
              <p className="text-xs text-[#8a8068]">Belum ada event minggu ini.</p>
            ) : (
              <div className="space-y-2">
                {events.map((ev) => (
                  <div key={key(ev.employee_id, ev.tanggal)} className="flex items-center justify-between rounded-lg bg-[#f7ecdc] border border-[#e6d6ba] px-3 py-2">
                    <span className="text-xs text-[#243528]">
                      <b>{empName(ev.employee_id)}</b> · {ev.tanggal} · {ev.jam_in}–{ev.jam_out}
                      {ev.nama_event ? ` · ${ev.nama_event}` : ''}
                    </span>
                    <button onClick={() => deleteEvent(ev)} className="text-xs text-[#d1431f] font-semibold">Hapus</button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
