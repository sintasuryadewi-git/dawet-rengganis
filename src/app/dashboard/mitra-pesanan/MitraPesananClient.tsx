'use client';

import { useCallback, useEffect, useState } from 'react';
import { AdminLayout } from '@/components/AdminLayout';
import type { Topup } from '@/lib/mitra-topup';
import type { PesananAdmin } from '@/lib/mitra-order';
import type { Klaim } from '@/lib/mitra-klaim';
import { JANJI_VERIFIKASI_MENIT, LABEL_KLAIM, STATUS_PESANAN, rp, tanggalID, hariIniWIB } from '@/lib/mitra-bisnis';

type Tab = 'topup' | 'pesanan' | 'klaim';

const badge: Record<string, string> = {
  menunggu_konfirmasi: 'bg-amber-100 text-amber-800',
  diproses: 'bg-sky-100 text-sky-800',
  dikirim: 'bg-emerald-100 text-emerald-800',
  selesai: 'bg-green-100 text-green-800',
  dibatalkan: 'bg-red-100 text-red-700',
};

/** Sisa menit dari janji verifikasi, dihitung dari waktu pengajuan masuk. */
function sisaMenit(iso: string): number {
  const masuk = new Date(iso).getTime();
  if (!masuk) return 0;
  return Math.round((masuk + JANJI_VERIFIKASI_MENIT * 60000 - Date.now()) / 60000);
}

