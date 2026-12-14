'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import type { Produk, Mutasi, Pesanan } from '@/lib/mitra-order';
import type { Topup } from '@/lib/mitra-topup';
import type { Klaim } from '@/lib/mitra-klaim';
import { compressImage } from '@/lib/compressImage';
import { uploadToSupabaseStorage } from '@/lib/db';
import { unggahBerkas, waktuRekam, BATAS_UNGGAH_MB } from '@/lib/uploadBerkas';
import {
  MIN_BOTOL_PER_PESANAN, STATUS_PESANAN, TAHAP_PESANAN,
  JANJI_VERIFIKASI_MENIT, BATAS_KLAIM_HARI, LABEL_KLAIM,
  masihBisaKlaim, sisaHariKlaim, rp, tanggalID, hariIniWIB,
} from '@/lib/mitra-bisnis';

const C = {
  forest: '#173F32', green: '#496B4E', ivory: '#F7F3E9', cream: '#FFFDF7',
  gold: '#C5A66B', brown: '#382E25', taupe: '#B5A58F', muted: '#6F6354',
  sand: '#EFE6D5', ok: '#4a7329', warn: '#A85716',
};

type Tab = 'beranda' | 'katalog' | 'keranjang' | 'pesanan' | 'saldo' | 'kasir' | 'materi' | 'target';

type Props = {
  nama: string; kota: string | null; noHp: string; waAdmin: string;
  saldo: number; tertahan: number; mutasi: Mutasi[];
  katalog: Produk[]; pesanan: Pesanan[]; topup: Topup[]; klaim: Klaim[];
  kasirTab: ReactNode; materiTab: ReactNode; targetTab: ReactNode;
};

const METODE_TOPUP = ['Transfer BCA', 'Transfer Mandiri', 'Transfer BRI', 'QRIS', 'Tunai / setor langsung'];

const badgeStyle: Record<string, { bg: string; fg: string }> = {
  menunggu_konfirmasi: { bg: '#FDF0D8', fg: C.warn },
  diproses:            { bg: '#E2ECF7', fg: '#1f5c94' },
  dikirim:             { bg: 'rgba(73,107,78,.17)', fg: C.green },
  selesai:             { bg: 'rgba(94,143,52,.17)', fg: C.ok },
  dibatalkan:          { bg: '#FBE9E3', fg: '#8A3F10' },
};

