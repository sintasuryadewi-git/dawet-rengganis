'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import type { JenisIzin, Pengajuan, SisaCuti } from '@/lib/izin';

const kartu = 'bg-[#fffbf3] border border-[#e6d6ba] rounded-2xl p-5';
const kendali = 'w-full rounded-xl border border-[#e6d6ba] bg-white px-3 py-2 text-sm text-[#243528]';
const label = 'block text-xs font-bold text-[#6F6354] mb-1';

const PENJELASAN: Record<JenisIzin, string> = {
  Cuti: 'Dibayar penuh. Maksimal 2 hari berturut-turut sekali ambil, 2 kali sebulan, 12 hari kerja setahun.',
  Sakit: 'Dibayar penuh HANYA kalau surat dokter dilampirkan. Tanpa surat, hari itu tidak dibayar dan bonus disiplin bulan ini hangus.',
  Izin: 'Tidak dibayar, dan bonus disiplin bulan ini hangus. Kalau ini sebenarnya cuti, pilih Cuti.',
};

const WARNA_STATUS: Record<string, string> = {
  menunggu: 'bg-[#fdeede] text-[#A85716]',
  disetujui: 'bg-[#e6f0e6] text-[#2f5d3a]',
  ditolak: 'bg-[#f7e2dd] text-[#9A3B28]',
  dibatalkan: 'bg-[#eee9df] text-[#6F6354]',
};