export default function MitraPesananClient({ peran }: { peran: string }) {
  const owner = peran === 'owner';
  const [tab, setTab] = useState<Tab>('topup');
  const [statusTopup, setStatusTopup] = useState('menunggu');
  const [statusPesanan, setStatusPesanan] = useState('semua');
  const [topup, setTopup] = useState<Topup[]>([]);
  const [pesanan, setPesanan] = useState<PesananAdmin[]>([]);
  const [statusKlaim, setStatusKlaim] = useState('semua');
  const [cari, setCari] = useState('');
  const [urut, setUrut] = useState<'default' | 'terbaru' | 'terlama' | 'nilai'>('default');
  const [klaim, setKlaim] = useState<Klaim[]>([]);
  const [muat, setMuat] = useState(true);
  const [sibuk, setSibuk] = useState<string | null>(null);
  const [pesan, setPesan] = useState<{ tipe: 'ok' | 'err'; teks: string } | null>(null);

  const ambil = useCallback(async () => {
    setMuat(true);
    try {
      const [a, b, c] = await Promise.all([
        fetch(`/api/mitra/admin/topup?status=${statusTopup}`).then((r) => r.json()),
        fetch(`/api/mitra/admin/pesanan?status=${statusPesanan}`).then((r) => r.json()),
        fetch(`/api/mitra/admin/klaim?status=${statusKlaim}`).then((r) => r.json()),
      ]);
      if (a.success) setTopup(a.topup);
      if (b.success) setPesanan(b.pesanan);
      if (c.success) setKlaim(c.klaim);
    } catch {
      setPesan({ tipe: 'err', teks: 'Gagal memuat data. Periksa koneksi lalu muat ulang.' });
    } finally { setMuat(false); }
  }, [statusTopup, statusPesanan, statusKlaim]);

  useEffect(() => { ambil(); }, [ambil]);

  async function aksiTopup(t: Topup, aksi: 'verifikasi' | 'tolak') {
    let alasan = '';
    if (aksi === 'tolak') {
      alasan = window.prompt(`Alasan penolakan top-up ${rp(t.nominal)} dari ${t.mitraNama}?\n\nAlasan ini dikirim ke mitra.`) || '';
      if (!alasan.trim()) return;
    } else if (!window.confirm(`Verifikasi top-up ${rp(t.nominal)} dari ${t.mitraNama}?\n\nSaldo mitra langsung bertambah dan tercatat di buku saldonya.`)) {
      return;
    }
    setSibuk(t.id); setPesan(null);
    try {
      const res = await fetch('/api/mitra/admin/topup', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: t.id, aksi, alasan }),
      });
      const json = await res.json();
      if (!json.success) { setPesan({ tipe: 'err', teks: json.error || 'Gagal memproses.' }); return; }
      setPesan({
        tipe: 'ok',
        teks: aksi === 'verifikasi'
          ? `${rp(json.nominal)} masuk ke saldo ${t.mitraNama} — kini ${rp(json.saldoBaru)}.`
          : `Top-up ${t.mitraNama} ditolak. Alasannya terkirim ke mitra.`,
      });
      await ambil();
    } catch {
      setPesan({ tipe: 'err', teks: 'Gagal menghubungi server.' });
    } finally { setSibuk(null); }
  }

  async function aksiPesanan(p: PesananAdmin, aksi: 'konfirmasi' | 'kirim' | 'batal') {
    const body: Record<string, unknown> = { id: p.id, aksi };
    if (aksi === 'kirim') {
      const kurir = window.prompt(`Pesanan ${p.kode} dikirim lewat apa?\n\nmis. Kurir sendiri / GoSend / Pak Hadi 0812xxxx`) || '';
      if (!kurir.trim()) return;
      body.kurir = kurir.trim();
      body.tglKirim = hariIniWIB();
    }
    if (aksi === 'batal') {
      const alasan = window.prompt(`Batalkan ${p.kode} (${rp(p.subtotal)})?\n\nSaldo ${p.mitraNama} akan dikembalikan sebesar ${rp(p.subtotal)}. Tulis alasannya:`) || '';
      if (!alasan.trim()) return;
      body.alasan = alasan.trim();
    }
    if (aksi === 'konfirmasi' && !window.confirm(`Konfirmasi pesanan ${p.kode} dari ${p.mitraNama}?`)) return;

    setSibuk(p.id); setPesan(null);
    try {
      const res = await fetch('/api/mitra/admin/pesanan', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!json.success) { setPesan({ tipe: 'err', teks: json.error || 'Gagal memproses.' }); return; }
      setPesan({
        tipe: 'ok',
        teks: aksi === 'batal'
          ? `${p.kode} dibatalkan — ${rp(json.dikembalikan)} kembali ke saldo ${p.mitraNama}.`
          : aksi === 'kirim' ? `${p.kode} ditandai dikirim. Menunggu mitra mengonfirmasi penerimaan.`
          : `${p.kode} dikonfirmasi dan masuk antrean disiapkan.`,
      });
      await ambil();
    } catch {
      setPesan({ tipe: 'err', teks: 'Gagal menghubungi server.' });
    } finally { setSibuk(null); }
  }

  async function aksiKlaim(k: Klaim, setuju: boolean) {
    const body: Record<string, unknown> = { aksi: 'putuskan', id: k.id, setuju };

    if (setuju) {
      // Usulan = harga rata-rata per botol pada pesanan itu, dikali botol
      // yang rusak. Owner tetap bebas mengubahnya sebelum menyetujui.
      const perBotol = k.pesananTotalBotol > 0 ? k.pesananSubtotal / k.pesananTotalBotol : 0;
      const usul = Math.min(k.pesananSubtotal, Math.round(perBotol * k.jumlahBotol));
      const isi = window.prompt(
        `Ganti rugi untuk ${k.jumlahBotol} botol rusak pada ${k.pesananKode}?\n\n` +
        `Pesanan ${rp(k.pesananSubtotal)} untuk ${k.pesananTotalBotol} botol — setara ${rp(perBotol)} per botol.\n` +
        (k.nama ? `Stok ${k.nama} ${k.ukuran} ml milik mitra otomatis berkurang ${k.jumlahBotol} botol.\n` : '') +
        `Nominal di bawah ini langsung masuk saldo ${k.mitraNama}; ubah bila perlu.`,
        String(usul || ''),
      );
      if (isi === null) return;
      const nominal = Math.round(Number(String(isi).replace(/[^0-9]/g, '')) || 0);
      if (nominal <= 0) { setPesan({ tipe: 'err', teks: 'Nominal ganti rugi belum diisi.' }); return; }
      body.nominal = nominal;
      body.alasan = window.prompt('Catatan keputusan (boleh dikosongkan):') || '';
    } else {
      const alasan = window.prompt(
        `Tolak klaim ${k.pesananKode} dari ${k.mitraNama}?\n\nAlasan ini dibaca mitra, jadi tulis yang jelas:`,
      ) || '';
      if (!alasan.trim()) return;
      body.alasan = alasan.trim();
    }

    setSibuk(k.id); setPesan(null);
    try {
      const res = await fetch('/api/mitra/admin/klaim', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!json.success) { setPesan({ tipe: 'err', teks: json.error || 'Gagal memproses.' }); return; }
      setPesan({
        tipe: 'ok',
        teks: setuju
          ? `Klaim ${k.pesananKode} disetujui — ${rp(Number(body.nominal))} masuk ke saldo ${k.mitraNama}.` +
            (json.stokDisesuaikan ? ' Stoknya ikut berkurang.' : '')
          : `Klaim ${k.pesananKode} ditolak. Alasannya terbaca di dashboard mitra.`,
      });
      await ambil();
    } catch {
      setPesan({ tipe: 'err', teks: 'Gagal menghubungi server.' });
    } finally { setSibuk(null); }
  }

  /** Satu kotak pencarian dan satu urutan dipakai bersama ketiga tab. */
  const cocok = (...bagian: Array<string | null | undefined>) => {
    const q = cari.trim().toLowerCase();
    if (!q) return true;
    return bagian.filter(Boolean).join(' ').toLowerCase().includes(q);
  };

  const topupTampil = (() => {
    const l = topup.filter((t) => cocok(t.mitraNama, t.mitraKode, t.metode, String(t.nominal)));
    if (urut === 'terbaru') return [...l].sort((a, b) => b.dibuatPada.localeCompare(a.dibuatPada));
    if (urut === 'terlama') return [...l].sort((a, b) => a.dibuatPada.localeCompare(b.dibuatPada));
    if (urut === 'nilai') return [...l].sort((a, b) => b.nominal - a.nominal);
    return l;   // bawaan: antrean terlama lebih dulu, sesuai janji 60 menit
  })();

  const pesananTampil = (() => {
    const l = pesanan.filter((x) => cocok(x.kode, x.mitraNama, x.mitraKota, x.kurir));
    if (urut === 'terlama') return [...l].sort((a, b) => a.tanggal.localeCompare(b.tanggal));
    if (urut === 'nilai') return [...l].sort((a, b) => b.subtotal - a.subtotal);
    return [...l].sort((a, b) => b.tanggal.localeCompare(a.tanggal));
  })();

  const klaimTampil = (() => {
    const l = klaim.filter((k) => cocok(k.pesananKode, k.mitraNama, k.deskripsi));
    if (urut === 'terbaru') return [...l].sort((a, b) => b.dibuatPada.localeCompare(a.dibuatPada));
    if (urut === 'terlama') return [...l].sort((a, b) => a.dibuatPada.localeCompare(b.dibuatPada));
    if (urut === 'nilai') return [...l].sort((a, b) => b.pesananSubtotal - a.pesananSubtotal);
    return l;   // bawaan: yang menunggu keputusan di atas
  })();

  const antreTopup = topup.filter((t) => t.status === 'menunggu').length;
  const antrePesanan = pesanan.filter((p) => p.status === 'menunggu_konfirmasi' || p.status === 'diproses').length;
  const antreKlaim = klaim.filter((k) => k.status === 'menunggu').length;
  const tombol = 'rounded-xl px-3.5 py-2 text-xs font-bold transition-colors disabled:opacity-50';

  return (
    <AdminLayout title="Pesanan & Top-Up Mitra">
      <div className="max-w-5xl">
        <h1 className="text-2xl font-serif font-black text-[#04342C] mb-1">Pesanan &amp; Top-Up Mitra</h1>
        <p className="text-sm text-gray-600 mb-4">
          Antrean uang masuk, barang keluar, dan barang yang rusak di jalan.{' '}
          {owner
            ? 'Kamu masuk sebagai owner, jadi verifikasi top-up, pembatalan pesanan, dan keputusan klaim terbuka.'
            : `Peran akun ini ${peran} — verifikasi top-up, pembatalan pesanan, dan keputusan klaim hanya bisa dilakukan owner.`}
        </p>

        {pesan && (
          <div className={`rounded-xl px-4 py-3 text-sm mb-4 ${pesan.tipe === 'ok' ? 'bg-emerald-50 border border-emerald-200 text-emerald-900' : 'bg-red-50 border border-red-200 text-red-800'}`}>
            {pesan.teks}
          </div>
        )}

        <div className="flex gap-2 mb-4">
          {([
            ['topup', `Top-Up${antreTopup ? ` (${antreTopup})` : ''}`],
            ['pesanan', `Pesanan${antrePesanan ? ` (${antrePesanan})` : ''}`],
            ['klaim', `Klaim Rusak${antreKlaim ? ` (${antreKlaim})` : ''}`],
          ] as const).map(([id, label]) => (
            <button key={id} onClick={() => setTab(id as Tab)}
              className={`rounded-full px-5 py-2.5 text-sm font-bold ${tab === id ? 'bg-[#173F2B] text-[#E1BD73]' : 'bg-white border border-gray-200 text-gray-600'}`}>
              {label}
            </button>
          ))}
          <button onClick={ambil} className="ml-auto rounded-full px-4 py-2.5 text-xs font-bold bg-white border border-gray-200 text-gray-600">
            Muat ulang
          </button>
        </div>

        <div className="flex flex-wrap gap-2 mb-4">
          <input value={cari} onChange={(e) => setCari(e.target.value)}
            placeholder="Cari kode pesanan, nama mitra, kurir" aria-label="Cari"
            className="flex-1 min-w-[200px] rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm" />
          <select value={urut} onChange={(e) => setUrut(e.target.value as typeof urut)}
            aria-label="Urutkan" className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm">
            <option value="default">Urut: Bawaan</option>
            <option value="terbaru">Urut: Terbaru</option>
            <option value="terlama">Urut: Terlama</option>
            <option value="nilai">Urut: Nilai terbesar</option>
          </select>
        </div>

        {muat && <p className="text-sm text-gray-500 py-6">Memuat…</p>}

        {/* ---------------- TOP-UP ---------------- */}
        {!muat && tab === 'topup' && (
          <>
            <select value={statusTopup} onChange={(e) => setStatusTopup(e.target.value)}
              className="mb-3 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm">
              <option value="menunggu">Status: Menunggu</option>
              <option value="terverifikasi">Status: Terverifikasi</option>
              <option value="ditolak">Status: Ditolak</option>
              <option value="semua">Status: Semua</option>
            </select>

            {topupTampil.length === 0 ? (
              <p className="rounded-2xl bg-white border border-gray-200 p-8 text-center text-sm text-gray-500">
                {cari ? `Tidak ada pengajuan yang cocok dengan "${cari}".` : 'Tidak ada pengajuan pada saringan ini.'}
              </p>
            ) : (
              <div className="space-y-3">
                {topupTampil.map((t) => {
                  const sisa = sisaMenit(t.dibuatPada);
                  const telat = sisa < 0;
                  return (
                    <div key={t.id} className="rounded-2xl bg-white border border-gray-200 p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-bold text-[15px] text-[#04342C]">{rp(t.nominal)} · {t.metode}</p>
                          <p className="text-sm text-gray-600">{t.mitraNama}{t.mitraKode ? ` · ${t.mitraKode}` : ''}</p>
                          <p className="text-xs text-gray-500">
                            Masuk {new Date(t.dibuatPada).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}
                            {t.tanggalTransfer ? ` · transfer ${tanggalID(t.tanggalTransfer)}` : ''}
                          </p>
                          {t.catatan && <p className="text-xs text-gray-600 mt-1 italic">&ldquo;{t.catatan}&rdquo;</p>}
                        </div>
                        {t.status === 'menunggu' ? (
                          <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${telat ? 'bg-red-100 text-red-700' : sisa <= 20 ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>
                            {telat ? `lewat ${Math.abs(sisa)} menit` : `sisa ${sisa} menit`}
                          </span>
                        ) : (
                          <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${t.status === 'terverifikasi' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-700'}`}>
                            {t.status === 'terverifikasi' ? 'Terverifikasi' : 'Ditolak'}
                          </span>
                        )}
                      </div>

                      {t.buktiUrl && (
                        <a href={t.buktiUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={t.buktiUrl} alt={`Bukti transfer ${t.mitraNama}`}
                            className="max-h-44 rounded-xl border border-gray-200 bg-gray-50 object-contain" />
                          <span className="block text-[11px] text-emerald-700 underline mt-1">Buka ukuran penuh</span>
                        </a>
                      )}

                      {t.status === 'ditolak' && t.alasanTolak && (
                        <p className="mt-2 text-xs text-red-700">Alasan: {t.alasanTolak}</p>
                      )}

                      {t.status === 'menunggu' && (
                        owner ? (
                          <div className="flex flex-wrap gap-2 mt-3">
                            <button disabled={sibuk === t.id} onClick={() => aksiTopup(t, 'verifikasi')}
                              className={`${tombol} bg-[#173F2B] text-[#E1BD73]`}>
                              {sibuk === t.id ? 'Memproses…' : 'Verifikasi & Tambah Saldo'}
                            </button>
                            <button disabled={sibuk === t.id} onClick={() => aksiTopup(t, 'tolak')}
                              className={`${tombol} bg-red-50 border border-red-200 text-red-700`}>Tolak</button>
                          </div>
                        ) : (
                          <p className="mt-3 rounded-xl bg-gray-50 border border-dashed border-gray-300 px-3 py-2.5 text-xs text-gray-600">
                            <b>Hanya Owner.</b> Menambah saldo mitra adalah keputusan uang masuk, jadi tombolnya terkunci untuk peran {peran}.
                          </p>
                        )
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* ---------------- PESANAN ---------------- */}
        {!muat && tab === 'pesanan' && (
          <>
            <select value={statusPesanan} onChange={(e) => setStatusPesanan(e.target.value)}
              className="mb-3 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm">
              <option value="semua">Status: Semua</option>
              {Object.entries(STATUS_PESANAN).map(([k, v]) => (
                <option key={k} value={k}>Status: {v.label}</option>
              ))}
            </select>

            {pesananTampil.length === 0 ? (
              <p className="rounded-2xl bg-white border border-gray-200 p-8 text-center text-sm text-gray-500">
                {cari ? `Tidak ada pesanan yang cocok dengan "${cari}".` : 'Tidak ada pesanan pada saringan ini.'}
              </p>
            ) : (
              <div className="space-y-3">
                {pesananTampil.map((p) => (
                  <div key={p.id} className="rounded-2xl bg-white border border-gray-200 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-bold text-[15px] text-[#04342C]">#{p.kode} · {rp(p.subtotal)}</p>
                        <p className="text-sm text-gray-600">{p.mitraNama} · {p.totalBotol} botol{p.mitraKota ? ` · ${p.mitraKota}` : ''}</p>
                        <p className="text-xs text-gray-500">
                          {tanggalID(p.tanggal)} · {p.metode === 'kirim' ? 'Dikirim' : 'Ambil sendiri'}
                          {p.tanggalTerima ? ` · diterima ${tanggalID(p.tanggalTerima)}` : ''}
                          {p.kurir ? ` · ${p.kurir}` : ''}
                        </p>
                      </div>
                      <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${badge[p.status] ?? 'bg-gray-100 text-gray-700'}`}>
                        {STATUS_PESANAN[p.status]?.label ?? p.status}
                      </span>
                    </div>

                    {p.items.length > 0 && (
                      <p className="mt-2 text-xs text-gray-600">
                        {p.items.map((i) => `${i.nama} ${i.ukuran} ml × ${i.qty}`).join(' · ')}
                      </p>
                    )}
                    {p.alamat && <p className="mt-1 text-xs text-gray-500">Alamat: {p.alamat}</p>}
                    {p.catatan && <p className="mt-1 text-xs text-gray-600 italic">&ldquo;{p.catatan}&rdquo;</p>}

                    <div className="flex flex-wrap gap-2 mt-3">
                      {p.status === 'menunggu_konfirmasi' && (
                        <button disabled={sibuk === p.id} onClick={() => aksiPesanan(p, 'konfirmasi')}
                          className={`${tombol} bg-[#173F2B] text-[#E1BD73]`}>Konfirmasi Pesanan</button>
                      )}
                      {p.status === 'diproses' && (
                        <button disabled={sibuk === p.id} onClick={() => aksiPesanan(p, 'kirim')}
                          className={`${tombol} bg-[#C99A45] text-[#173F2B]`}>Tandai Dikirim</button>
                      )}
                      {(p.status === 'menunggu_konfirmasi' || p.status === 'diproses') && (
                        owner ? (
                          <button disabled={sibuk === p.id} onClick={() => aksiPesanan(p, 'batal')}
                            className={`${tombol} bg-red-50 border border-red-200 text-red-700`}>Batalkan &amp; Kembalikan Saldo</button>
                        ) : (
                          <span className="rounded-xl bg-gray-50 border border-dashed border-gray-300 px-3 py-2 text-xs text-gray-600">
                            Pembatalan hanya oleh Owner
                          </span>
                        )
                      )}
                      {p.status === 'dikirim' && (
                        <span className="rounded-xl bg-gray-50 border border-gray-200 px-3 py-2 text-xs text-gray-600">
                          Menunggu mitra mengonfirmasi penerimaan — admin tidak menutup pesanan sepihak.
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* ---------------- KLAIM RUSAK ---------------- */}
        {!muat && tab === 'klaim' && (
          <>
            <select value={statusKlaim} onChange={(e) => setStatusKlaim(e.target.value)}
              className="mb-3 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm">
              <option value="semua">Status: Semua</option>
              <option value="menunggu">Status: Menunggu keputusan</option>
              <option value="disetujui">Status: Disetujui</option>
              <option value="ditolak">Status: Ditolak</option>
            </select>

            {klaimTampil.length === 0 ? (
              <p className="rounded-2xl bg-white border border-gray-200 p-8 text-center text-sm text-gray-500">
                {cari ? `Tidak ada klaim yang cocok dengan "${cari}".` : 'Belum ada klaim barang rusak pada saringan ini.'}
              </p>
            ) : (
              <div className="space-y-3">
                {klaimTampil.map((k) => (
                  <div key={k.id} className="rounded-2xl bg-white border border-gray-200 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-bold text-[15px] text-[#04342C]">
                          {k.jumlahBotol} botol rusak
                          {k.nama ? ` · ${k.nama} ${k.ukuran} ml` : ''} · #{k.pesananKode}
                        </p>
                        <p className="text-sm text-gray-600">
                          {k.mitraNama}{k.mitraHp ? ` · ${k.mitraHp}` : ''}
                        </p>
                        <p className="text-xs text-gray-500">
                          Diajukan {new Date(k.dibuatPada).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}
                          {k.tglDiterima ? ` · barang diterima ${tanggalID(k.tglDiterima)}` : ''}
                        </p>
                      </div>
                      <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${
                        k.status === 'menunggu' ? 'bg-amber-100 text-amber-800'
                        : k.status === 'disetujui' ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-700'}`}>
                        {LABEL_KLAIM[k.status]}
                      </span>
                    </div>

                    <p className="mt-2 text-sm text-gray-700">{k.deskripsi}</p>

                    <div className="mt-3 flex flex-wrap items-center gap-3">
                      {k.buktiTipe === 'video' ? (
                        <video src={k.buktiUrl} controls preload="metadata"
                          className="max-h-56 w-full max-w-xs rounded-xl border border-gray-200 bg-black" />
                      ) : (
                        <a href={k.buktiUrl} target="_blank" rel="noopener noreferrer">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={k.buktiUrl} alt={`Bukti kerusakan ${k.pesananKode}`}
                            className="max-h-56 rounded-xl border border-gray-200 bg-gray-50 object-contain" />
                        </a>
                      )}
                      <div className="text-xs">
                        <p className={k.buktiWaktu ? 'text-emerald-700 font-semibold' : 'text-red-700 font-semibold'}>
                          {k.buktiWaktu
                            ? `Waktu rekam ${new Date(k.buktiWaktu).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}`
                            : 'Tanpa waktu rekam'}
                        </p>
                        <a href={k.buktiUrl} target="_blank" rel="noopener noreferrer"
                          className="text-emerald-700 underline">Buka berkas asli</a>
                      </div>
                    </div>

                    {k.status !== 'menunggu' && (
                      <p className={`mt-3 rounded-xl px-3 py-2.5 text-xs ${k.status === 'disetujui' ? 'bg-green-50 text-green-900' : 'bg-red-50 text-red-800'}`}>
                        {k.status === 'disetujui'
                          ? `Ganti rugi ${rp(k.nominalGanti)} sudah masuk ke saldo ${k.mitraNama}.`
                          : 'Klaim ditolak.'}
                        {k.alasan ? ` ${k.alasan}` : ''}
                        {k.diputusPada ? ` (${tanggalID(k.diputusPada.slice(0, 10))})` : ''}
                      </p>
                    )}

                    {k.status === 'menunggu' && (
                      owner ? (
                        <div className="flex flex-wrap gap-2 mt-3">
                          <button disabled={sibuk === k.id} onClick={() => aksiKlaim(k, true)}
                            className={`${tombol} bg-[#173F2B] text-[#E1BD73]`}>
                            {sibuk === k.id ? 'Memproses…' : 'Setujui & Ganti ke Saldo'}
                          </button>
                          <button disabled={sibuk === k.id} onClick={() => aksiKlaim(k, false)}
                            className={`${tombol} bg-red-50 border border-red-200 text-red-700`}>Tolak Klaim</button>
                        </div>
                      ) : (
                        <p className="mt-3 rounded-xl bg-gray-50 border border-dashed border-gray-300 px-3 py-2.5 text-xs text-gray-600">
                          <b>Hanya Owner.</b> Menyetujui klaim berarti mengembalikan uang ke saldo mitra, jadi tombolnya terkunci untuk peran {peran}.
                        </p>
                      )
                    )}
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </AdminLayout>
  );
}
