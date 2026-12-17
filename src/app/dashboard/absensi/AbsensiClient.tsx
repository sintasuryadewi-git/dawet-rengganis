'use client';

import { useCallback, useEffect, useState } from 'react';
import { AdminLayout } from '@/components/AdminLayout';
import type { BarisAbsensi } from '@/lib/absensi';
import type { StatusAbsen } from '@/lib/hr';

const kartu = 'rounded-2xl bg-white border border-gray-200 p-4';
const tombol = 'rounded-xl px-3.5 py-2 text-xs font-bold transition-colors disabled:opacity-50';
const kendali = 'rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm';

const STATUS: StatusAbsen[] = ['Hadir', 'Telat', 'Izin', 'Sakit', 'Cuti', 'Alpha', 'Libur'];

const WARNA: Record<string, string> = {
  Hadir: 'bg-[#e6f0e6] text-[#2f5d3a]',
  Telat: 'bg-[#fdeede] text-[#A85716]',
  Cuti: 'bg-[#e6f0e6] text-[#2f5d3a]',
  Sakit: 'bg-[#fdeede] text-[#A85716]',
  Izin: 'bg-[#eee9df] text-[#6F6354]',
  Alpha: 'bg-[#f7e2dd] text-[#9A3B28]',
  Libur: 'bg-gray-100 text-gray-500',
};

type Karyawan = { id: string; nama: string };

function periodeSekarang(): string {
  return new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 7);
}

