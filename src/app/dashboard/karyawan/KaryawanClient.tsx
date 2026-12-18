'use client';

import { useCallback, useEffect, useState } from 'react';

const rp = (n: number) => 'Rp' + Math.round(n || 0).toLocaleString('id-ID');

type Account = { role: string; email: string | null; authUserId: string };
type Emp = {
  id: string;
  nama: string;
  posisi: string | null;
  cabang: string;
  branch_id: string | null;
  pola_jadwal: string;
  basis_bayar: string;
  status_kontrak: string | null;
  gaji_pokok: number;
  tunj_jabatan: number;
  upah_harian: number;
  upah_per_jam: number;
  /** null = ikut pengaturan global di Pengaturan HR. */
  tunj_kinerja_maks: number | null;
  tunj_makan_harian: number | null;
  tunj_transport_harian: number | null;
  bonus_disiplin: number | null;
  aktif: boolean;
  tgl_masuk: string | null;
  account: Account | null;
};
type EmpForm = Partial<Emp>;

const EMPTY: EmpForm = {
  nama: '', posisi: '', cabang: '', branch_id: null, pola_jadwal: 'Shift',
  basis_bayar: 'Bulanan', status_kontrak: 'Tetap',
  gaji_pokok: 0, tunj_jabatan: 0, upah_harian: 0, upah_per_jam: 0, tgl_masuk: '',
  tunj_kinerja_maks: null, tunj_makan_harian: null,
  tunj_transport_harian: null, bonus_disiplin: null,
};

/** Komponen yang bisa diisi per karyawan, kosong = ikut global. */
const KOMPONEN: { k: keyof Emp; label: string; satuan: string }[] = [
  { k: 'tunj_kinerja_maks',     label: 'Tunj. kinerja maks',  satuan: '/bln' },
  { k: 'bonus_disiplin',        label: 'Bonus disiplin',      satuan: '/bln' },
  { k: 'tunj_makan_harian',     label: 'Uang makan',          satuan: '/hari' },
  { k: 'tunj_transport_harian', label: 'Uang transport',      satuan: '/hari' },
];

const inp = 'w-full rounded-lg border border-[#e6d6ba] bg-[#fffdf8] px-3 py-2 text-sm outline-none focus:border-[#0b5b3b]';
const lbl = 'block text-[11px] font-medium text-[#8a8068] mb-1';

type CabangRingkas = { id: string; nama: string; lat: number | null };

