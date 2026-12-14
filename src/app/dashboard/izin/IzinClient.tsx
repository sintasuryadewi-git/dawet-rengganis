'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminLayout } from '@/components/AdminLayout';
import type { Pengajuan, StatusIzin } from '@/lib/izin';

const kartu = 'rounded-2xl bg-white border border-gray-200 p-4';
const tombol = 'rounded-xl px-3.5 py-2 text-xs font-bold transition-colors disabled:opacity-50';
const kendali = 'rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm';

const WARNA_JENIS: Record<string, string> = {
  Cuti: 'bg-[#e6f0e6] text-[#2f5d3a]',
  Sakit: 'bg-[#fdeede] text-[#A85716]',
  Izin: 'bg-[#eee9df] text-[#6F6354]',
};

const WARNA_STATUS: Record<string, string> = {
  menunggu: 'bg-[#fdeede] text-[#A85716]',
  disetujui: 'bg-[#e6f0e6] text-[#2f5d3a]',
  ditolak: 'bg-[#f7e2dd] text-[#9A3B28]',
  dibatalkan: 'bg-gray-100 text-gray-500',
};

function tanggalRingkas(a: string, b: string): string {
  const f = (t: string) => {
    const [, m, d] = t.split('-');
    return `${Number(d)}/${Number(m)}`;
  };
  return a === b ? f(a) : `${f(a)} – ${f(b)}`;
}

