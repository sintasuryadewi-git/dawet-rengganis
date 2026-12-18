'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { generatePayslipPDF } from '@/lib/generatePayslipPDF';
import type { StatusPeriode } from '@/lib/payroll-kunci';
import type { BarisHari, BarisMinggu, BarisPilar, PayrollResult } from '@/lib/payroll';

const rp = (n: number) => 'Rp' + Math.round(n || 0).toLocaleString('id-ID');

const WARNA_HARI: Record<string, string> = {
  Hadir: 'text-[#2f5d3a]', Telat: 'text-[#A85716]', Cuti: 'text-[#2f5d3a]',
  Sakit: 'text-[#A85716]', Izin: 'text-[#6F6354]', Alpha: 'text-[#9A3B28]',
  Libur: 'text-[#8a8068]',
};

/**
 * Rincian per hari.
 *
 * Tanpa ini, pertanyaan "kenapa gaji saya segini" hanya bisa dijawab oleh
 * orang yang bisa membuka database. Dengan ini, jawabannya ada di layar.
 */
function RincianHari({ rincian, nama, bonusRincian, bonusPilar, bonusMaks }: {
  rincian: BarisHari[]; nama: string;
  bonusRincian?: BarisMinggu[]; bonusPilar?: BarisPilar[]; bonusMaks?: number;
}) {
  if (!rincian || rincian.length === 0) {
    return (
      <p className="text-xs text-[#8a8068]">
        Rincian per hari belum tersimpan untuk slip ini — potretnya dibuat sebelum
        fitur rincian ada. Kunci ulang periodenya untuk mendapatkannya.
      </p>
    );
  }
  return (
    <div>
      <p className="mb-2 text-xs font-bold text-[#0b5b3b]">Rincian harian — {nama}</p>
      <div className="overflow-x-auto">
        <table className="w-full text-[11px]">
          <thead className="text-left text-[#8a8068]">
            <tr>
              <th className="p-1.5">Tanggal</th>
              <th className="p-1.5">Shift</th>
              <th className="p-1.5">Status</th>
              <th className="p-1.5 text-right">Telat dihitung</th>
              <th className="p-1.5 text-right">SOP terlewat</th>
              <th className="p-1.5 text-right">Lembur dibayar</th>
              <th className="p-1.5">Tertib</th>
              <th className="p-1.5">Catatan</th>
            </tr>
          </thead>
          <tbody>
            {rincian.map((h) => (
              <tr key={h.tanggal} className="border-t border-[#f0e7d6]">
                <td className="p-1.5 tabular-nums">{h.tanggal.slice(8) || '—'}</td>
                <td className="p-1.5">{h.kode}</td>
                <td className={`p-1.5 font-semibold ${WARNA_HARI[h.status] || ''}`}>{h.status}</td>
                <td className="p-1.5 text-right tabular-nums">
                  {h.menitTelatDihitung > 0 ? `${h.menitTelatDihitung} mnt` : '—'}
                </td>
                <td className="p-1.5 text-right tabular-nums">{h.sopMiss > 0 ? h.sopMiss : '—'}</td>
                <td className="p-1.5 text-right tabular-nums">
                  {h.jamLembur > 0 ? `${h.jamLembur} jam` : '—'}
                </td>
                <td className="p-1.5">
                  {h.tidakTertib
                    ? <span className="text-[#a85716]" title={h.sebabTidakTertib.join(', ')}>
                        ✗ {h.sebabTidakTertib.join(', ')}
                      </span>
                    : <span className="text-[#4a7329]">✓</span>}
                </td>
                <td className="p-1.5 text-[#8a8068]">{h.catatan}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {bonusPilar && bonusPilar.length > 0 && (
        <div className="mt-3 rounded-xl bg-[#faf7f0] p-3">
          <p className="mb-2 text-xs font-bold text-[#0b5b3b]">
            Bonus disiplin per pilar{bonusMaks ? ` — dari ${rp(bonusMaks)}` : ''}
          </p>
          <table className="w-full text-[11px]">
            <thead className="text-left text-[#8a8068]">
              <tr>
                <th className="p-1.5">Pilar</th>
                <th className="p-1.5 text-right">Jatah</th>
                <th className="p-1.5 text-right">Cair</th>
                <th className="p-1.5">Catatan</th>
              </tr>
            </thead>
            <tbody>
              {bonusPilar.map((x) => (
                <tr key={x.nama} className="border-t border-[#f0e7d6]">
                  <td className="p-1.5 font-semibold">
                    <span className={x.aman ? 'text-[#4a7329]' : 'text-[#a85716]'}>
                      {x.aman ? '✓' : '✗'}
                    </span>{' '}{x.nama}
                  </td>
                  <td className="p-1.5 text-right tabular-nums">{rp(x.jatah)}</td>
                  <td className="p-1.5 text-right tabular-nums font-semibold">{rp(x.bonus)}</td>
                  <td className="p-1.5 text-[#8a8068]">{x.aman ? '—' : x.sebab.join('; ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {bonusRincian && bonusRincian.length > 0 && (
        <div className="mt-3 rounded-xl bg-[#faf7f0] p-3">
          <p className="mb-2 text-xs font-bold text-[#0b5b3b]">
            Bonus disiplin per minggu{bonusMaks ? ` — dari ${rp(bonusMaks)}` : ''}
          </p>
          <table className="w-full text-[11px]">
            <thead className="text-left text-[#8a8068]">
              <tr>
                <th className="p-1.5">Minggu mulai</th>
                <th className="p-1.5 text-right">Hari dinilai</th>
                <th className="p-1.5 text-right">Tidak tertib</th>
                <th className="p-1.5 text-right">Persen</th>
                <th className="p-1.5 text-right">Bonus</th>
              </tr>
            </thead>
            <tbody>
              {bonusRincian.map((w) => (
                <tr key={w.mulai} className="border-t border-[#f0e7d6]">
                  <td className="p-1.5 tabular-nums">{w.mulai}</td>
                  <td className="p-1.5 text-right tabular-nums">{w.hariKerja}</td>
                  <td className={`p-1.5 text-right tabular-nums ${w.hariTidakTertib > 0 ? 'text-[#a85716]' : ''}`}>
                    {w.hariTidakTertib || '—'}
                  </td>
                  <td className="p-1.5 text-right tabular-nums">{w.persen}%</td>
                  <td className="p-1.5 text-right tabular-nums font-semibold">{rp(w.bonus)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function PayrollClient({
  rows,
  period,
  error,
  status,
  bolehKunci,
}: {
  rows: PayrollResult[];
  period: string;
  error: string | null;
  status: StatusPeriode | null;
  bolehKunci: boolean;
}) {
  const router = useRouter();
  const [sibuk, setSibuk] = useState(false);
  const [pesan, setPesan] = useState<string | null>(null);
  const [buka, setBuka] = useState(false);
  const [alasan, setAlasan] = useState('');
  const [rinci, setRinci] = useState<string | null>(null);

  const terkunci = status?.status === 'terkunci';

  async function kirim(aksi: 'kunci' | 'buka') {
    setSibuk(true);
    setPesan(null);
    try {
      const res = await fetch('/api/hr/payroll-kunci', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ periode: period, aksi, alasan }),
      });
      const json = await res.json();
      if (!json.success) setPesan(json.error || 'Gagal memproses.');
      else { setBuka(false); setAlasan(''); router.refresh(); }
    } catch {
      setPesan('Gagal menghubungi server.');
    } finally {
      setSibuk(false);
    }
  }

  const total = (sel: (p: PayrollResult) => number) => rows.reduce((s, p) => s + sel(p), 0);

  return (
    <main className="min-h-screen bg-[#efe2cc] p-5">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between flex-wrap gap-3 mb-5">
          <div>
            <h1 className="text-2xl font-bold text-[#0b5b3b]">Payroll</h1>
            <p className="text-sm text-[#8a8068]">Periode {period} &middot; upah dasar dilindungi, telat &amp; SOP hanya mengurangi tunjangan kinerja</p>
          </div>
          <input
            type="month"
            defaultValue={period}
            onChange={(e) => router.push(`/dashboard/payroll?period=${e.target.value}`)}
            className="rounded-lg border border-[#e6d6ba] bg-[#fffbf3] px-3 py-2 text-sm"
          />
        </div>

        {error && (
          <div className="rounded-xl bg-[rgba(231,90,60,0.1)] border border-[rgba(231,90,60,0.35)] text-[#d1431f] text-sm p-3 mb-4">
            {error.includes('belum dikonfigurasi')
              ? 'Server belum dikonfigurasi: set SUPABASE_SERVICE_ROLE_KEY di Vercel, dan jalankan supabase/hr_schema.sql.'
              : error}
          </div>
        )}

        {/* ===================== STATUS PERIODE ===================== */}
        <div className={`mb-4 rounded-2xl border p-4 ${
          terkunci
            ? 'bg-[#e6f0e6] border-[#c8ddc9]'
            : 'bg-[#fffbf3] border-[#e6d6ba]'
        }`}>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold text-[#0b5b3b]">
              {terkunci ? 'Periode terkunci' : 'Periode masih terbuka'}
            </span>
            <span className="text-xs text-[#8a8068]">
              {terkunci
                ? `Dikunci ${status?.dikunciAt?.slice(0, 10) || ''} oleh ${status?.dikunciOleh || '—'} · ${status?.jumlahKaryawan ?? 0} slip`
                : 'Angka di bawah dihitung ulang tiap halaman dibuka — belum tetap.'}
            </span>
            <span className="grow" />
            {bolehKunci && !terkunci && rows.length > 0 && (
              <button
                onClick={() => kirim('kunci')}
                disabled={sibuk}
                className="rounded-xl bg-[#0b5b3b] px-3.5 py-2 text-xs font-bold text-[#f7ecdc] disabled:opacity-50"
              >
                {sibuk ? 'Mengunci…' : 'Kunci periode ini'}
              </button>
            )}
            {bolehKunci && terkunci && (
              <button
                onClick={() => setBuka((b) => !b)}
                className="rounded-xl bg-[#f7ecdc] border border-[#e6d6ba] px-3.5 py-2 text-xs font-bold text-[#243528]"
              >
                {buka ? 'Batal' : 'Buka kembali'}
              </button>
            )}
          </div>

          {!terkunci && (
            <p className="mt-1.5 text-xs text-[#8a8068]">
              Selama belum dikunci, SOP yang divalidasi terlambat atau absensi yang dikoreksi
              masih mengubah angka di bawah — termasuk untuk bulan yang sudah lewat.
            </p>
          )}
          {terkunci && (
            <p className="mt-1.5 text-xs text-[#8a8068]">
              Angka di bawah dibaca dari potret, bukan dihitung ulang. Perubahan data
              sesudah penguncian tidak mengubah apa yang sudah dibayar.
            </p>
          )}
          {status?.alasanBuka && (
            <p className="mt-1.5 text-xs text-[#A85716]">
              Pernah dibuka kembali oleh {status.dibukaOleh} — {status.alasanBuka}
            </p>
          )}

          {buka && (
            <div className="mt-2 flex flex-wrap gap-2">
              <input
                aria-label="Alasan membuka periode"
                className="min-w-0 grow rounded-xl border border-[#e6d6ba] bg-white px-3 py-2 text-sm"
                placeholder="Alasan membuka kembali — wajib, dan tercatat"
                value={alasan}
                onChange={(e) => setAlasan(e.target.value)}
              />
              <button
                onClick={() => kirim('buka')}
                disabled={sibuk || alasan.trim().length < 3}
                className="rounded-xl bg-[#9A3B28] px-3.5 py-2 text-xs font-bold text-white disabled:opacity-50"
              >
                Buka periode
              </button>
            </div>
          )}

          {pesan && <p className="mt-2 text-xs font-bold text-[#9A3B28]">{pesan}</p>}
        </div>

        {!error && rows.length === 0 && (
          <div className="rounded-xl bg-[#fffbf3] border border-[#e6d6ba] text-sm text-[#8a8068] p-6 text-center">
            Belum ada data karyawan/absensi untuk periode ini.
          </div>
        )}

        {rows.length > 0 && (
          <div className="overflow-auto rounded-2xl border border-[#e6d6ba] bg-[#fffbf3]">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-[11px] uppercase tracking-wide text-[#8a8068]">
                  <th className="text-left p-3">Karyawan</th>
                  <th className="text-left p-3">Basis</th>
                  <th className="text-right p-3">Upah Dasar</th>
                  <th className="text-right p-3">Tunj. Kinerja</th>
                  <th className="text-right p-3">Bonus</th>
                  <th className="text-right p-3">BPJS</th>
                  <th className="text-right p-3">Gaji Bersih</th>
                  <th className="p-3"></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => (
                  <tr key={p.employeeId} className="border-t border-[#e6d6ba]">
                    <td className="p-3 font-semibold text-[#243528]">{p.nama}</td>
                    <td className="p-3">{p.basis}</td>
                    <td className="p-3 text-right tabular-nums">{rp(p.upahDasar)}</td>
                    <td className="p-3 text-right tabular-nums">{rp(p.tunjKinerja)}</td>
                    <td className="p-3 text-right tabular-nums" style={{ color: p.bonusDisiplin ? '#4a7329' : undefined }}>
                      {p.bonusDisiplin ? '+' + rp(p.bonusDisiplin) : '—'}
                    </td>
                    <td className="p-3 text-right tabular-nums text-[#d1431f]">{p.bpjs ? rp(p.bpjs) : '—'}</td>
                    <td className="p-3 text-right tabular-nums font-bold">{rp(p.netto)}</td>
                    <td className="p-3 text-right">
                      <div className="flex justify-end gap-1.5">
                        <button
                          onClick={() => setRinci(rinci === p.employeeId ? null : p.employeeId)}
                          className="rounded-lg bg-[#f7ecdc] border border-[#e6d6ba] text-[#243528] px-3 py-1.5 text-xs font-semibold"
                        >
                          {rinci === p.employeeId ? 'Tutup' : 'Rincian'}
                        </button>
                        <button
                          onClick={() => generatePayslipPDF(p, period)}
                          className="rounded-lg bg-[#0b5b3b] text-[#f7ecdc] px-3 py-1.5 text-xs font-semibold"
                        >
                          Slip PDF
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {rows.map((p) => (
                  rinci === p.employeeId ? (
                    <tr key={`${p.employeeId}-rinci`}>
                      <td colSpan={12} className="bg-[#fffdf8] p-3">
                        <RincianHari
                          rincian={p.rincian} nama={p.nama}
                          bonusRincian={p.bonusRincian} bonusPilar={p.bonusPilar}
                          bonusMaks={p.bonusMaks}
                        />
                      </td>
                    </tr>
                  ) : null
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-[#e6d6ba] font-bold bg-[#f7ecdc]">
                  <td className="p-3" colSpan={2}>TOTAL ({rows.length})</td>
                  <td className="p-3 text-right tabular-nums">{rp(total((p) => p.upahDasar))}</td>
                  <td className="p-3 text-right tabular-nums">{rp(total((p) => p.tunjKinerja))}</td>
                  <td className="p-3 text-right tabular-nums">{rp(total((p) => p.bonusDisiplin))}</td>
                  <td className="p-3 text-right tabular-nums text-[#d1431f]">{rp(total((p) => p.bpjs))}</td>
                  <td className="p-3 text-right tabular-nums">{rp(total((p) => p.netto))}</td>
                  <td className="p-3"></td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}