export default function KaryawanClient() {
  const [cabangList, setCabangList] = useState<CabangRingkas[]>([]);
  // Nilai global, dipakai sebagai placeholder: mengosongkan kolom komponen
  // berarti ikut angka ini, dan angkanya harus kelihatan supaya tidak perlu
  // membuka halaman Pengaturan HR untuk tahu apa yang diwarisi.
  const [global, setGlobal] = useState<Record<string, number> | null>(null);
  const [emps, setEmps] = useState<Emp[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  const [form, setForm] = useState<EmpForm | null>(null); // form tambah/edit terbuka
  const [saving, setSaving] = useState(false);

  const [acctFor, setAcctFor] = useState<Emp | null>(null);
  const [acct, setAcct] = useState<{ mode: 'create' | 'link'; email: string; password: string; role: string }>({
    mode: 'create', email: '', password: '', role: 'staff',
  });
  const [creds, setCreds] = useState<{ email: string; password: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setMsg('');
    try {
      const res = await fetch('/api/hr/employees');
      const json = await res.json();
      if (!json.success) setMsg(json.error || 'Gagal memuat.');
      else setEmps(json.employees);
    } catch {
      setMsg('Gagal menghubungi server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // Daftar cabang untuk pilihan di form. Diambil dari master yang sama dengan
  // yang dipakai geofence, jadi tidak mungkin memilih cabang yang tidak ada.
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/hr/master');
        const json = await res.json();
        if (json.success) {
          setGlobal(json.parameter as Record<string, number>);
          setCabangList(
            (json.cabang as CabangRingkas[])
              .filter((c) => (c as unknown as { aktif?: boolean }).aktif !== false)
              .map((c) => ({ id: c.id, nama: c.nama, lat: c.lat }))
          );
        }
      } catch { /* form tetap bisa dipakai; pilihan cabang saja yang kosong */ }
    })();
  }, []);

  async function saveEmp() {
    if (!form) return;
    if (!form.nama?.trim()) { setMsg('Nama wajib diisi.'); return; }
    if (!form.branch_id) { setMsg('Pilih cabang dulu — tanpa itu karyawan tidak bisa absen.'); return; }
    setSaving(true);
    setMsg('');
    try {
      const editing = Boolean(form.id);
      const res = await fetch('/api/hr/employees', {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!json.success) setMsg(json.error || 'Gagal menyimpan.');
      else { setForm(null); await load(); }
    } catch {
      setMsg('Gagal menghubungi server.');
    } finally {
      setSaving(false);
    }
  }

  async function toggleAktif(e: Emp) {
    await fetch('/api/hr/employees', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: e.id, aktif: !e.aktif }),
    });
    await load();
  }

  async function resetPassword(e: Emp) {
    if (!window.confirm(`Reset password untuk ${e.nama}? Password lama langsung tidak berlaku.`)) return;
    setSaving(true);
    setMsg('');
    setCreds(null);
    try {
      const res = await fetch('/api/hr/accounts', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ employeeId: e.id }),
      });
      const json = await res.json();
      if (!json.success) setMsg(json.error || 'Gagal reset password.');
      else setCreds({ email: json.email, password: json.password });
    } catch {
      setMsg('Gagal menghubungi server.');
    } finally {
      setSaving(false);
    }
  }

  async function submitAccount() {
    if (!acctFor) return;
    setSaving(true);
    setMsg('');
    setCreds(null);
    try {
      const res = await fetch('/api/hr/accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employeeId: acctFor.id,
          mode: acct.mode,
          email: acct.email,
          password: acct.password,
          role: acct.role,
        }),
      });
      const json = await res.json();
      if (!json.success) { setMsg(json.error || 'Gagal.'); }
      else {
        if (json.password) setCreds({ email: json.email, password: json.password });
        setAcctFor(null);
        setAcct({ mode: 'create', email: '', password: '', role: 'staff' });
        await load();
      }
    } catch {
      setMsg('Gagal menghubungi server.');
    } finally {
      setSaving(false);
    }
  }

  const basis = form?.basis_bayar || 'Bulanan';

  return (
    <main className="min-h-screen bg-[#efe2cc] p-4 flex justify-center">
      <div className="w-full max-w-2xl space-y-4">
        {/* Header */}
        <div className="bg-[#0b5b3b] text-[#f7ecdc] rounded-2xl p-5 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold leading-tight">Kelola Karyawan</h1>
            <p className="text-xs opacity-80">Tambah karyawan & buat akun login — tanpa SQL</p>
          </div>
          <a href="/dashboard" className="text-xs underline opacity-90">← Dashboard</a>
        </div>

        {msg && (
          <div className="bg-[#fffbf3] border border-[#e6d6ba] rounded-xl px-4 py-2 text-sm text-[#d1431f]">{msg}</div>
        )}

        {/* Kredensial baru dibuat */}
        {creds && (
          <div className="bg-[rgba(94,143,52,0.12)] border border-[rgba(94,143,52,0.4)] rounded-2xl p-4">
            <p className="text-sm font-bold text-[#4a7329] mb-1">✓ Kredensial akun — salin & berikan ke staff</p>
            <p className="text-sm text-[#243528]">Email: <b>{creds.email}</b></p>
            <p className="text-sm text-[#243528]">Password: <b className="font-mono">{creds.password}</b></p>
            <p className="text-[11px] text-[#8a8068] mt-1">Password ini hanya ditampilkan sekali. Login di /hr/login.</p>
            <button onClick={() => setCreds(null)} className="mt-2 text-xs text-[#0b5b3b] font-semibold">Tutup</button>
          </div>
        )}

        {/* Tombol tambah */}
        {!form && (
          <button
            onClick={() => setForm({ ...EMPTY })}
            className="rounded-xl bg-[#c46a1b] text-white px-4 py-2.5 text-sm font-bold"
          >
            + Tambah Karyawan
          </button>
        )}

        {/* Form tambah/edit */}
        {form && (
          <div className="bg-[#fffbf3] border border-[#e6d6ba] rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#0b5b3b]">{form.id ? 'Edit' : 'Karyawan baru'}</h2>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className={lbl}>Nama *</label>
                <input className={inp} value={form.nama ?? ''} onChange={(e) => setForm({ ...form, nama: e.target.value })} />
              </div>
              <div>
                <label className={lbl}>Posisi</label>
                <input className={inp} value={form.posisi ?? ''} onChange={(e) => setForm({ ...form, posisi: e.target.value })} placeholder="Kasir / Barista…" />
              </div>
              <div>
                <label className={lbl}>Cabang</label>
                {/*
                  Dulu ini kolom teks bebas, dan geofence mencocokkannya ke
                  nama lokasi dengan persamaan teks persis — satu salah ketik
                  dan absensinya gagal tanpa petunjuk sebabnya. Sekarang
                  memilih dari daftar cabang yang benar-benar ada.
                */}
                <select
                  aria-label="Cabang"
                  className={inp}
                  value={form.branch_id ?? ''}
                  onChange={(e) => {
                    const id = e.target.value;
                    const c = cabangList.find((x) => x.id === id);
                    setForm({ ...form, branch_id: id || null, cabang: c?.nama ?? '' });
                  }}
                >
                  <option value="">— pilih cabang —</option>
                  {cabangList.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nama}{c.lat === null ? ' (titik absen belum diatur)' : ''}
                    </option>
                  ))}
                </select>
                {cabangList.length === 0 && (
                  <p className="mt-1 text-[11px] text-[#A85716]">
                    Belum ada cabang. Tambahkan dulu di Pengaturan HR → Cabang &amp; geofence.
                  </p>
                )}
              </div>
              <div>
                <label className={lbl}>Pola jadwal</label>
                <select className={inp} value={form.pola_jadwal} onChange={(e) => setForm({ ...form, pola_jadwal: e.target.value })}>
                  <option>Shift</option><option>Non-Shift</option>
                </select>
              </div>
              <div>
                <label className={lbl}>Basis bayar</label>
                <select className={inp} value={form.basis_bayar} onChange={(e) => setForm({ ...form, basis_bayar: e.target.value })}>
                  <option>Bulanan</option><option>Harian</option><option>Per Jam</option>
                </select>
              </div>
              <div>
                <label className={lbl}>Status kontrak</label>
                <select className={inp} value={form.status_kontrak ?? ''} onChange={(e) => setForm({ ...form, status_kontrak: e.target.value })}>
                  <option value="">—</option><option>Tetap</option><option>PKWT</option><option>Harian Lepas</option>
                </select>
              </div>
              <div>
                <label className={lbl}>Tgl masuk</label>
                <input type="date" className={inp} value={form.tgl_masuk ?? ''} onChange={(e) => setForm({ ...form, tgl_masuk: e.target.value })} />
              </div>

              {basis === 'Bulanan' && (
                <>
                  <div>
                    <label className={lbl}>Gaji pokok / bln</label>
                    <input type="number" className={inp} value={form.gaji_pokok ?? 0} onChange={(e) => setForm({ ...form, gaji_pokok: Number(e.target.value) })} />
                  </div>
                  <div>
                    <label className={lbl}>Tunj. jabatan / bln</label>
                    <input type="number" className={inp} value={form.tunj_jabatan ?? 0} onChange={(e) => setForm({ ...form, tunj_jabatan: Number(e.target.value) })} />
                  </div>
                </>
              )}
              <div className="sm:col-span-2 mt-1 rounded-xl bg-[#faf7f0] p-3">
                <p className="text-[11px] font-bold text-[#382E25]">
                  Tunjangan &amp; bonus khusus orang ini
                </p>
                <p className="mt-0.5 text-[11px] leading-snug text-[#6F6354]">
                  Kosongkan untuk ikut Pengaturan HR. Isi <b>0</b> bila memang tidak diberi —
                  kosong dan nol berbeda artinya.
                </p>
                <div className="mt-2 grid gap-3 sm:grid-cols-2">
                  {KOMPONEN.map(({ k, label, satuan }) => {
                    const g = global?.[k as string];
                    const v = form[k as keyof EmpForm] as number | null | undefined;
                    return (
                      <div key={k as string}>
                        <label className={lbl}>{label} <span className="font-normal">{satuan}</span></label>
                        <input
                          type="number" min={0} className={inp}
                          placeholder={g === undefined ? 'ikut Pengaturan HR' : `ikut global: ${rp(g)}`}
                          value={v === null || v === undefined ? '' : v}
                          onChange={(e) => setForm({
                            ...form,
                            [k]: e.target.value === '' ? null : Number(e.target.value),
                          })}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              {basis === 'Harian' && (
                <div>
                  <label className={lbl}>Upah harian</label>
                  <input type="number" className={inp} value={form.upah_harian ?? 0} onChange={(e) => setForm({ ...form, upah_harian: Number(e.target.value) })} />
                </div>
              )}
              {basis === 'Per Jam' && (
                <div>
                  <label className={lbl}>Upah per jam</label>
                  <input type="number" className={inp} value={form.upah_per_jam ?? 0} onChange={(e) => setForm({ ...form, upah_per_jam: Number(e.target.value) })} />
                </div>
              )}
            </div>
            <div className="flex gap-2 pt-1">
              <button onClick={() => setForm(null)} className="flex-1 rounded-xl bg-[#f7ecdc] border border-[#e6d6ba] text-[#243528] py-2.5 text-sm font-semibold">Batal</button>
              <button onClick={saveEmp} disabled={saving} className="flex-1 rounded-xl bg-[#0b5b3b] text-[#f7ecdc] py-2.5 text-sm font-bold disabled:opacity-60">{saving ? 'Menyimpan…' : 'Simpan'}</button>
            </div>
          </div>
        )}

        {/* Daftar karyawan */}
        {loading ? (
          <p className="text-sm text-[#8a8068] px-2">Memuat…</p>
        ) : emps.length === 0 ? (
          <div className="bg-[#fffbf3] border border-[#e6d6ba] rounded-2xl p-6 text-center text-sm text-[#8a8068]">
            Belum ada karyawan. Klik “Tambah Karyawan”.
          </div>
        ) : (
          <div className="space-y-3">
            {emps.map((e) => (
              <div key={e.id} className={`bg-[#fffbf3] border rounded-2xl p-4 ${e.aktif ? 'border-[#e6d6ba]' : 'border-[#e6d6ba] opacity-60'}`}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <b className="text-sm text-[#243528]">{e.nama}</b>
                    {!e.aktif && <span className="ml-2 text-[10px] font-bold text-[#d1431f]">NONAKTIF</span>}
                    <p className="text-xs text-[#8a8068]">
                      {[e.posisi, e.basis_bayar, e.status_kontrak].filter(Boolean).join(' · ')}
                    </p>
                    <p className="text-[11px] text-[#8a8068] mt-0.5">
                      {e.basis_bayar === 'Bulanan' && `${rp(e.gaji_pokok)}/bln`}
                      {e.basis_bayar === 'Harian' && `${rp(e.upah_harian)}/hari`}
                      {e.basis_bayar === 'Per Jam' && `${rp(e.upah_per_jam)}/jam`}
                      {' · '}{e.pola_jadwal}{' · '}{e.cabang}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <button onClick={() => setForm({ ...e })} className="text-xs text-[#0b5b3b] font-semibold">Edit</button>
                    <button onClick={() => toggleAktif(e)} className="text-xs text-[#a85716]">{e.aktif ? 'Nonaktifkan' : 'Aktifkan'}</button>
                  </div>
                </div>

                <div className="mt-3 border-t border-[#e6d6ba] pt-2 flex items-center justify-between">
                  {e.account ? (
                    <span className="text-[11px] text-[#4a7329]">
                      🔑 {e.account.email ?? 'akun tertaut'} · <b>{e.account.role}</b>
                    </span>
                  ) : (
                    <span className="text-[11px] text-[#a85716]">Belum ada akun login</span>
                  )}
                  <div className="flex items-center gap-2">
                    {e.account && (
                      <button
                        onClick={() => resetPassword(e)}
                        disabled={saving}
                        className="text-xs rounded-lg bg-[#fde8d8] border border-[#e6c3a3] text-[#a85716] px-3 py-1.5 font-semibold disabled:opacity-60"
                      >
                        Reset password
                      </button>
                    )}
                    <button
                      onClick={() => { setAcctFor(e); setAcct({ mode: 'create', email: e.account?.email ?? '', password: '', role: (e.account?.role as string) || 'staff' }); }}
                      className="text-xs rounded-lg bg-[#f7ecdc] border border-[#e6d6ba] text-[#243528] px-3 py-1.5 font-semibold"
                    >
                      {e.account ? 'Ubah akun' : 'Buat/Tautkan akun'}
                    </button>
                  </div>
                </div>

                {/* Panel akun */}
                {acctFor?.id === e.id && (
                  <div className="mt-3 rounded-xl bg-[#f7ecdc] border border-[#e6d6ba] p-3 space-y-2">
                    <div className="flex gap-2">
                      {(['create', 'link'] as const).map((m) => (
                        <button
                          key={m}
                          onClick={() => setAcct({ ...acct, mode: m })}
                          className={`flex-1 text-xs rounded-lg py-1.5 font-semibold border ${
                            acct.mode === m ? 'bg-[#0b5b3b] text-[#f7ecdc] border-[#0b5b3b]' : 'bg-[#fffdf8] text-[#243528] border-[#e6d6ba]'
                          }`}
                        >
                          {m === 'create' ? 'Buat akun baru' : 'Tautkan yang sudah ada'}
                        </button>
                      ))}
                    </div>
                    <div>
                      <label className={lbl}>Email staff</label>
                      <input className={inp} value={acct.email} onChange={(ev) => setAcct({ ...acct, email: ev.target.value })} placeholder="nama@email.com" />
                    </div>
                    {acct.mode === 'create' && (
                      <div>
                        <label className={lbl}>Password (kosongkan = dibuat otomatis)</label>
                        <input className={inp} value={acct.password} onChange={(ev) => setAcct({ ...acct, password: ev.target.value })} placeholder="min. 6 karakter" />
                      </div>
                    )}
                    <div>
                      <label className={lbl}>Peran</label>
                      <select className={inp} value={acct.role} onChange={(ev) => setAcct({ ...acct, role: ev.target.value })}>
                        <option value="staff">staff</option>
                        <option value="manager">manager</option>
                      </select>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => setAcctFor(null)} className="flex-1 rounded-lg bg-[#fffdf8] border border-[#e6d6ba] text-[#243528] py-2 text-xs font-semibold">Batal</button>
                      <button onClick={submitAccount} disabled={saving} className="flex-1 rounded-lg bg-[#0b5b3b] text-[#f7ecdc] py-2 text-xs font-bold disabled:opacity-60">{saving ? '…' : 'Simpan akun'}</button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
