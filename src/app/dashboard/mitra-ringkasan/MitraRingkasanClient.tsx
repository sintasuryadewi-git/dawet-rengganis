'use client';

import { useCallback, useEffect, useState } from 'react';
import { AdminLayout } from '@/components/AdminLayout';
import type { Ringkasan } from '@/lib/mitra-ringkasan';
import { LABEL_PRESET, rentang, type Preset } from '@/lib/periode';
import { BULAN_NONAKTIF, rp, tanggalID } from '@/lib/mitra-bisnis';

const kartu = 'rounded-2xl bg-white border border-gray-200 p-4';
const kendali = 'rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm';
const th = 'text-left text-[11px] font-bold uppercase tracking-wider text-gray-500 px-3 py-2';
const td = 'px-3 py-2.5 text-sm text-gray-700 border-t border-gray-100';

const PRESETS: Preset[] = ['semua', 'bulan-ini', 'bulan-lalu', '30-hari', '90-hari', 'tahun-ini', 'kustom'];

function Angka({ label, nilai, catatan }: { label: string; nilai: string; catatan?: string }) {
  return (
    <div className={kartu}>
      <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500">{label}</p>
      <p className="text-xl font-black text-[#04342C] mt-1 leading-tight">{nilai}</p>
      {catatan && <p className="text-[11px] text-gray-500 mt-1">{catatan}</p>}
    </div>
  );
}