export default function MitraShell({
  nama, kota, noHp, waAdmin, saldo, tertahan, mutasi, katalog, pesanan, topup, klaim,
  kasirTab, materiTab, targetTab,
}: Props) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('beranda');
  const [ukuran, setUkuran] = useState<string>(katalog[0]?.ukuran ?? '150');
  const [cart, setCart] = useState<Record<string, number>>({});
  const [metode, setMetode] = useState<'kirim' | 'ambil'>('kirim');
  const [tanggal, setTanggal] = useState(hariIniWIB());
  const [alamat, setAlamat] = useState('');
  const [catatan, setCatatan] = useState('');
  const [kirim, setKirim] = useState(false);
  const [pesan, setPesan] = useState<{ tipe: 'ok' | 'err'; teks: string } | null>(null);
  const [klFor, setKlFor] = useState<Pesanan | null>(null);
  const [klBotol, setKlBotol] = useState(1);
  const [klProduk, setKlProduk] = useState('');
  const [klDeskripsi, setKlDeskripsi] = useState('');
  const [klBerkas, setKlBerkas] = useState<{ file: File; waktu: string | null; tipe: 'video' | 'foto' } | null>(null);
  const [klErr, setKlErr] = useState('');
  const [klProses, setKlProses] = useState('');
  const [memproses, setMemproses] = useState<string | null>(null);

  // Pengajuan top-up
  const [tuNominal, setTuNominal] = useState(200000);
  const [tuMetode, setTuMetode] = useState(METODE_TOPUP[0]);
  const [tuTanggal, setTuTanggal] = useState(hariIniWIB());
  const [tuCatatan, setTuCatatan] = useState('');
  const [tuBukti, setTuBukti] = useState<{ nama: string; dataUrl: string } | null>(null);
  const [tuProses, setTuProses] = useState<'' | 'unggah' | 'kirim'>('');
  const [tuErr, setTuErr] = useState('');

  const ukuranTersedia = useMemo(() => {
    const unik: string[] = [];
    katalog.forEach((p) => { if (!unik.includes(p.ukuran)) unik.push(p.ukuran); });
    return unik.sort();
  }, [katalog]);
  const produkById = useMemo(() => new Map(katalog.map((p) => [p.id, p])), [katalog]);

  const isi = useMemo(
    () => Object.entries(cart).filter(([, q]) => q > 0)
      .map(([id, q]) => ({ produk: produkById.get(id)!, qty: q }))
      .filter((x) => x.produk),
    [cart, produkById],
  );
  const botol = isi.reduce((a, x) => a + x.qty, 0);
  const subtotal = isi.reduce((a, x) => a + x.qty * x.produk.hargaMitra, 0);
  const untung = isi.reduce((a, x) => a + x.qty * Math.max(0, x.produk.hargaAnjuran - x.produk.hargaMitra), 0);
  const kurangBotol = Math.max(0, MIN_BOTOL_PER_PESANAN - botol);
  const kurangSaldo = Math.max(0, subtotal - saldo);
  const bolehKirim = botol > 0 && kurangBotol === 0 && kurangSaldo === 0 && (metode === 'ambil' || alamat.trim().length > 0);

  const perluAksi = pesanan.filter((p) => p.status === 'dikirim');
  const aktif = pesanan.filter((p) => p.status !== 'selesai' && p.status !== 'dibatalkan');
  const botolBulanIni = pesanan
    .filter((p) => p.status !== 'dibatalkan' && p.tanggal.slice(0, 7) === hariIniWIB().slice(0, 7))
    .reduce((a, p) => a + p.totalBotol, 0);

  function setQty(id: string, v: number) {
    setCart((c) => ({ ...c, [id]: Math.max(0, Math.round(v) || 0) }));
  }

  async function kirimPesanan() {
    setKirim(true); setPesan(null);
    try {
      const res = await fetch('/api/mitra/pesanan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          metode, tanggalTerima: tanggal,
          alamat: metode === 'kirim' ? alamat : '',
          catatan,
          items: isi.map((x) => ({ produkId: x.produk.id, qty: x.qty })),
        }),
      });
      const json = await res.json();
      if (!json.success) { setPesan({ tipe: 'err', teks: json.error || 'Pesanan gagal disimpan.' }); return; }
      setCart({}); setCatatan('');
      setPesan({ tipe: 'ok', teks: `Pesanan ${json.kode} masuk. Saldo dipotong ${rp(json.subtotal)}, sisa ${rp(json.saldoSisa)}.` });
      setTab('pesanan');
      router.refresh();
    } catch {
      setPesan({ tipe: 'err', teks: 'Gagal menghubungi server. Coba lagi sebentar.' });
    } finally { setKirim(false); }
  }

  async function pilihBukti(file: File) {
    setTuErr(''); setTuProses('unggah');
    try {
      const kecil = await compressImage(file, 1400, 1400, 0.82);
      setTuBukti({ nama: file.name, dataUrl: kecil });
    } catch {
      setTuErr('Berkas itu tidak bisa dibaca sebagai gambar. Coba foto ulang atau pilih tangkapan layar.');
    } finally { setTuProses(''); }
  }

  async function ajukanTopup() {
    setTuErr('');
    if (tuNominal <= 0) { setTuErr('Isi dulu nominal top-up-nya.'); return; }
    if (!tuBukti) {
      setTuErr('Bukti transfer belum diunggah. Konfirmasi tidak bisa dikirim tanpa bukti — ini yang menjaga supaya buktimu tidak pernah terlewat.');
      return;
    }
    setTuProses('kirim');
    try {
      const buktiUrl = await uploadToSupabaseStorage(tuBukti.dataUrl, `topup/${Date.now()}`);
      const res = await fetch('/api/mitra/topup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nominal: tuNominal, metode: tuMetode, tanggalTransfer: tuTanggal, buktiUrl, catatan: tuCatatan }),
      });
      const json = await res.json();
      if (!json.success) { setTuErr(json.error || 'Pengajuan gagal dikirim.'); return; }
      setTuBukti(null); setTuCatatan('');
      setPesan({ tipe: 'ok', teks: `Bukti terkirim. Admin memverifikasi maksimal ${JANJI_VERIFIKASI_MENIT} menit, lalu saldomu bertambah ${rp(tuNominal)}.` });
      router.refresh();
    } catch {
      setTuErr('Gagal menghubungi server. Coba lagi sebentar.');
    } finally { setTuProses(''); }
  }

  function bukaKlaim(p: Pesanan) {
    setKlFor(p); setKlBotol(1); setKlDeskripsi(''); setKlBerkas(null); setKlErr('');
    // Satu baris barang berarti tidak ada yang perlu dipilih.
    setKlProduk(p.items.length === 1 ? `${p.items[0].nama}|${p.items[0].ukuran}` : '');
  }

  /** Batas botol yang boleh diklaim: sebanyak yang ada di baris itu. */
  function maksKlaim(p: Pesanan, pilihan: string): number {
    if (!pilihan) return p.totalBotol;
    const [nama, ukuran] = pilihan.split('|');
    return p.items
      .filter((i) => i.nama === nama && i.ukuran === ukuran)
      .reduce((a, i) => a + i.qty, 0);
  }

  function pilihBerkasKlaim(file: File) {
    setKlErr('');
    const tipe: 'video' | 'foto' = file.type.startsWith('video/') ? 'video' : 'foto';
    const waktu = waktuRekam(file);
    if (!waktu) {
      setKlErr(
        'Berkas ini tidak membawa waktu rekam, jadi tidak bisa dipakai sebagai bukti. ' +
        'Rekam langsung dari kamera — berkas yang diunduh ulang dari chat kehilangan waktu rekamnya.'
      );
      setKlBerkas(null);
      return;
    }
    if (file.size > BATAS_UNGGAH_MB * 1024 * 1024) {
      setKlErr(`Berkas ${(file.size / 1048576).toFixed(0)} MB, melebihi batas ${BATAS_UNGGAH_MB} MB. Rekam ulang 10–15 detik saja.`);
      setKlBerkas(null);
      return;
    }
    setKlBerkas({ file, waktu, tipe });
  }

  async function kirimKlaim() {
    if (!klFor) return;
    setKlErr('');

    // Diperiksa menurut urutan isian di layar, dari atas ke bawah. Kalau
    // bukti diperiksa lebih dulu, orang yang lupa memilih rasa baru tahu
    // setelah selesai mengunggah video — dua perjalanan untuk satu form.
    if (klFor.items.length > 1 && !klProduk) {
      setKlErr('Pilih dulu rasa dan ukuran yang rusak — tanpa itu stokmu tidak bisa menyesuaikan sendiri.');
      return;
    }
    const maks = maksKlaim(klFor, klProduk);
    if (klBotol < 1 || klBotol > maks) {
      setKlErr(`Jumlah botol rusak harus antara 1 dan ${maks} — sebanyak yang ada di pesanan itu.`);
      return;
    }
    if (klDeskripsi.trim().length < 10) { setKlErr('Tuliskan dulu kerusakannya, minimal satu kalimat.'); return; }
    if (!klBerkas) { setKlErr('Bukti video atau foto wajib diunggah.'); return; }

    setKlProses('kirim');
    try {
      const buktiUrl = await unggahBerkas(klBerkas.file, `klaim/${klFor.kode}`);
      const res = await fetch('/api/mitra/klaim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pesananId: klFor.id, jumlahBotol: klBotol, deskripsi: klDeskripsi.trim(),
          buktiUrl, buktiTipe: klBerkas.tipe, buktiWaktu: klBerkas.waktu,
          nama: klProduk ? klProduk.split('|')[0] : null,
          ukuran: klProduk ? klProduk.split('|')[1] : null,
        }),
      });
      const json = await res.json();
      if (!json.success) { setKlErr(json.error || 'Klaim gagal dikirim.'); return; }
      setKlFor(null);
      setPesan({ tipe: 'ok', teks: `Klaim untuk ${klFor.kode} terkirim. Owner yang memutuskan, dan hasilnya muncul di sini.` });
      router.refresh();
    } catch (e) {
      setKlErr(e instanceof Error ? e.message : 'Gagal mengunggah bukti.');
    } finally { setKlProses(''); }
  }

  async function konfirmasiTerima(p: Pesanan) {
    if (!confirm(`Pastikan ${p.totalBotol} botol pesanan ${p.kode} sudah kamu terima dan jumlahnya sesuai. Setelah dikonfirmasi, pesanan ditandai Selesai.`)) return;
    setMemproses(p.id);
    try {
      const res = await fetch(`/api/mitra/pesanan/${p.id}/terima`, { method: 'POST' });
      const json = await res.json();
      if (!json.success) { setPesan({ tipe: 'err', teks: json.error || 'Gagal menyimpan konfirmasi.' }); return; }
      setPesan({ tipe: 'ok', teks: `Pesanan ${p.kode} ditandai selesai.` });
      router.refresh();
    } catch {
      setPesan({ tipe: 'err', teks: 'Gagal menghubungi server.' });
    } finally { setMemproses(null); }
  }

  const waPesan = (teks: string) => `https://wa.me/${waAdmin}?text=${encodeURIComponent(teks)}`;
  const kartu = { background: C.cream, border: `1px solid ${C.taupe}66` };
  const inputCls = 'w-full rounded-xl px-4 py-3 text-sm outline-none';
  const inputStyle = { background: '#fff', border: `1px solid ${C.taupe}88`, color: C.brown };

  const tabs: { id: Tab; label: string; dot?: number }[] = [
    { id: 'beranda', label: 'Beranda' },
    { id: 'katalog', label: 'Katalog' },
    { id: 'keranjang', label: 'Keranjang', dot: botol || undefined },
    { id: 'pesanan', label: 'Pesanan', dot: perluAksi.length || undefined },
    { id: 'saldo', label: 'Saldo' },
    { id: 'kasir', label: 'Kasir' },
    { id: 'materi', label: 'Materi' },
    { id: 'target', label: 'Target' },
  ];

  return (
    <main className="min-h-screen pb-12" style={{ background: C.ivory }}>
      <header className="px-5 py-4" style={{ background: C.forest }}>
        <div className="max-w-2xl mx-auto flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] tracking-[0.25em] uppercase mb-1" style={{ color: C.gold }}>Dashboard Mitra</p>
            <h1 className="font-serif text-xl" style={{ color: C.ivory }}>Halo, {nama}</h1>
            <p className="text-xs mt-0.5" style={{ color: '#F7F3E999' }}>{kota ? `${kota} · ` : ''}{noHp}</p>
          </div>
          <span className="shrink-0 text-[10px] font-bold px-2.5 py-1 rounded-full" style={{ background: C.gold, color: '#3A2D12' }}>
            MITRA AKTIF
          </span>
        </div>
      </header>

      <nav className="sticky top-0 z-20 px-5 py-2" style={{ background: 'rgba(247,243,233,.96)', borderBottom: `1px solid ${C.taupe}55`, backdropFilter: 'blur(8px)' }}>
        <div className="max-w-2xl mx-auto flex gap-1.5 overflow-x-auto" style={{ scrollbarWidth: 'none' }}>
          {tabs.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)} aria-selected={tab === t.id} role="tab"
              className="shrink-0 rounded-full px-4 py-2 text-[13px] font-semibold whitespace-nowrap"
              style={tab === t.id ? { background: C.forest, color: C.ivory } : { color: C.muted }}>
              {t.label}
              {t.dot ? (
                <span className="ml-1.5 inline-grid place-items-center rounded-full px-1.5 text-[10px] font-bold"
                  style={{ background: tab === t.id ? C.gold : C.warn, color: tab === t.id ? '#3A2D12' : '#fff', minWidth: 18, height: 18 }}>
                  {t.dot}
                </span>
              ) : null}
            </button>
          ))}
        </div>
      </nav>

      <div className="max-w-2xl mx-auto px-5 pt-4 space-y-4">
        {pesan && (
          <div className="rounded-2xl px-4 py-3 text-[13px]" style={pesan.tipe === 'ok'
            ? { background: 'rgba(94,143,52,.12)', border: '1px solid rgba(94,143,52,.4)', color: '#2F4A18' }
            : { background: '#FBE9E3', border: '1px solid rgba(168,87,22,.45)', color: '#8A3F10' }}>
            {pesan.teks}
          </div>
        )}

        {/* ---------------- BERANDA ---------------- */}
        {tab === 'beranda' && (
          <>
            <div className="rounded-3xl p-6" style={{ background: C.forest }}>
              <p className="text-[11px] tracking-[0.2em] uppercase" style={{ color: C.gold }}>Saldo belanja</p>
              <p className="font-serif text-4xl font-bold mt-1" style={{ color: C.ivory }}>{rp(saldo)}</p>
              <p className="text-[13px] mt-2" style={{ color: '#F7F3E9D0' }}>
                Semua pesanan dibayar penuh dari saldo ini. Kalau kurang, top up dulu.
                {tertahan > 0 && ` Ada ${rp(tertahan)} top-up menunggu verifikasi admin.`}
              </p>
            </div>

            {perluAksi.length > 0 && (
              <div className="rounded-2xl p-4 flex items-center gap-3" style={{ background: '#FDF0D8', border: '1px solid rgba(168,87,22,.35)' }}>
                <div className="grid place-items-center rounded-full font-bold shrink-0" style={{ width: 34, height: 34, background: C.warn, color: '#fff' }}>!</div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-sm" style={{ color: C.brown }}>{perluAksi.length} pesanan menunggu konfirmasi penerimaanmu</p>
                  <p className="text-xs" style={{ color: C.muted }}>{perluAksi.map((p) => p.kode).join(' · ')} sudah dikirim</p>
                </div>
                <button onClick={() => setTab('pesanan')} className="shrink-0 rounded-full px-4 py-2 text-[13px] font-bold" style={{ background: C.forest, color: C.ivory }}>Buka</button>
              </div>
            )}

            <div className="grid grid-cols-3 gap-2.5">
              {[
                { b: String(aktif.length), s: 'Pesanan aktif' },
                { b: String(botolBulanIni), s: 'Botol bulan ini' },
                { b: String(perluAksi.length), s: 'Perlu tindakanmu' },
              ].map((x) => (
                <div key={x.s} className="rounded-2xl px-3 py-4 text-center" style={kartu}>
                  <b className="block font-serif text-xl" style={{ color: C.forest }}>{x.b}</b>
                  <span className="text-[11.5px]" style={{ color: C.muted }}>{x.s}</span>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button onClick={() => setTab('katalog')} className="rounded-full py-3.5 text-sm font-bold" style={{ background: C.gold, color: '#3A2D12' }}>Pesan Produk</button>
              <button onClick={() => setTab('pesanan')} className="rounded-full py-3.5 text-sm font-bold" style={{ ...kartu, color: C.forest }}>Lihat Pesanan</button>
            </div>

            <div className="rounded-3xl p-5" style={kartu}>
              <h2 className="font-serif text-lg mb-2" style={{ color: C.forest }}>Pesanan terakhir</h2>
              {pesanan[0] ? (
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-sm" style={{ color: C.brown }}>#{pesanan[0].kode} · {pesanan[0].totalBotol} botol</p>
                    <p className="text-xs" style={{ color: C.muted }}>{tanggalID(pesanan[0].tanggal)} · {rp(pesanan[0].subtotal)}</p>
                  </div>
                  <Badge status={pesanan[0].status} />
                </div>
              ) : (
                <p className="text-sm" style={{ color: C.muted }}>Belum ada pesanan. Mulai dari tab Katalog.</p>
              )}
            </div>
          </>
        )}

        {/* ---------------- KATALOG ---------------- */}
        {tab === 'katalog' && (
          <>
            <h2 className="font-serif text-2xl" style={{ color: C.forest }}>Katalog Mitra</h2>
            <p className="text-[13.5px]" style={{ color: C.muted }}>
              Harga mitra, dengan harga jual anjuran dari pusat. Ketik langsung jumlahnya kalau pesan banyak.
            </p>
            {katalog.length === 0 ? (
              <div className="rounded-2xl p-6 text-center text-sm" style={kartu}>
                Katalog belum terisi. Jalankan <code>supabase/mitra_fase_a_schema.sql</code> lebih dulu.
              </div>
            ) : (
              <>
                <div className="flex gap-2">
                  {ukuranTersedia.map((u) => {
                    const contoh = katalog.find((p) => p.ukuran === u);
                    return (
                      <button key={u} onClick={() => setUkuran(u)} aria-pressed={ukuran === u}
                        className="flex-1 rounded-2xl py-3 text-[13.5px] font-bold"
                        style={ukuran === u ? { background: C.gold, color: '#3A2D12' } : { ...kartu, color: C.brown }}>
                        Botol {u} ml · {rp(contoh?.hargaMitra ?? 0)}
                      </button>
                    );
                  })}
                </div>

                <div className="rounded-3xl overflow-hidden" style={kartu}>
                  {katalog.filter((p) => p.ukuran === ukuran).map((p, i, arr) => (
                    <div key={p.id} className="flex items-center gap-3 p-3.5"
                      style={{ borderBottom: i < arr.length - 1 ? `1px solid ${C.taupe}44` : undefined }}>
                      <div className="shrink-0 grid place-items-center rounded-xl text-[10px] text-center"
                        style={{ width: 46, height: 58, background: `linear-gradient(160deg, ${C.sand}, #E2D5BD)`, color: C.muted }}>
                        {p.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={p.imageUrl} alt={p.rasa} className="w-full h-full object-cover rounded-xl" />
                        ) : <span>foto<br />menyusul</span>}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-[14.5px]" style={{ color: C.brown }}>{p.rasa}</p>
                        <p className="text-xs" style={{ color: C.muted }}>Modal {rp(p.hargaMitra)} · anjuran jual {rp(p.hargaAnjuran)}</p>
                        <p className="text-xs font-semibold" style={{ color: C.ok }}>Untung {rp(Math.max(0, p.hargaAnjuran - p.hargaMitra))}/botol</p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button onClick={() => setQty(p.id, (cart[p.id] || 0) - 1)} aria-label={`Kurangi ${p.rasa}`}
                          className="rounded-lg font-bold" style={{ width: 30, height: 32, background: C.ivory, border: `1px solid ${C.taupe}88`, color: C.forest }}>−</button>
                        <input type="number" min={0} inputMode="numeric" value={cart[p.id] || 0}
                          onChange={(e) => setQty(p.id, Number(e.target.value))} aria-label={`Jumlah ${p.rasa}`}
                          className="qty-mitra text-center font-bold rounded-lg py-1.5"
                          style={{ width: 52, background: '#fff', border: `1px solid ${C.taupe}88`, color: C.brown }} />
                        <button onClick={() => setQty(p.id, (cart[p.id] || 0) + 1)} aria-label={`Tambah ${p.rasa}`}
                          className="rounded-lg font-bold" style={{ width: 30, height: 32, background: C.ivory, border: `1px solid ${C.taupe}88`, color: C.forest }}>+</button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="sticky bottom-0 -mx-5 px-5 py-3" style={{ background: C.ivory, boxShadow: '0 -6px 16px rgba(23,63,50,.07)' }}>
                  <div className="max-w-2xl mx-auto flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-serif text-xl leading-tight" style={{ color: C.forest }}>{rp(subtotal)}</p>
                      <p className="text-xs whitespace-nowrap" style={{ color: C.muted }}>
                        {botol} botol ·{' '}
                        <span className="rounded-full px-2 py-0.5 text-[11px] font-bold"
                          style={kurangBotol === 0 ? { background: 'rgba(94,143,52,.17)', color: C.ok } : { background: C.sand, color: C.muted }}>
                          {kurangBotol === 0 ? '✓ minimum terpenuhi' : `min ${MIN_BOTOL_PER_PESANAN} · kurang ${kurangBotol}`}
                        </span>
                      </p>
                    </div>
                    <button onClick={() => setTab('keranjang')} className="shrink-0 rounded-full px-5 py-3 text-[13.5px] font-bold" style={{ background: C.forest, color: C.ivory }}>
                      Ke Keranjang
                    </button>
                  </div>
                </div>
              </>
            )}
          </>
        )}

        {/* ---------------- KERANJANG ---------------- */}
        {tab === 'keranjang' && (
          <>
            <h2 className="font-serif text-2xl" style={{ color: C.forest }}>Keranjang &amp; Checkout</h2>

            <div className="rounded-3xl p-4" style={kartu}>
              {isi.length === 0 ? (
                <p className="text-[13.5px]" style={{ color: C.muted }}>Keranjang masih kosong. Buka tab Katalog untuk memilih produk.</p>
              ) : isi.map((x) => (
                <div key={x.produk.id} className="flex justify-between gap-3 py-2 text-sm" style={{ color: C.brown }}>
                  <span>{x.produk.rasa} · {x.produk.ukuran} ml × {x.qty}</span>
                  <span>{rp(x.qty * x.produk.hargaMitra)}</span>
                </div>
              ))}
            </div>

            <div className="rounded-3xl p-4 space-y-3" style={kartu}>
              <div>
                <p className="text-xs font-semibold mb-1.5" style={{ color: C.muted }}>Metode penerimaan</p>
                <div className="grid grid-cols-2 gap-2">
                  {(['kirim', 'ambil'] as const).map((m) => (
                    <button key={m} onClick={() => setMetode(m)} aria-pressed={metode === m}
                      className="rounded-xl py-3 text-[13.5px] font-semibold"
                      style={metode === m ? { background: C.forest, color: C.ivory } : { background: '#fff', border: `1px solid ${C.taupe}88`, color: C.brown }}>
                      {m === 'kirim' ? 'Dikirim' : 'Ambil sendiri'}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1.5" style={{ color: C.muted }} htmlFor="tglTerima">Tanggal diterima</label>
                <input id="tglTerima" type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} className={inputCls} style={inputStyle} />
              </div>
              {metode === 'kirim' && (
                <div>
                  <label className="text-xs font-semibold block mb-1.5" style={{ color: C.muted }} htmlFor="alamatKirim">Alamat pengiriman</label>
                  <textarea id="alamatKirim" rows={2} value={alamat} onChange={(e) => setAlamat(e.target.value)}
                    placeholder="Jalan, nomor, kecamatan" className={inputCls} style={inputStyle} />
                </div>
              )}
              <div>
                <label className="text-xs font-semibold block mb-1.5" style={{ color: C.muted }} htmlFor="catatanPesanan">Catatan (opsional)</label>
                <input id="catatanPesanan" value={catatan} onChange={(e) => setCatatan(e.target.value)}
                  placeholder="mis. titip di pos satpam" className={inputCls} style={inputStyle} />
              </div>
            </div>

            <div className="rounded-3xl p-4" style={kartu}>
              <Baris label="Subtotal" nilai={rp(subtotal)} />
              <Baris label="Saldo belanja" nilai={rp(saldo)} />
              <div className="flex justify-between gap-3 pt-3 mt-1 font-bold" style={{ borderTop: `1px solid ${C.taupe}88`, color: C.brown }}>
                <span>{kurangSaldo > 0 ? 'Kekurangan saldo' : 'Saldo setelah pesanan'}</span>
                <span style={{ color: kurangSaldo > 0 ? C.warn : C.brown }}>{rp(kurangSaldo > 0 ? kurangSaldo : saldo - subtotal)}</span>
              </div>
              <div className="flex justify-between gap-3 pt-3 text-xs" style={{ color: C.muted }}>
                <span>Estimasi untung bila dijual di harga anjuran</span>
                <span className="font-bold" style={{ color: C.ok }}>{rp(untung)}</span>
              </div>

              {botol === 0 ? (
                <button onClick={() => setTab('katalog')} className="w-full rounded-full py-3.5 mt-4 text-sm font-bold" style={{ ...kartu, color: C.forest }}>Pilih Produk Dulu</button>
              ) : kurangBotol > 0 ? (
                <>
                  <Kotak tipe="err">Minimum pembelian <b>{MIN_BOTOL_PER_PESANAN} botol</b> per pesanan — kurang {kurangBotol} botol lagi. Di bawah itu belum dapat harga mitra.</Kotak>
                  <button onClick={() => setTab('katalog')} className="w-full rounded-full py-3.5 mt-3 text-sm font-bold" style={{ ...kartu, color: C.forest }}>Tambah Pesanan</button>
                </>
              ) : kurangSaldo > 0 ? (
                <>
                  <Kotak tipe="err">Saldo kurang <b>{rp(kurangSaldo)}</b>. Pesanan dibayar penuh dari saldo, jadi top up dulu sebelum lanjut.</Kotak>
                  <div className="grid grid-cols-2 gap-2 mt-3">
                    <button
                      onClick={() => { setTuNominal(Math.ceil(kurangSaldo / 50000) * 50000); setTab('saldo'); }}
                      className="rounded-full py-3.5 text-center text-sm font-bold" style={{ background: C.gold, color: '#3A2D12' }}>
                      Top Up {rp(Math.ceil(kurangSaldo / 50000) * 50000)}
                    </button>
                    <a href={waPesan(`Halo admin, saya ${nama} (mitra). Ada kendala top up saldo.`)}
                      target="_blank" rel="noopener noreferrer"
                      className="rounded-full py-3.5 text-center text-sm font-bold" style={{ ...kartu, color: C.forest }}>
                      Hubungi Admin
                    </a>
                  </div>
                </>
              ) : (
                <>
                  <Kotak tipe="ok">Saldo mencukupi. Setelah dikonfirmasi, {rp(subtotal)} langsung dipotong dari saldo dan pesanan masuk ke antrean admin.</Kotak>
                  <button onClick={kirimPesanan} disabled={!bolehKirim || kirim}
                    className="w-full rounded-full py-3.5 mt-3 text-sm font-bold disabled:opacity-50"
                    style={{ background: C.forest, color: C.ivory }}>
                    {kirim ? 'Menyimpan…' : 'Buat Pesanan'}
                  </button>
                  {metode === 'kirim' && !alamat.trim() && (
                    <p className="text-xs text-center mt-2" style={{ color: C.warn }}>Alamat pengiriman belum diisi.</p>
                  )}
                </>
              )}
            </div>
          </>
        )}

        {/* ---------------- PESANAN ---------------- */}
        {tab === 'pesanan' && (
          <>
            <h2 className="font-serif text-2xl" style={{ color: C.forest }}>Pesanan Saya</h2>
            <p className="text-[13.5px]" style={{ color: C.muted }}>Semua pesanan di sini sudah lunas — saldonya terpotong saat dibuat.</p>
            {pesanan.length === 0 ? (
              <div className="rounded-2xl p-6 text-center text-sm" style={{ ...kartu, color: C.muted }}>Belum ada pesanan.</div>
            ) : pesanan.map((p) => {
              const tahap = STATUS_PESANAN[p.status]?.tahap ?? 0;
              return (
                <div key={p.id} className="rounded-3xl p-4" style={kartu}>
                  <div className="flex justify-between gap-3 items-start">
                    <div className="min-w-0">
                      <p className="font-bold text-[14.5px]" style={{ color: C.brown }}>#{p.kode}</p>
                      <p className="text-[13.5px]" style={{ color: C.muted }}>{p.totalBotol} botol · {rp(p.subtotal)}</p>
                      <p className="text-xs" style={{ color: C.muted }}>
                        {tanggalID(p.tanggal)} · {p.metode === 'kirim' ? 'Dikirim' : 'Ambil sendiri'}
                        {p.tanggalTerima ? ` · ${tanggalID(p.tanggalTerima)}` : ''}
                      </p>
                    </div>
                    <Badge status={p.status} />
                  </div>

                  {p.status !== 'dibatalkan' && (
                    <>
                      <div className="flex gap-1.5 mt-3.5">
                        {TAHAP_PESANAN.map((_, i) => (
                          <div key={i} className="flex-1 rounded-full" style={{ height: 4, background: i + 1 <= tahap ? C.green : `${C.taupe}66` }} />
                        ))}
                      </div>
                      <div className="flex mt-1.5">
                        {TAHAP_PESANAN.map((t, i) => (
                          <span key={t} className="flex-1 text-[11px]"
                            style={{
                              color: i + 1 === tahap ? C.forest : C.muted,
                              fontWeight: i + 1 === tahap ? 700 : 400,
                              textAlign: i === 0 ? 'left' : i === TAHAP_PESANAN.length - 1 ? 'right' : 'center',
                            }}>{t}</span>
                        ))}
                      </div>
                    </>
                  )}

                  {p.items.length > 0 && (
                    <p className="text-xs mt-3" style={{ color: C.muted }}>
                      {p.items.map((i) => `${i.nama} ${i.ukuran} ml × ${i.qty}`).join(' · ')}
                    </p>
                  )}

                  {p.status === 'menunggu_konfirmasi' && (
                    <p className="text-xs mt-2.5" style={{ color: C.muted }}>
                      Sudah lunas dari saldo. Admin akan mengonfirmasi lalu menyiapkan pesanan.{' '}
                      <b style={{ color: C.brown }}>Pesanan yang saldonya sudah terpotong tidak bisa dibatalkan</b> — kecuali barang rusak, dengan bukti video.
                    </p>
                  )}
                  {p.status === 'dikirim' && (
                    <>
                      <p className="text-xs mt-2.5" style={{ color: C.muted }}>
                        {p.kurir ? `Dikirim lewat ${p.kurir}. ` : ''}Pesanan ditandai <b style={{ color: C.brown }}>Selesai</b> hanya setelah kamu menekan konfirmasi penerimaan.
                      </p>
                      <button onClick={() => konfirmasiTerima(p)} disabled={memproses === p.id}
                        className="w-full rounded-full py-3 mt-3 text-[13.5px] font-bold disabled:opacity-50"
                        style={{ background: C.forest, color: C.ivory }}>
                        {memproses === p.id ? 'Menyimpan…' : 'Konfirmasi Penerimaan'}
                      </button>
                    </>
                  )}
                  {p.status === 'selesai' && (() => {
                    const milik = klaim.filter((k) => k.pesananId === p.id);
                    const menunggu = milik.find((k) => k.status === 'menunggu');
                    const sisa = sisaHariKlaim(p.tglDiterima);
                    return (
                      <>
                        <p className="text-xs mt-2.5" style={{ color: C.muted }}>
                          Diterima {tanggalID(p.tglDiterima)} — penerimaan sudah kamu konfirmasi.
                        </p>

                        {milik.map((k) => (
                          <div key={k.id} className="rounded-2xl px-3.5 py-3 mt-2.5 text-xs"
                            style={{
                              background: k.status === 'disetujui' ? 'rgba(94,143,52,.12)' : k.status === 'ditolak' ? '#FBE7E3' : C.sand,
                              color: k.status === 'ditolak' ? '#9A3B28' : C.brown,
                            }}>
                            <b>Klaim {k.jumlahBotol} botol · {LABEL_KLAIM[k.status]}.</b>{' '}
                            {k.status === 'disetujui' && `Ganti rugi ${rp(k.nominalGanti)} sudah masuk ke saldomu.`}
                            {k.status === 'menunggu' && 'Bukti sudah tersimpan di sistem. Owner yang memutuskan.'}
                            {k.alasan ? ` ${k.alasan}` : ''}
                          </div>
                        ))}

                        {!menunggu && masihBisaKlaim(p.tglDiterima) && (
                          <>
                            <button onClick={() => bukaKlaim(p)}
                              className="w-full rounded-full py-3 mt-3 text-[13.5px] font-bold"
                              style={{ background: '#fff', border: `1px solid ${C.taupe}`, color: C.brown }}>
                              Laporkan Barang Rusak
                            </button>
                            <p className="text-[11px] mt-1.5 text-center" style={{ color: C.muted }}>
                              Sisa {sisa} hari dari batas {BATAS_KLAIM_HARI} hari sejak barang diterima.
                            </p>
                          </>
                        )}

                        {!menunggu && !masihBisaKlaim(p.tglDiterima) && milik.length === 0 && (
                          <p className="text-[11px] mt-2" style={{ color: C.muted }}>
                            Batas {BATAS_KLAIM_HARI} hari pelaporan barang rusak sudah lewat untuk pesanan ini.
                          </p>
                        )}
                      </>
                    );
                  })()}
                </div>
              );
            })}
          </>
        )}

        {/* ---------------- SALDO ---------------- */}
        {tab === 'saldo' && (
          <>
            <h2 className="font-serif text-2xl" style={{ color: C.forest }}>Buku Saldo</h2>
            <div className="rounded-3xl p-6" style={{ background: C.forest }}>
              <p className="text-[11px] tracking-[0.2em] uppercase" style={{ color: C.gold }}>Saldo saat ini</p>
              <p className="font-serif text-4xl font-bold mt-1" style={{ color: C.ivory }}>{rp(saldo)}</p>
              <p className="text-[13px] mt-2" style={{ color: '#F7F3E9D0' }}>Semua pesanan dibayar penuh dari saldo. Kalau kurang, top up dulu.</p>
            </div>
            {/* ---- Pengajuan top-up ---- */}
            <div className="rounded-3xl p-4 space-y-3" style={kartu}>
              <div>
                <h3 className="font-serif text-lg" style={{ color: C.forest }}>Top Up Saldo</h3>
                <p className="text-xs mt-0.5" style={{ color: C.muted }}>
                  Transfer dulu ke rekening atau QRIS Rengganis, lalu unggah buktinya di sini.
                  Admin memverifikasi maksimal {JANJI_VERIFIKASI_MENIT} menit.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {[200000, 500000, 1000000, 2000000].map((v) => (
                  <button key={v} onClick={() => setTuNominal(v)} aria-pressed={tuNominal === v}
                    className="rounded-full px-3.5 py-2 text-[13px] font-semibold"
                    style={tuNominal === v ? { background: C.forest, color: C.ivory } : { background: '#fff', border: `1px solid ${C.taupe}88`, color: C.forest }}>
                    {rp(v)}
                  </button>
                ))}
              </div>
              <input type="number" min={0} inputMode="numeric" value={tuNominal} aria-label="Nominal top up"
                onChange={(e) => setTuNominal(Math.max(0, Math.round(Number(e.target.value) || 0)))}
                className={`qty-mitra ${inputCls}`} style={inputStyle} />

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-semibold block mb-1.5" style={{ color: C.muted }} htmlFor="tuMetode">Transfer dari</label>
                  <select id="tuMetode" value={tuMetode} onChange={(e) => setTuMetode(e.target.value)} className={inputCls} style={inputStyle}>
                    {METODE_TOPUP.map((m) => <option key={m}>{m}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold block mb-1.5" style={{ color: C.muted }} htmlFor="tuTgl">Tanggal transfer</label>
                  <input id="tuTgl" type="date" value={tuTanggal} onChange={(e) => setTuTanggal(e.target.value)} className={inputCls} style={inputStyle} />
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold mb-1.5" style={{ color: C.muted }}>
                  Bukti transfer <span style={{ color: C.warn }}>(wajib)</span>
                </p>
                <label className="block w-full text-center rounded-2xl py-5 px-4 text-[13.5px] font-semibold cursor-pointer"
                  style={tuBukti
                    ? { border: `1.5px solid ${C.green}`, background: 'rgba(73,107,78,.08)', color: C.forest }
                    : { border: `1.5px dashed ${C.taupe}`, background: '#fff', color: C.forest }}>
                  {tuProses === 'unggah' ? 'Memproses gambar…' : tuBukti ? `✓ ${tuBukti.nama}` : '＋ Pilih foto / tangkapan layar bukti'}
                  <input type="file" accept="image/*" className="hidden"
                    onChange={async (e) => { const f = e.target.files?.[0]; if (f) await pilihBukti(f); e.target.value = ''; }} />
                </label>
                {tuBukti && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={tuBukti.dataUrl} alt="Pratinjau bukti transfer" className="mt-2.5 w-full max-h-56 object-contain rounded-xl"
                    style={{ border: `1px solid ${C.taupe}66`, background: '#fff' }} />
                )}
              </div>

              <div>
                <label className="text-xs font-semibold block mb-1.5" style={{ color: C.muted }} htmlFor="tuCatatan">Catatan untuk admin (opsional)</label>
                <input id="tuCatatan" value={tuCatatan} onChange={(e) => setTuCatatan(e.target.value)}
                  placeholder="mis. transfer dari rekening suami" className={inputCls} style={inputStyle} />
              </div>

              {tuErr && <Kotak tipe="err">{tuErr}</Kotak>}

              <button onClick={ajukanTopup} disabled={tuProses !== ''}
                className="w-full rounded-full py-3.5 text-sm font-bold disabled:opacity-50"
                style={{ background: C.gold, color: '#3A2D12' }}>
                {tuProses === 'kirim' ? 'Mengirim…' : 'Kirim Konfirmasi Top Up'}
              </button>
              <p className="text-xs text-center" style={{ color: C.muted }}>
                Bukti tersimpan di sistem, jadi tidak hilang kalau chat WhatsApp gagal terkirim.
              </p>
              <a href={waPesan(`Halo admin, saya ${nama} (mitra). Ada kendala top up saldo.`)} target="_blank" rel="noopener noreferrer"
                className="block rounded-full py-3 text-center text-[13px] font-bold" style={{ background: C.ivory, border: `1px solid ${C.taupe}88`, color: C.muted }}>
                Ada kendala top up? Hubungi Admin
              </a>
            </div>

            {topup.length > 0 && (
              <div className="rounded-3xl overflow-hidden" style={kartu}>
                <p className="px-4 py-3 text-xs font-bold uppercase tracking-wider" style={{ background: C.sand, color: C.muted }}>
                  Pengajuan top-up
                </p>
                {topup.slice(0, 6).map((t, i) => (
                  <div key={t.id} className="px-4 py-3 flex justify-between gap-3"
                    style={{ borderBottom: i < Math.min(topup.length, 6) - 1 ? `1px solid ${C.taupe}44` : undefined }}>
                    <div className="min-w-0">
                      <p className="text-sm" style={{ color: C.brown }}>{rp(t.nominal)} · {t.metode}</p>
                      <p className="text-xs" style={{ color: C.muted }}>
                        {tanggalID(t.dibuatPada.slice(0, 10))}
                        {t.status === 'menunggu' && ` · menunggu verifikasi, maks. ${JANJI_VERIFIKASI_MENIT} menit`}
                        {t.status === 'ditolak' && t.alasanTolak && ` · ditolak: ${t.alasanTolak}`}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold h-fit"
                      style={t.status === 'terverifikasi' ? { background: 'rgba(94,143,52,.17)', color: C.ok }
                        : t.status === 'ditolak' ? { background: '#FBE9E3', color: '#8A3F10' }
                        : { background: '#FDF0D8', color: C.warn }}>
                      {t.status === 'terverifikasi' ? 'Masuk' : t.status === 'ditolak' ? 'Ditolak' : 'Menunggu'}
                    </span>
                  </div>
                ))}
              </div>
            )}
            <div className="rounded-3xl overflow-hidden" style={kartu}>
              {mutasi.length === 0 ? (
                <p className="p-6 text-center text-sm" style={{ color: C.muted }}>Belum ada mutasi saldo.</p>
              ) : mutasi.map((m, i) => (
                <div key={m.id} className="flex justify-between gap-3 px-4 py-3"
                  style={{ borderBottom: i < mutasi.length - 1 ? `1px solid ${C.taupe}44` : undefined, opacity: m.status === 'verified' ? 1 : 0.72 }}>
                  <div className="min-w-0">
                    <p className="text-sm" style={{ color: C.brown }}>{m.keterangan}</p>
                    <p className="text-xs" style={{ color: C.muted }}>
                      {tanggalID(m.tanggal)}
                      {m.status === 'pending' && ` · tertahan · dicek admin maks. ${JANJI_VERIFIKASI_MENIT} menit`}
                      {m.status === 'ditolak' && ' · ditolak'}
                    </p>
                  </div>
                  <span className="font-bold shrink-0" style={{ color: m.status !== 'verified' ? C.muted : m.nominal > 0 ? C.ok : C.warn }}>
                    {m.nominal > 0 ? '+' : '−'}{rp(Math.abs(m.nominal))}
                  </span>
                </div>
              ))}
            </div>
            <p className="text-xs" style={{ color: C.muted }}>
              Setiap perubahan saldo tercatat sebagai mutasi, sehingga selalu bisa ditelusuri. Top-up yang belum dicek admin
              ditandai <i>tertahan</i> dan belum menambah saldo. Cashback dari pesanan event juga masuk ke sini.
            </p>
          </>
        )}

        {/* ---------------- KASIR (MINI POS) ---------------- */}
        {tab === 'kasir' && kasirTab}

        {/* ---------------- MATERI & ALAT JUALAN ---------------- */}
        {tab === 'materi' && materiTab}

        {/* ---------------- TARGET ---------------- */}
        {tab === 'target' && targetTab}
      </div>

      {/* ---------------- FORM KLAIM BARANG RUSAK ---------------- */}
      {klFor && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          style={{ background: 'rgba(23,63,50,.55)' }} role="dialog" aria-modal="true" aria-label="Laporkan barang rusak">
          <div className="w-full sm:max-w-md max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl p-5"
            style={{ background: C.ivory }}>
            <div className="flex items-start justify-between gap-3 mb-1">
              <h3 className="font-serif text-xl" style={{ color: C.forest }}>Laporkan Barang Rusak</h3>
              <button onClick={() => setKlFor(null)} aria-label="Tutup"
                className="shrink-0 rounded-full w-8 h-8 text-lg leading-none"
                style={{ background: '#fff', border: `1px solid ${C.taupe}88`, color: C.brown }}>×</button>
            </div>
            <p className="text-xs mb-4" style={{ color: C.muted }}>
              Pesanan {klFor.kode} · {klFor.totalBotol} botol · diterima {tanggalID(klFor.tglDiterima)}.
              Ini satu-satunya jalan mengembalikan nilai pesanan yang saldonya sudah terpotong,
              jadi buktinya harus jelas.
            </p>

            {klFor.items.length > 1 && (
              <>
                <label className="text-xs font-semibold block mb-1.5" style={{ color: C.muted }} htmlFor="klProduk">
                  Rasa dan ukuran apa yang rusak?
                </label>
                <select id="klProduk" value={klProduk}
                  onChange={(e) => { setKlProduk(e.target.value); setKlBotol(1); }}
                  className={`${inputCls} mb-3`} style={inputStyle}>
                  <option value="">— pilih dari pesanan ini —</option>
                  {klFor.items.map((i) => (
                    <option key={`${i.nama}|${i.ukuran}`} value={`${i.nama}|${i.ukuran}`}>
                      {i.nama} {i.ukuran} ml ({i.qty} botol)
                    </option>
                  ))}
                </select>
              </>
            )}

            <label className="text-xs font-semibold block mb-1.5" style={{ color: C.muted }} htmlFor="klBotol">
              Berapa botol yang rusak?
              {klProduk && (
                <span style={{ color: C.taupe }}> — maksimal {maksKlaim(klFor, klProduk)}</span>
              )}
            </label>
            <input id="klBotol" type="number" inputMode="numeric" min={1}
              max={maksKlaim(klFor, klProduk)}
              value={klBotol} onChange={(e) => setKlBotol(Math.max(0, Number(e.target.value) || 0))}
              className={`${inputCls} qty-mitra mb-3`} style={inputStyle} />

            <label className="text-xs font-semibold block mb-1.5" style={{ color: C.muted }} htmlFor="klDesk">
              Rusaknya seperti apa?
            </label>
            <textarea id="klDesk" rows={3} value={klDeskripsi} onChange={(e) => setKlDeskripsi(e.target.value)}
              placeholder="mis. 4 botol 250ml bocor di tutupnya, isinya tumpah di dalam kardus"
              className={`${inputCls} mb-3`} style={inputStyle} />

            <p className="text-xs font-semibold mb-1.5" style={{ color: C.muted }}>
              Bukti video <span style={{ color: C.warn }}>(wajib)</span>
            </p>
            <label className="block rounded-2xl px-4 py-5 text-center text-sm font-semibold cursor-pointer"
              style={{ border: `1.5px dashed ${C.taupe}`, color: C.forest, background: '#fff' }}>
              {klBerkas ? `Terpilih: ${klBerkas.file.name}` : '+ Rekam atau pilih video / foto'}
              <input type="file" accept="video/*,image/*" capture="environment" className="hidden"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) pilihBerkasKlaim(f); e.target.value = ''; }} />
            </label>

            {klBerkas && (
              <p className="text-[11px] mt-2" style={{ color: C.ok }}>
                Waktu rekam terbaca: {new Date(klBerkas.waktu as string).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}
                {' · '}{(klBerkas.file.size / 1048576).toFixed(1)} MB
              </p>
            )}

            <p className="text-[11px] mt-2" style={{ color: C.muted }}>
              Rekam langsung dari kamera. Video yang kamu unduh ulang dari chat kehilangan waktu
              rekamnya, dan bukti tanpa waktu rekam tidak bisa diterima. Maksimal {BATAS_UNGGAH_MB} MB —
              10–15 detik sudah cukup.
            </p>

            {klErr && <Kotak tipe="err">{klErr}</Kotak>}

            <button onClick={kirimKlaim} disabled={klProses === 'kirim'}
              className="w-full rounded-full py-3.5 mt-4 text-sm font-bold disabled:opacity-50"
              style={{ background: C.gold, color: C.forest }}>
              {klProses === 'kirim' ? 'Mengunggah bukti…' : 'Kirim Klaim'}
            </button>
            <p className="text-[11px] mt-2 text-center" style={{ color: C.muted }}>
              Keputusan ada di owner. Bila disetujui, ganti ruginya masuk sebagai saldo dan
              stok di Kasir berkurang sendiri — kamu tidak perlu mencatatnya lagi.
            </p>
          </div>
        </div>
      )}
    </main>
  );
}

function Badge({ status }: { status: string }) {
  const s = badgeStyle[status] ?? badgeStyle.menunggu_konfirmasi;
  const label = STATUS_PESANAN[status as keyof typeof STATUS_PESANAN]?.label ?? status;
  return (
    <span className="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold whitespace-nowrap" style={{ background: s.bg, color: s.fg }}>
      {label}
    </span>
  );
}

function Baris({ label, nilai }: { label: string; nilai: string }) {
  return (
    <div className="flex justify-between gap-3 py-2 text-sm">
      <span style={{ color: C.muted }}>{label}</span>
      <span style={{ color: C.brown }}>{nilai}</span>
    </div>
  );
}

function Kotak({ tipe, children }: { tipe: 'ok' | 'err'; children: ReactNode }) {
  return (
    <div className="rounded-xl px-3 py-2.5 text-[12.5px] mt-3" style={tipe === 'ok'
      ? { background: 'rgba(94,143,52,.12)', border: '1px solid rgba(94,143,52,.4)', color: '#2F4A18' }
      : { background: '#FBE9E3', border: '1px solid rgba(168,87,22,.45)', color: '#8A3F10' }}>
      {children}
    </div>
  );
}