export default function AbsensiClient() {
  const [karyawan, setKaryawan] = useState<Karyawan[]>([]);
  const [pilih, setPilih] = useState('');
  const [periode, setPeriode] = useState(periodeSekarang());
  const [baris, setBaris] = useState<BarisAbsensi[]>([]);
  const [muat, setMuat] = useState(false);
  const [edit, setEdit] = useState<string | null>(null);
  const [form, setForm] = useState<{ status: StatusAbsen; dibayar: boolean; catatan: string }>({
    status: 'Hadir', dibayar: true, catatan: '',
  });
  const [sibuk, setSibuk] = useState(false);
  const [pesan, setPesan] = useState<{ tipe: 'ok' | 'err'; teks: string } | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/hr/employees');
        const json = await res.json();
        const list: Karyawan[] = (json.employees || json.data || [])
          .filter((e: { aktif?: boolean }) => e.aktif !== false)
          .map((e: { id: string; nama: string }) => ({ id: e.id, nama: e.nama }));
        setKaryawan(list);
        if (list.length > 0) setPilih(list[0].id);
      } catch {
        setPesan({ tipe: 'err', teks: 'Gagal memuat daftar karyawan.' });
      }
    })();
  }, []);

  const ambil = useCallback(async () => {
    if (!pilih) return;
    setMuat(true);
    try {
      const res = await fetch(
        `/api/hr/absensi?employeeId=${encodeURIComponent(pilih)}&periode=${periode}`
      );
      const json = await res.json();
      if (!json.success) setPesan({ tipe: 'err', teks: json.error || 'Gagal memuat.' });
      else setBaris(json.baris as BarisAbsensi[]);
    } catch {
      setPesan({ tipe: 'err', teks: 'Gagal menghubungi server.' });
    } finally {
      setMuat(false);
    }
  }, [pilih, periode]);

  useEffect(() => { ambil(); }, [ambil]);

  function mulaiEdit(b: BarisAbsensi) {
    setEdit(b.tanggal);
    setForm({
      status: (b.status || 'Hadir') as StatusAbsen,
      dibayar: b.dibayar !== false,
      catatan: '',
    });
  }

  async function putuskanLembur(b: BarisAbsensi, setuju: boolean) {
    setSibuk(true);
    setPesan(null);
    try {
      const res = await fetch('/api/hr/absensi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ aksi: 'lembur', employeeId: pilih, tanggal: b.tanggal, setuju }),
      });
      const json = await res.json();
      if (!json.success) setPesan({ tipe: 'err', teks: json.error || 'Gagal.' });
      else {
        setPesan({
          tipe: 'ok',
          teks: setuju
            ? `Lembur ${b.jamLembur} jam pada ${b.tanggal} disetujui.`
            : `Persetujuan lembur ${b.tanggal} dicabut.`,
        });
        await ambil();
      }
    } catch {
      setPesan({ tipe: 'err', teks: 'Gagal menghubungi server.' });
    } finally {
      setSibuk(false);
    }
  }

  async function simpan(tanggal: string) {
    // Server menolak koreksi tanpa alasan, dan memang harus. Ditahan di sini
    // juga supaya yang mengoreksi tahu sebelum menekan, bukan sesudah.
    if (form.catatan.trim().length < 3) {
      setPesan({ tipe: 'err', teks: 'Tulis alasan koreksinya — minimal beberapa kata.' });
      return;
    }
    setSibuk(true);
    setPesan(null);
    try {
      const res = await fetch('/api/hr/absensi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employeeId: pilih, tanggal,
          status: form.status, dibayar: form.dibayar, catatan: form.catatan,
        }),
      });
      const json = await res.json();
      if (!json.success) setPesan({ tipe: 'err', teks: json.error || 'Gagal menyimpan.' });
      else {
        setPesan({ tipe: 'ok', teks: `${tanggal} dikoreksi jadi ${form.status}.` });
        setEdit(null);
        await ambil();
      }
    } catch {
      setPesan({ tipe: 'err', teks: 'Gagal menghubungi server.' });
    } finally {
      setSibuk(false);
    }
  }

  const kosongTerjadwal = baris.filter((b) => b.kode !== 'OFF' && !b.status).length;

  return (
    <AdminLayout title="Koreksi Absensi">
      <div className="space-y-4">
        <div className={kartu}>
          <div className="flex flex-wrap items-center gap-2">
            <label className="text-xs text-[#6F6354]" htmlFor="pilih-karyawan">Karyawan</label>
            <select
              id="pilih-karyawan" aria-label="Pilih karyawan" className={kendali}
              value={pilih} onChange={(e) => setPilih(e.target.value)}
            >
              {karyawan.map((k) => <option key={k.id} value={k.id}>{k.nama}</option>)}
            </select>
            <label className="text-xs text-[#6F6354]" htmlFor="pilih-periode">Periode</label>
            <input
              id="pilih-periode" type="month" aria-label="Pilih periode" className={kendali}
              value={periode} onChange={(e) => setPeriode(e.target.value)}
            />
            <button type="button" className={`${tombol} bg-[#eee9df] text-[#382E25]`} onClick={ambil}>
              Muat ulang
            </button>
          </div>
          {baris.some((b) => b.jamLembur > 0 && !b.lemburDisetujui) && (
            <p className="mt-2 text-xs text-[#A85716]">
              Ada lembur yang belum disetujui. Jam lembur dihitung otomatis dari jam pulang,
              jadi pulang telat karena mengobrol juga tercatat di sini — yang dibayar hanya
              yang kamu setujui.
            </p>
          )}
          {kosongTerjadwal > 0 && (
            <p className="mt-2 text-xs text-[#9A3B28]">
              {kosongTerjadwal} hari terjadwal belum punya catatan absensi sama sekali.
              Payroll membaca hari seperti itu sebagai <b>Alpha</b> — upahnya dipotong dan
              bonus disiplinnya hangus.
            </p>
          )}
        </div>

        {pesan && (
          <div
            className={`rounded-2xl p-4 text-sm ${
              pesan.tipe === 'ok'
                ? 'bg-[#e6f0e6] text-[#2f5d3a] border border-[#c8ddc9]'
                : 'bg-[#f7e2dd] text-[#9A3B28] border border-[#eccabf]'
            }`}
          >
            {pesan.teks}
          </div>
        )}

        {muat && <div className={`${kartu} text-sm text-[#6F6354]`}>Memuat…</div>}

        {!muat && (
          <div className={kartu}>
            <ul className="divide-y divide-gray-100">
              {baris.filter((b) => b.kode !== 'OFF').map((b) => (
                <li key={b.tanggal} className="py-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="w-24 text-sm font-bold text-[#173F32]">{b.tanggal.slice(8)} {b.kode}</span>
                    <span
                      className={`rounded-lg px-2 py-0.5 text-[11px] font-bold ${
                        b.status ? WARNA[b.status] : 'bg-[#f7e2dd] text-[#9A3B28]'
                      }`}
                    >
                      {b.status || 'kosong → Alpha'}
                    </span>
                    {b.status && b.dibayar === false && (
                      <span className="text-[11px] text-[#9A3B28]">tidak dibayar</span>
                    )}
                    {b.jamIn && <span className="text-xs text-[#6F6354]">masuk {b.jamIn}</span>}
                    {b.menitTelat > 0 && (
                      <span className="text-xs text-[#A85716]">telat {b.menitTelat} mnt</span>
                    )}
                    {b.jamLembur > 0 && (
                      <span className={`rounded-lg px-2 py-0.5 text-[11px] font-bold ${
                        b.lemburDisetujui
                          ? 'bg-[#e6f0e6] text-[#2f5d3a]'
                          : 'bg-[#fdeede] text-[#A85716]'
                      }`}>
                        lembur {b.jamLembur} jam
                        {b.lemburDisetujui ? ' · dibayar' : ' · belum disetujui'}
                      </span>
                    )}
                    {b.jamLembur > 0 && (
                      <button
                        type="button"
                        disabled={sibuk}
                        className={`${tombol} ${
                          b.lemburDisetujui
                            ? 'bg-[#f7e2dd] text-[#9A3B28]'
                            : 'bg-[#173F32] text-white'
                        }`}
                        onClick={() => putuskanLembur(b, !b.lemburDisetujui)}
                      >
                        {b.lemburDisetujui ? 'Cabut lembur' : 'Setujui lembur'}
                      </button>
                    )}
                    {b.sumber && <span className="text-[11px] text-gray-400">({b.sumber})</span>}
                    <span className="grow" />
                    <button
                      type="button"
                      className={`${tombol} bg-[#eee9df] text-[#382E25]`}
                      onClick={() => (edit === b.tanggal ? setEdit(null) : mulaiEdit(b))}
                    >
                      {edit === b.tanggal ? 'Batal' : 'Koreksi'}
                    </button>
                  </div>
                  {b.catatan && <p className="text-xs text-[#6F6354]">{b.catatan}</p>}

                  {edit === b.tanggal && (
                    <div className="mt-2 rounded-xl bg-[#faf7f0] p-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          aria-label={`Status baru untuk ${b.tanggal}`}
                          className={kendali}
                          value={form.status}
                          onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as StatusAbsen }))}
                        >
                          {STATUS.map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                        {form.status === 'Sakit' && (
                          <label className="flex items-center gap-1.5 text-xs text-[#382E25]">
                            <input
                              type="checkbox"
                              checked={form.dibayar}
                              onChange={(e) => setForm((f) => ({ ...f, dibayar: e.target.checked }))}
                            />
                            ada surat dokter (dibayar)
                          </label>
                        )}
                      </div>
                      <input
                        className={`${kendali} mt-2 w-full`}
                        placeholder="Alasan koreksi — wajib"
                        aria-label={`Alasan koreksi ${b.tanggal}`}
                        value={form.catatan}
                        onChange={(e) => setForm((f) => ({ ...f, catatan: e.target.value }))}
                      />
                      <button
                        type="button"
                        className={`${tombol} mt-2 bg-[#173F32] text-white`}
                        disabled={sibuk}
                        onClick={() => simpan(b.tanggal)}
                      >
                        {sibuk ? 'Menyimpan…' : 'Simpan koreksi'}
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