export default function MitraRingkasanClient() {
  const [preset, setPreset] = useState<Preset>('bulan-ini');
  const [dari, setDari] = useState('');
  const [sampai, setSampai] = useState('');
  const [data, setData] = useState<Ringkasan | null>(null);
  const [muat, setMuat] = useState(true);
  const [pesan, setPesan] = useState('');

  const ambil = useCallback(async () => {
    setMuat(true); setPesan('');
    const r = preset === 'kustom' ? { dari: dari || null, sampai: sampai || null } : rentang(preset);
    const q = new URLSearchParams();
    if (r.dari) q.set('dari', r.dari);
    if (r.sampai) q.set('sampai', r.sampai);
    q.set('label', LABEL_PRESET[preset]);
    try {
      const json = await fetch(`/api/mitra/admin/ringkasan?${q.toString()}`).then((x) => x.json());
      if (json.success) setData(json.ringkasan);
      else setPesan(json.error || 'Gagal memuat.');
    } catch {
      setPesan('Gagal menghubungi server.');
    } finally { setMuat(false); }
  }, [preset, dari, sampai]);

  useEffect(() => {
    // Periode kustom menunggu kedua tanggal diisi, supaya tidak memuat
    // ulang di tengah pengetikan tanggal.
    if (preset === 'kustom' && !(dari && sampai)) { setMuat(false); return; }
    ambil();
  }, [ambil, preset, dari, sampai]);

  const p = data;

  return (
    <AdminLayout title="Ringkasan Kemitraan">
      <div className="max-w-5xl">
        <h1 className="text-2xl font-serif font-black text-[#04342C] mb-1">Ringkasan Kemitraan</h1>
        <p className="text-sm text-gray-600 mb-4">
          Semua angka di sini dihitung ulang dari baris aslinya setiap kali halaman dibuka,
          bukan dari total yang disimpan — jadi pembatalan dan ganti rugi selalu ikut terhitung.
        </p>

        <div className="flex flex-wrap gap-2 mb-4">
          <select value={preset} onChange={(e) => setPreset(e.target.value as Preset)}
            aria-label="Pilih periode" className={kendali}>
            {PRESETS.map((x) => <option key={x} value={x}>{LABEL_PRESET[x]}</option>)}
          </select>
          {preset === 'kustom' && (
            <>
              <input type="date" value={dari} onChange={(e) => setDari(e.target.value)}
                aria-label="Tanggal mulai" className={kendali} />
              <input type="date" value={sampai} onChange={(e) => setSampai(e.target.value)}
                aria-label="Tanggal akhir" className={kendali} />
            </>
          )}
          <button onClick={ambil} className="rounded-xl px-4 py-2 text-xs font-bold bg-white border border-gray-200 text-gray-600">
            Muat ulang
          </button>
        </div>

        {pesan && <div className="rounded-xl px-4 py-3 text-sm mb-4 bg-red-50 border border-red-200 text-red-800">{pesan}</div>}
        {muat && <p className="text-sm text-gray-500 py-6">Menghitung…</p>}

        {preset === 'kustom' && !(dari && sampai) && !muat && (
          <p className={`${kartu} p-8 text-center text-sm text-gray-500`}>
            Isi tanggal mulai dan tanggal akhir untuk melihat rekap periode tertentu.
          </p>
        )}

        {!muat && p && (
          <>
            <p className="text-xs text-gray-500 mb-3">
              {p.periode.dari || p.periode.sampai
                ? `${p.periode.label} · ${tanggalID(p.periode.dari)} – ${tanggalID(p.periode.sampai)}`
                : 'Semua periode, sejak kemitraan dimulai'}
            </p>

            {/* ---- PENJUALAN ---- */}
            <h2 className="text-sm font-bold text-[#04342C] mb-2">Penjualan ke mitra</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
              <Angka label="Nilai pesanan" nilai={rp(p.penjualan.nilai)} catatan="di luar yang dibatalkan" />
              <Angka label="Pesanan" nilai={String(p.penjualan.pesanan)}
                catatan={`rata-rata ${rp(p.penjualan.rataPerPesanan)}`} />
              <Angka label="Botol" nilai={p.penjualan.botol.toLocaleString('id-ID')} />
              <Angka label="Mitra bertransaksi" nilai={String(p.penjualan.mitraBertransaksi)}
                catatan={`dari ${p.mitra.total} mitra terdaftar`} />
            </div>

            {/* ---- ALUR PESANAN ---- */}
            <h2 className="text-sm font-bold text-[#04342C] mb-2">Alur pesanan</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-2">
              <Angka label="Dibuat" nilai={String(p.alur.dibuat)} catatan="termasuk yang dibatalkan" />
              <Angka label="Dikirim" nilai={String(p.alur.dikirim)} />
              <Angka label="Diterima" nilai={String(p.alur.diterima)} catatan="dikonfirmasi mitra" />
              <Angka label="Dibatalkan" nilai={String(p.alur.dibatalkan)}
                catatan={p.alur.nilaiDibatalkan ? `${rp(p.alur.nilaiDibatalkan)} dikembalikan` : undefined} />
            </div>
            <p className="text-[11px] text-gray-500 mb-5">
              Dihitung menurut kejadiannya, bukan tanggal pesanannya: pesanan akhir bulan lalu yang
              diterima bulan ini masuk ke penjualan bulan lalu dan penerimaan bulan ini.
            </p>

            {/* ---- KLAIM & SALDO ---- */}
            <h2 className="text-sm font-bold text-[#04342C] mb-2">Klaim rusak &amp; saldo</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
              <Angka label="Klaim masuk" nilai={String(p.klaim.jumlah)}
                catatan={`${p.klaim.botol} botol · ${p.klaim.menunggu} menunggu keputusan`} />
              <Angka label="Ganti rugi" nilai={rp(p.klaim.nilaiGanti)}
                catatan={`${p.klaim.disetujui} klaim disetujui`} />
              <Angka label="Top-up & cashback" nilai={rp(p.saldo.topupMasuk + p.saldo.cashback)}
                catatan={p.saldo.cashback ? `termasuk cashback ${rp(p.saldo.cashback)}` : 'belum ada cashback'} />
              <Angka label="Saldo beredar" nilai={rp(p.saldo.saldoBeredar)}
                catatan="seluruh mitra, semua periode" />
            </div>

            {/* ---- MITRA ---- */}
            <h2 className="text-sm font-bold text-[#04342C] mb-2">Mitra</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
              <Angka label="Mitra terdaftar" nilai={String(p.mitra.total)}
                catatan="berstatus aktif di Pendaftar Mitra" />
              <Angka label="Masih memesan" nilai={String(p.mitra.aktif)}
                catatan={`ada pembelian ${BULAN_NONAKTIF} bulan terakhir`} />
              <Angka label="Berhenti memesan" nilai={String(p.mitra.nonaktif)}
                catatan="perlu follow-up" />
              <Angka label="Belum pernah memesan" nilai={String(p.mitra.belumPernahPesan)}
                catatan="sejak bergabung" />
            </div>

            {/* ---- WILAYAH ---- */}
            <h2 className="text-sm font-bold text-[#04342C] mb-2">Rekap per wilayah</h2>
            <div className={`${kartu} p-0 overflow-x-auto mb-5`}>
              <table className="w-full min-w-[520px]">
                <thead><tr>
                  <th className={th}>Wilayah</th><th className={th}>Mitra</th>
                  <th className={th}>Masih memesan</th><th className={th}>Pesanan</th>
                  <th className={th}>Botol</th><th className={th}>Nilai</th>
                </tr></thead>
                <tbody>
                  {p.wilayah.length === 0 && (
                    <tr><td className={`${td} text-gray-500`} colSpan={6}>Belum ada mitra aktif.</td></tr>
                  )}
                  {p.wilayah.map((w) => (
                    <tr key={w.wilayah}>
                      <td className={`${td} font-semibold text-[#04342C]`}>{w.wilayah}</td>
                      <td className={td}>{w.mitra}</td>
                      <td className={td}>{w.mitraAktif}</td>
                      <td className={td}>{w.pesanan}</td>
                      <td className={td}>{w.botol.toLocaleString('id-ID')}</td>
                      <td className={td}>{rp(w.nilai)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* ---- PRODUK ---- */}
            <h2 className="text-sm font-bold text-[#04342C] mb-2">Rasa &amp; ukuran yang terjual</h2>
            <div className={`${kartu} p-0 overflow-x-auto mb-5`}>
              <table className="w-full min-w-[420px]">
                <thead><tr>
                  <th className={th}>Rasa</th><th className={th}>Ukuran</th>
                  <th className={th}>Botol</th><th className={th}>Nilai</th>
                </tr></thead>
                <tbody>
                  {p.produk.length === 0 && (
                    <tr><td className={`${td} text-gray-500`} colSpan={4}>Belum ada pesanan pada periode ini.</td></tr>
                  )}
                  {p.produk.map((x) => (
                    <tr key={`${x.nama}-${x.ukuran}`}>
                      <td className={`${td} font-semibold text-[#04342C]`}>{x.nama}</td>
                      <td className={td}>{x.ukuran} ml</td>
                      <td className={td}>{x.botol.toLocaleString('id-ID')}</td>
                      <td className={td}>{rp(x.nilai)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* ---- MITRA TERATAS ---- */}
            <h2 className="text-sm font-bold text-[#04342C] mb-2">Belanja terbesar pada periode ini</h2>
            <div className={`${kartu} p-0 overflow-x-auto`}>
              <table className="w-full min-w-[480px]">
                <thead><tr>
                  <th className={th}>Mitra</th><th className={th}>Wilayah</th>
                  <th className={th}>Pesanan</th><th className={th}>Botol</th><th className={th}>Nilai</th>
                </tr></thead>
                <tbody>
                  {p.teratas.length === 0 && (
                    <tr><td className={`${td} text-gray-500`} colSpan={5}>Belum ada pesanan pada periode ini.</td></tr>
                  )}
                  {p.teratas.map((m) => (
                    <tr key={m.id}>
                      <td className={`${td} font-semibold text-[#04342C]`}>{m.nama}</td>
                      <td className={td}>{m.wilayah}</td>
                      <td className={td}>{m.pesanan}</td>
                      <td className={td}>{m.botol.toLocaleString('id-ID')}</td>
                      <td className={td}>{rp(m.nilai)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </AdminLayout>
  );
}