export default function IzinClient({ peran }: { peran: string }) {
  const owner = peran === 'owner';
  const [daftar, setDaftar] = useState<Pengajuan[]>([]);
  const [saring, setSaring] = useState<StatusIzin | 'semua'>('menunggu');
  const [muat, setMuat] = useState(true);
  const [sibuk, setSibuk] = useState<string | null>(null);
  const [pesan, setPesan] = useState<{ tipe: 'ok' | 'err'; teks: string } | null>(null);
  const [catatan, setCatatan] = useState<Record<string, string>>({});

  const ambil = useCallback(async () => {
    setMuat(true);
    try {
      const res = await fetch('/api/hr/izin');
      const json = await res.json();
      if (!json.success) setPesan({ tipe: 'err', teks: json.error || 'Gagal memuat.' });
      else setDaftar(json.daftar as Pengajuan[]);
    } catch {
      setPesan({ tipe: 'err', teks: 'Gagal menghubungi server.' });
    } finally {
      setMuat(false);
    }
  }, []);

  useEffect(() => { ambil(); }, [ambil]);

  const tampil = useMemo(
    () => (saring === 'semua' ? daftar : daftar.filter((p) => p.status === saring)),
    [daftar, saring]
  );
  const menunggu = useMemo(() => daftar.filter((p) => p.status === 'menunggu').length, [daftar]);

  async function lihatSurat(p: Pengajuan) {
    setSibuk(p.id);
    try {
      const res = await fetch(`/api/hr/izin/berkas?id=${encodeURIComponent(p.id)}`);
      const json = await res.json();
      if (!json.success) setPesan({ tipe: 'err', teks: json.error || 'Gagal membuka surat.' });
      else window.open(json.url, '_blank', 'noopener');
    } finally {
      setSibuk(null);
    }
  }

  async function putuskan(p: Pengajuan, setuju: boolean) {
    if (!owner) return;
    if (!setuju && !(catatan[p.id] || '').trim()) {
      setPesan({ tipe: 'err', teks: 'Tulis alasan penolakan supaya karyawan tahu sebabnya.' });
      return;
    }
    setSibuk(p.id);
    setPesan(null);
    try {
      const res = await fetch('/api/hr/izin/keputusan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: p.id, setuju, catatan: catatan[p.id] || '' }),
      });
      const json = await res.json();
      if (!json.success) {
        setPesan({ tipe: 'err', teks: json.error || 'Gagal memutus.' });
      } else {
        setPesan({
          tipe: 'ok',
          teks: setuju
            ? `${p.jenis} ${p.nama} disetujui — ${json.hari_kerja ?? json.hariKerja ?? 0} hari kerja, ` +
              `${json.dibayar ? 'DIBAYAR' : 'tidak dibayar'}.`
            : `Pengajuan ${p.nama} ditolak.`,
        });
        await ambil();
      }
    } catch {
      setPesan({ tipe: 'err', teks: 'Gagal menghubungi server.' });
    } finally {
      setSibuk(null);
    }
  }

  return (
    <AdminLayout title="Pengajuan Izin & Cuti">
      <div className="space-y-4">
        {!owner && (
          <div className="rounded-2xl bg-[#fdeede] border border-[#f0d9bd] p-4 text-sm text-[#A85716]">
            Kamu bisa melihat antreannya, tapi yang memutus hanya owner — izin
            memotong upah harian dan menghanguskan bonus disiplin.
          </div>
        )}

        <div className={kartu}>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold text-[#173F32]">
              {menunggu > 0 ? `${menunggu} pengajuan menunggu keputusanmu` : 'Tidak ada yang menunggu'}
            </span>
            <span className="grow" />
            <label className="text-xs text-[#6F6354]" htmlFor="saring-status">Tampilkan</label>
            <select
              id="saring-status"
              aria-label="Saring menurut status"
              className={kendali}
              value={saring}
              onChange={(e) => setSaring(e.target.value as StatusIzin | 'semua')}
            >
              <option value="menunggu">Menunggu</option>
              <option value="disetujui">Disetujui</option>
              <option value="ditolak">Ditolak</option>
              <option value="semua">Semua</option>
            </select>
            <button type="button" className={`${tombol} bg-[#eee9df] text-[#382E25]`} onClick={ambil}>
              Muat ulang
            </button>
          </div>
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

        {!muat && tampil.length === 0 && (
          <div className={`${kartu} text-sm text-[#6F6354]`}>
            Belum ada pengajuan di saringan ini.
          </div>
        )}

        {tampil.map((p) => (
          <div key={p.id} className={kartu}>
            <div className="flex flex-wrap items-start gap-2">
              <div className="min-w-0 grow">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-[#173F32]">{p.nama}</span>
                  <span className={`rounded-lg px-2 py-0.5 text-[11px] font-bold ${WARNA_JENIS[p.jenis]}`}>
                    {p.jenis}
                  </span>
                  <span className={`rounded-lg px-2 py-0.5 text-[11px] font-bold ${WARNA_STATUS[p.status]}`}>
                    {p.status}
                  </span>
                  {p.jenis === 'Sakit' && (
                    <span
                      className={`rounded-lg px-2 py-0.5 text-[11px] font-bold ${
                        p.adaSurat ? 'bg-[#e6f0e6] text-[#2f5d3a]' : 'bg-[#f7e2dd] text-[#9A3B28]'
                      }`}
                    >
                      {p.adaSurat ? 'ada surat dokter' : 'TANPA surat dokter'}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm text-[#382E25]">
                  {tanggalRingkas(p.tglMulai, p.tglSelesai)}
                  {p.hariKerja !== null && ` · ${p.hariKerja} hari kerja`}
                  {p.status === 'disetujui' && (
                    <span className={p.dibayar ? 'text-[#2f5d3a]' : 'text-[#9A3B28]'}>
                      {p.dibayar ? ' · dibayar' : ' · tidak dibayar'}
                    </span>
                  )}
                </p>
                {p.alasan && <p className="mt-1 text-sm text-[#6F6354]">“{p.alasan}”</p>}
                {p.catatanOwner && (
                  <p className="mt-1 text-xs text-[#6F6354]">Catatanmu: {p.catatanOwner}</p>
                )}
              </div>

              {p.adaSurat && (
                <button
                  type="button"
                  className={`${tombol} bg-[#eee9df] text-[#382E25]`}
                  disabled={sibuk === p.id}
                  onClick={() => lihatSurat(p)}
                >
                  Lihat surat
                </button>
              )}
            </div>

            {owner && p.status === 'menunggu' && (
              <div className="mt-3 border-t border-gray-100 pt-3">
                {p.jenis === 'Sakit' && !p.adaSurat && (
                  <p className="mb-2 text-xs text-[#A85716]">
                    Tidak ada surat dokter, jadi kalau disetujui hari ini <b>tidak dibayar</b> dan
                    bonus disiplin bulan ini hangus.
                  </p>
                )}
                <input
                  className={`${kendali} w-full`}
                  placeholder="Catatan (wajib kalau menolak)"
                  aria-label={`Catatan keputusan untuk ${p.nama}`}
                  value={catatan[p.id] || ''}
                  onChange={(e) => setCatatan((c) => ({ ...c, [p.id]: e.target.value }))}
                />
                <div className="mt-2 flex gap-2">
                  <button
                    type="button"
                    className={`${tombol} bg-[#173F32] text-white`}
                    disabled={sibuk === p.id}
                    onClick={() => putuskan(p, true)}
                  >
                    {sibuk === p.id ? 'Memproses…' : 'Setujui'}
                  </button>
                  <button
                    type="button"
                    className={`${tombol} bg-[#f7e2dd] text-[#9A3B28]`}
                    disabled={sibuk === p.id}
                    onClick={() => putuskan(p, false)}
                  >
                    Tolak
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </AdminLayout>
  );
}