export default function IzinKaryawanClient() {
  const [jenis, setJenis] = useState<JenisIzin>('Cuti');
  const [mulai, setMulai] = useState('');
  const [selesai, setSelesai] = useState('');
  const [alasan, setAlasan] = useState('');
  const [surat, setSurat] = useState<File | null>(null);
  const [hariKerja, setHariKerja] = useState<number | null>(null);
  const [daftar, setDaftar] = useState<Pengajuan[]>([]);
  const [kuota, setKuota] = useState<SisaCuti | null>(null);
  const [kirim, setKirim] = useState(false);
  const [pesan, setPesan] = useState<{ tipe: 'ok' | 'err'; teks: string } | null>(null);

  const ambil = useCallback(async () => {
    try {
      const res = await fetch('/api/hr/izin');
      const json = await res.json();
      if (json.success) {
        setDaftar(json.daftar as Pengajuan[]);
        setKuota(json.kuota as SisaCuti);
      }
    } catch { /* diam — daftar riwayat bukan bagian kritis */ }
  }, []);

  useEffect(() => { ambil(); }, [ambil]);

  // Berapa hari kerja yang benar-benar terkena, dihitung dari jadwalnya
  // sendiri: cuti yang jatuh di hari libur tidak memakan jatah.
  useEffect(() => {
    if (!mulai) { setHariKerja(null); return; }
    let batal = false;
    (async () => {
      try {
        const res = await fetch('/api/hr/izin', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ tglMulai: mulai, tglSelesai: selesai || mulai }),
        });
        const json = await res.json();
        if (!batal && json.success) setHariKerja(json.hariKerja as number);
      } catch { /* abaikan */ }
    })();
    return () => { batal = true; };
  }, [mulai, selesai]);

  async function ajukan(e: React.FormEvent) {
    e.preventDefault();
    setKirim(true);
    setPesan(null);
    try {
      let suratPath: string | undefined;
      if (surat) {
        const fd = new FormData();
        fd.append('surat', surat);
        const up = await fetch('/api/hr/izin/berkas', { method: 'POST', body: fd });
        const upJson = await up.json();
        if (!upJson.success) {
          setPesan({ tipe: 'err', teks: upJson.error || 'Gagal mengunggah surat.' });
          return;
        }
        suratPath = upJson.path as string;
      }

      const res = await fetch('/api/hr/izin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jenis, tglMulai: mulai, tglSelesai: selesai || mulai, alasan, suratPath,
        }),
      });
      const json = await res.json();
      if (!json.success) {
        setPesan({ tipe: 'err', teks: json.error || 'Gagal mengajukan.' });
        return;
      }
      setPesan({
        tipe: 'ok',
        teks: `Pengajuan terkirim — ${json.hariKerja} hari kerja. Menunggu keputusan owner.`,
      });
      setMulai(''); setSelesai(''); setAlasan(''); setSurat(null);
      await ambil();
    } catch {
      setPesan({ tipe: 'err', teks: 'Gagal menghubungi server.' });
    } finally {
      setKirim(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#efe2cc] p-5">
      <div className="mx-auto max-w-lg space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-[#173F32]">Ajukan Izin / Cuti / Sakit</h1>
          <Link href="/portal" className="text-xs font-bold text-[#A85716]">← Portal</Link>
        </div>

        {kuota && (
          <div className={kartu}>
            <p className="text-xs font-bold text-[#6F6354]">Sisa cuti tahun ini</p>
            <p className="text-2xl font-bold text-[#173F32]">
              {kuota.sisa} <span className="text-sm font-normal text-[#6F6354]">dari {kuota.jatahTahun} hari kerja</span>
            </p>
            <p className="mt-1 text-xs text-[#6F6354]">
              Bulan ini sudah {kuota.ambilBulanIni} kali ambil, sisa {kuota.sisaAmbilBulan} kali
              (maksimal {kuota.maksPerBulan} kali sebulan).
            </p>
          </div>
        )}

        <form className={kartu} onSubmit={ajukan}>
          <label className={label} htmlFor="jenis">Jenis</label>
          <select
            id="jenis"
            className={kendali}
            value={jenis}
            onChange={(e) => setJenis(e.target.value as JenisIzin)}
          >
            <option value="Cuti">Cuti</option>
            <option value="Sakit">Sakit</option>
            <option value="Izin">Izin</option>
          </select>
          <p className="mt-1.5 text-xs text-[#6F6354]">{PENJELASAN[jenis]}</p>

          <div className="mt-3 grid grid-cols-2 gap-3">
            <div>
              <label className={label} htmlFor="mulai">Tanggal mulai</label>
              <input
                id="mulai" type="date" required className={kendali}
                value={mulai} onChange={(e) => setMulai(e.target.value)}
              />
            </div>
            <div>
              <label className={label} htmlFor="selesai">Tanggal selesai</label>
              <input
                id="selesai" type="date" className={kendali}
                value={selesai} onChange={(e) => setSelesai(e.target.value)}
                min={mulai || undefined}
              />
            </div>
          </div>
          {hariKerja !== null && (
            <p className="mt-1.5 text-xs text-[#6F6354]">
              {hariKerja === 0
                ? 'Tidak ada hari kerja terjadwal di tanggal itu — tidak memakan jatah, dan tidak mengubah gaji.'
                : `${hariKerja} hari kerja terjadwal di rentang ini.`}
            </p>
          )}

          <div className="mt-3">
            <label className={label} htmlFor="alasan">Alasan</label>
            <textarea
              id="alasan" rows={2} className={kendali}
              value={alasan} onChange={(e) => setAlasan(e.target.value)}
              placeholder="Singkat saja"
            />
          </div>

          {jenis === 'Sakit' && (
            <div className="mt-3">
              <label className={label} htmlFor="surat">Surat dokter</label>
              <input
                id="surat" type="file" className={kendali}
                accept="image/*,application/pdf"
                onChange={(e) => setSurat(e.target.files?.[0] || null)}
              />
              <p className="mt-1 text-xs text-[#A85716]">
                {surat
                  ? `Terlampir: ${surat.name}`
                  : 'Tanpa surat dokter, hari sakit tidak dibayar dan bonus disiplin bulan ini hangus.'}
              </p>
            </div>
          )}

          {pesan && (
            <div
              className={`mt-3 rounded-xl p-3 text-sm ${
                pesan.tipe === 'ok'
                  ? 'bg-[#e6f0e6] text-[#2f5d3a]'
                  : 'bg-[#f7e2dd] text-[#9A3B28]'
              }`}
            >
              {pesan.teks}
            </div>
          )}

          <button
            type="submit"
            disabled={kirim || !mulai}
            className="mt-4 w-full rounded-xl bg-[#173F32] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50"
          >
            {kirim ? 'Mengirim…' : 'Kirim pengajuan'}
          </button>
        </form>

        <div className={kartu}>
          <h2 className="text-sm font-bold text-[#173F32] mb-2">Pengajuanku</h2>
          {daftar.length === 0 && <p className="text-sm text-[#6F6354]">Belum ada pengajuan.</p>}
          <ul className="space-y-2">
            {daftar.map((p) => (
              <li key={p.id} className="border-t border-[#efe2cc] pt-2 first:border-0 first:pt-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-[#243528]">{p.jenis}</span>
                  <span className={`rounded-lg px-2 py-0.5 text-[11px] font-bold ${WARNA_STATUS[p.status]}`}>
                    {p.status}
                  </span>
                  {p.status === 'disetujui' && (
                    <span className="text-[11px] text-[#6F6354]">
                      {p.dibayar ? 'dibayar' : 'tidak dibayar'}
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#6F6354]">
                  {p.tglMulai}{p.tglSelesai !== p.tglMulai && ` s/d ${p.tglSelesai}`}
                  {p.hariKerja !== null && ` · ${p.hariKerja} hari kerja`}
                </p>
                {p.catatanOwner && (
                  <p className="text-xs text-[#A85716]">Catatan owner: {p.catatanOwner}</p>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </main>
  );
}
