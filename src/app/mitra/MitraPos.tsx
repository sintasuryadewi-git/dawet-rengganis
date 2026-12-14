'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { BarisStok, Penjualan, Koreksi } from '@/lib/mitra-pos';
import { hitungLaba } from '@/lib/mitra-pos';
import { generateNotaMitra } from '@/lib/generateNotaMitra';
import {
  rp, tanggalID, hariIniWIB,
  MASA_SIMPAN_IDEAL_HARI, MASA_SIMPAN_MAKS_HARI,
} from '@/lib/mitra-bisnis';

const C = {
  forest: '#173F32', green: '#496B4E', ivory: '#F7F3E9', cream: '#FFFDF7',
  gold: '#C5A66B', brown: '#382E25', taupe: '#B5A58F', muted: '#6F6354',
  sand: '#EFE6D5', ok: '#4a7329', warn: '#A85716', merah: '#9A3B28',
};

type Sub = 'stok' | 'catat' | 'laba';
type Props = {
  nama: string; noHp: string; kota: string | null;
  stok: BarisStok[]; penjualan: Penjualan[]; koreksi: Koreksi[];
};

const kartu = { background: C.cream, border: `1px solid ${C.taupe}66` };
const inputCls = 'w-full rounded-xl px-4 py-3 text-sm outline-none';
const inputStyle = { background: '#fff', border: `1px solid ${C.taupe}88`, color: C.brown };

/** Rentang tanggal WIB untuk tiga pilihan periode laba. */
function rentang(p: 'hari' | '7hari' | 'bulan'): { dari: string; sampai: string } {
  const sampai = hariIniWIB();
  if (p === 'hari') return { dari: sampai, sampai };
  if (p === 'bulan') return { dari: sampai.slice(0, 8) + '01', sampai };
  const d = new Date(Date.parse(sampai + 'T00:00:00Z') - 6 * 86_400_000);
  return { dari: d.toISOString().slice(0, 10), sampai };
}

export default function MitraPos({ nama, noHp, kota, stok, penjualan, koreksi }: Props) {
  const router = useRouter();
  const [sub, setSub] = useState<Sub>('stok');
  const [jumlah, setJumlah] = useState<Record<string, number>>({});
  const [harga, setHarga] = useState<Record<string, number>>({});
  const [tanggal, setTanggal] = useState(hariIniWIB());
  const [pelanggan, setPelanggan] = useState('');
  const [catatan, setCatatan] = useState('');
  const [periode, setPeriode] = useState<'hari' | '7hari' | 'bulan'>('bulan');
  const [sibuk, setSibuk] = useState('');
  const [pesan, setPesan] = useState<{ tipe: 'ok' | 'err'; teks: string } | null>(null);
  const [korFor, setKorFor] = useState<BarisStok | null>(null);
  const [korQty, setKorQty] = useState(1);
  const [korTipe, setKorTipe] = useState('rusak');
  const [korCatatan, setKorCatatan] = useState('');

  const r = rentang(periode);
  const laba = useMemo(() => hitungLaba(penjualan, r.dari, r.sampai), [penjualan, r.dari, r.sampai]);
  const labaBulan = useMemo(() => {
    const b = rentang('bulan');
    return hitungLaba(penjualan, b.dari, b.sampai);
  }, [penjualan]);

  const sisaTotal = stok.reduce((a, s) => a + Math.max(s.sisa, 0), 0);
  const modalDiam = stok.reduce((a, s) => a + s.nilaiModal, 0);
  const totalLewat = stok.reduce((a, s) => a + s.lewat, 0);
  const totalSegera = stok.reduce((a, s) => a + s.segera, 0);
  // Botol yang sudah lewat masa simpan tetap terhitung modal, padahal
  // uangnya sudah tidak bisa kembali. Dipisahkan supaya angkanya jujur.
  const modalHangus = stok.reduce((a, s) => a + s.lewat * s.hargaMitra, 0);

  const keranjang = stok
    .filter((s) => (jumlah[s.nama + s.ukuran] || 0) > 0)
    .map((s) => ({
      baris: s,
      qty: jumlah[s.nama + s.ukuran] || 0,
      hargaJual: harga[s.nama + s.ukuran] ?? s.hargaAnjuran,
    }));
  const omzetDraf = keranjang.reduce((a, k) => a + k.qty * k.hargaJual, 0);
  const hppDraf = keranjang.reduce((a, k) => a + k.qty * k.baris.hargaMitra, 0);
  const lebihStok = keranjang.filter((k) => k.qty > k.baris.sisa);

  async function simpan() {
    setPesan(null);
    if (keranjang.length === 0) { setPesan({ tipe: 'err', teks: 'Belum ada botol yang diisi jumlahnya.' }); return; }
    if (lebihStok.length) {
      const s = lebihStok[0];
      setPesan({ tipe: 'err', teks: `Stok ${s.baris.nama} ${s.baris.ukuran} ml tinggal ${s.baris.sisa} botol.` });
      return;
    }
    setSibuk('simpan');
    try {
      const res = await fetch('/api/mitra/pos/penjualan', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tanggal, pelanggan, catatan,
          items: keranjang.map((k) => ({
            produkId: k.baris.produkId, qty: k.qty, hargaJual: k.hargaJual,
          })),
        }),
      });
      const json = await res.json();
      if (!json.success) { setPesan({ tipe: 'err', teks: json.error || 'Penjualan gagal disimpan.' }); return; }
      setJumlah({}); setPelanggan(''); setCatatan('');
      setPesan({
        tipe: 'ok',
        teks: `Tercatat ${json.kode}. Omzet ${rp(json.omzet)}, laba kotor ${rp(json.laba)}. Notanya bisa diunduh dari daftar di bawah.`,
      });
      router.refresh();
    } catch {
      setPesan({ tipe: 'err', teks: 'Gagal menghubungi server.' });
    } finally { setSibuk(''); }
  }

  async function hapus(p: Penjualan) {
    if (!confirm(`Hapus catatan ${p.kode} (${rp(p.omzet)})?\n\nStok ${p.totalBotol} botol akan kembali dengan sendirinya.`)) return;
    setSibuk(p.id);
    try {
      const res = await fetch(`/api/mitra/pos/penjualan?id=${encodeURIComponent(p.id)}`, { method: 'DELETE' });
      const json = await res.json();
      if (!json.success) { setPesan({ tipe: 'err', teks: json.error || 'Gagal menghapus.' }); return; }
      setPesan({ tipe: 'ok', teks: `${p.kode} dihapus. Stoknya sudah kembali.` });
      router.refresh();
    } catch {
      setPesan({ tipe: 'err', teks: 'Gagal menghubungi server.' });
    } finally { setSibuk(''); }
  }

  async function simpanKoreksi() {
    if (!korFor || !korQty) return;
    setSibuk('koreksi');
    try {
      const res = await fetch('/api/mitra/pos/koreksi', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nama: korFor.nama, ukuran: korFor.ukuran,
          qty: korTipe === 'opname' ? korQty : -Math.abs(korQty),
          tipe: korTipe, catatan: korCatatan,
        }),
      });
      const json = await res.json();
      if (!json.success) { setPesan({ tipe: 'err', teks: json.error || 'Koreksi gagal disimpan.' }); return; }
      setKorFor(null); setKorQty(1); setKorCatatan('');
      setPesan({ tipe: 'ok', teks: 'Koreksi stok tersimpan.' });
      router.refresh();
    } catch {
      setPesan({ tipe: 'err', teks: 'Gagal menghubungi server.' });
    } finally { setSibuk(''); }
  }

  return (
    <>
      <h2 className="font-serif text-2xl" style={{ color: C.forest }}>Kasir Saya</h2>
      <p className="text-xs mb-3" style={{ color: C.muted }}>
        Stok masuk sendiri dari pesanan yang sudah kamu konfirmasi diterima — tidak ada
        input stok manual, supaya angkanya tidak bisa meleset dari pesanan.
      </p>

      {pesan && (
        <div className="rounded-xl px-3.5 py-3 text-[12.5px] mb-3" style={pesan.tipe === 'ok'
          ? { background: 'rgba(94,143,52,.12)', border: '1px solid rgba(94,143,52,.4)', color: '#2F4A18' }
          : { background: '#FBE9E3', border: `1px solid ${C.warn}73`, color: '#8A3F10' }}>
          {pesan.teks}
        </div>
      )}

      <div className="rounded-3xl p-5 mb-4" style={{ background: C.forest }}>
        <p className="text-[11px] tracking-[0.2em] uppercase" style={{ color: C.gold }}>Laba kotor bulan ini</p>
        <p className="font-serif text-3xl mt-1" style={{ color: C.ivory }}>{rp(labaBulan.laba)}</p>
        <div className="grid grid-cols-3 gap-2 mt-4">
          {[
            [rp(labaBulan.omzet), 'Omzet'],
            [String(labaBulan.botol), 'Botol terjual'],
            [String(sisaTotal), totalLewat > 0 ? `Sisa stok · ${totalLewat} lewat` : 'Sisa stok'],
          ].map(([b, s]) => (
            <div key={s} className="rounded-xl px-2.5 py-2" style={{ background: 'rgba(255,255,255,.08)' }}>
              <p className="text-[13px] font-bold" style={{ color: C.ivory }}>{b}</p>
              <p className="text-[10px]" style={{ color: C.taupe }}>{s}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="flex gap-2 mb-4">
        {([['stok', 'Stok'], ['catat', 'Catat Jualan'], ['laba', 'Laba']] as const).map(([id, l]) => (
          <button key={id} onClick={() => { setSub(id as Sub); setPesan(null); }}
            className="flex-1 rounded-full py-2.5 text-[13px] font-bold"
            style={sub === id ? { background: C.forest, color: C.ivory } : { ...kartu, color: C.muted }}>
            {l}
          </button>
        ))}
      </div>

      {/* ---------------- STOK ---------------- */}
      {sub === 'stok' && (
        <>
          <div className="rounded-2xl px-4 py-3 mb-3" style={{ background: C.sand }}>
            <p className="text-[12.5px]" style={{ color: C.brown }}>
              <b>Modal yang sedang diam: {rp(modalDiam)}</b> — nilai {sisaTotal} botol sisa
              dihitung dengan harga mitra yang kamu bayar.
            </p>
            {modalHangus > 0 && (
              <p className="text-[12.5px] mt-1.5" style={{ color: C.merah }}>
                Dari jumlah itu, <b>{rp(modalHangus)}</b> ada di botol yang sudah lewat masa
                simpan — uangnya sudah tidak bisa kembali lewat penjualan.
              </p>
            )}
          </div>

          {stok.length === 0 && (
            <div className="rounded-2xl px-4 py-6 text-center text-sm" style={kartu}>
              <p style={{ color: C.muted }}>
                Belum ada stok. Botol masuk ke sini setelah kamu menekan Konfirmasi Penerimaan
                pada pesanan di tab Pesanan.
              </p>
            </div>
          )}

          {stok.map((s) => {
            const menipis = s.sisa > 0 && s.sisa <= 5;
            return (
              <div key={s.nama + s.ukuran} className="rounded-2xl px-4 py-3.5 mb-2.5" style={kartu}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[15px] font-bold" style={{ color: C.forest }}>
                      {s.nama} <span style={{ color: C.muted }}>{s.ukuran} ml</span>
                    </p>
                    <p className="text-[11.5px] mt-0.5" style={{ color: C.muted }}>
                      Masuk {s.masuk} · terjual {s.terjual}
                      {s.koreksi !== 0 ? ` · koreksi ${s.koreksi > 0 ? '+' : ''}${s.koreksi}` : ''}
                    </p>
                    <p className="text-[11.5px]" style={{ color: C.muted }}>
                      Modal {rp(s.nilaiModal)} · anjuran jual {rp(s.hargaAnjuran)}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-serif text-2xl" style={{ color: s.sisa < 0 ? C.merah : C.forest }}>{s.sisa}</p>
                    <p className="text-[10px]" style={{ color: C.muted }}>botol</p>
                  </div>
                </div>
                {s.lewat > 0 && (
                  <p className="text-[11.5px] mt-2 rounded-xl px-3 py-2"
                    style={{ background: '#FBE9E3', color: C.merah }}>
                    <b>{s.lewat} botol sudah lewat {MASA_SIMPAN_MAKS_HARI} hari</b> sejak
                    diterima — sebaiknya tidak dijual lagi. Catat sebagai koreksi &ldquo;lewat
                    masa simpan&rdquo; supaya stok dan labamu tetap jujur.
                  </p>
                )}
                {s.segera > 0 && (
                  <p className="text-[11.5px] mt-2 rounded-xl px-3 py-2"
                    style={{ background: 'rgba(197,166,107,.18)', color: '#7A5B1E' }}>
                    <b>{s.segera} botol sudah {MASA_SIMPAN_IDEAL_HARI} hari atau lebih</b> —
                    habiskan duluan sebelum yang baru.
                  </p>
                )}
                {s.batch.length > 1 && (
                  <p className="text-[11px] mt-2" style={{ color: C.muted }}>
                    {s.batch.map((b) => `${b.qty} botol umur ${b.umur} hari`).join(' \u00b7 ')}
                  </p>
                )}
                {menipis && s.lewat === 0 && (
                  <p className="text-[11.5px] mt-2" style={{ color: C.warn }}>
                    Tinggal {s.sisa} botol — saatnya pesan lagi sebelum kehabisan.
                  </p>
                )}
                {s.sisa < 0 && (
                  <p className="text-[11.5px] mt-2" style={{ color: C.merah }}>
                    Minus berarti ada penjualan yang tercatat lebih banyak daripada botol yang
                    masuk. Periksa catatan jualannya, atau betulkan lewat hitung ulang.
                  </p>
                )}
                <button onClick={() => { setKorFor(s); setKorQty(1); setKorTipe('rusak'); setKorCatatan(''); }}
                  className="w-full rounded-full py-2.5 mt-3 text-[12.5px] font-semibold"
                  style={{ background: '#fff', border: `1px solid ${C.taupe}88`, color: C.brown }}>
                  Botol pecah, kedaluwarsa, atau hitung ulang
                </button>
              </div>
            );
          })}

          <div className="rounded-2xl px-4 py-3 mt-3" style={{ background: C.sand }}>
            <p className="text-[12px]" style={{ color: C.brown }}>
              <b>Masa simpan {MASA_SIMPAN_IDEAL_HARI}&ndash;{MASA_SIMPAN_MAKS_HARI} hari</b> sejak
              barang diterima. Botol yang datang duluan dianggap terjual duluan, jadi umur yang
              tampil di tiap kumpulan adalah umur botol yang benar-benar masih di tanganmu.
            </p>
            {(totalSegera > 0 || totalLewat > 0) && (
              <p className="text-[12px] mt-2" style={{ color: C.brown }}>
                Sekarang: {totalSegera > 0 ? `${totalSegera} botol perlu segera habis` : 'tidak ada yang mendesak'}
                {totalLewat > 0 ? `, dan ${totalLewat} botol sudah lewat batas` : ''}.
              </p>
            )}
          </div>

          {koreksi.length > 0 && (
            <>
              <p className="text-[11px] font-bold uppercase tracking-wider mt-5 mb-2" style={{ color: C.muted }}>
                Koreksi terakhir
              </p>
              {koreksi.slice(0, 8).map((k) => (
                <div key={k.id} className="flex justify-between gap-3 py-2 text-[12.5px]"
                  style={{ borderBottom: `1px solid ${C.taupe}33` }}>
                  <span style={{ color: C.brown }}>
                    {k.nama} {k.ukuran} ml · {k.tipe}
                    {k.catatan ? ` — ${k.catatan}` : ''}
                  </span>
                  <span className="shrink-0" style={{ color: k.qty < 0 ? C.merah : C.ok }}>
                    {k.qty > 0 ? '+' : ''}{k.qty}
                  </span>
                </div>
              ))}
            </>
          )}
        </>
      )}

      {/* ---------------- CATAT PENJUALAN ---------------- */}
      {sub === 'catat' && (
        <>
          <p className="text-[12.5px] mb-3" style={{ color: C.muted }}>
            Cukup catat sekali setiap selesai jualan. Harga pokok dihitung sendiri dari harga
            mitra yang kamu bayar, jadi kamu tidak perlu mengisinya.
          </p>

          {stok.filter((s) => s.sisa > 0).length === 0 && (
            <div className="rounded-2xl px-4 py-6 text-center text-sm" style={kartu}>
              <p style={{ color: C.muted }}>Belum ada stok yang bisa dijual.</p>
            </div>
          )}

          {stok.filter((s) => s.sisa > 0).map((s) => {
            const k = s.nama + s.ukuran;
            const q = jumlah[k] || 0;
            const h = harga[k] ?? s.hargaAnjuran;
            return (
              <div key={k} className="rounded-2xl px-4 py-3.5 mb-2.5" style={kartu}>
                <div className="flex items-baseline justify-between gap-3 mb-2">
                  <p className="text-[14.5px] font-bold" style={{ color: C.forest }}>
                    {s.nama} <span style={{ color: C.muted }}>{s.ukuran} ml</span>
                  </p>
                  <p className="text-[11.5px]" style={{ color: q > s.sisa ? C.merah : C.muted }}>
                    sisa {s.sisa}
                  </p>
                </div>
                <div className="flex gap-2">
                  <div className="flex-1">
                    <label className="text-[11px] block mb-1" style={{ color: C.muted }}
                      htmlFor={`qty-${k}`}>Jumlah botol</label>
                    <input id={`qty-${k}`} type="number" inputMode="numeric" min={0} max={s.sisa}
                      value={q || ''} placeholder="0"
                      onChange={(e) => setJumlah((x) => ({ ...x, [k]: Math.max(0, Number(e.target.value) || 0) }))}
                      className={`${inputCls} qty-mitra`} style={inputStyle} />
                  </div>
                  <div className="flex-1">
                    <label className="text-[11px] block mb-1" style={{ color: C.muted }}
                      htmlFor={`hrg-${k}`}>Harga jual / botol</label>
                    <input id={`hrg-${k}`} type="number" inputMode="numeric" min={0} step={500}
                      value={h}
                      onChange={(e) => setHarga((x) => ({ ...x, [k]: Math.max(0, Number(e.target.value) || 0) }))}
                      className={`${inputCls} qty-mitra`} style={inputStyle} />
                  </div>
                </div>
                {q > 0 && (
                  <p className="text-[11.5px] mt-2" style={{ color: h < s.hargaMitra ? C.merah : C.muted }}>
                    {h < s.hargaMitra
                      ? `Harga ini di bawah modalmu (${rp(s.hargaMitra)}) — rugi ${rp((s.hargaMitra - h) * q)}.`
                      : `${q} botol → ${rp(q * h)}, laba kotor ${rp(q * (h - s.hargaMitra))}.`}
                  </p>
                )}
              </div>
            );
          })}

          <div className="rounded-2xl px-4 py-4 mt-3" style={kartu}>
            <label className="text-[11px] block mb-1" style={{ color: C.muted }} htmlFor="tglJual">Tanggal</label>
            <input id="tglJual" type="date" value={tanggal} max={hariIniWIB()}
              onChange={(e) => setTanggal(e.target.value)}
              className={`${inputCls} mb-3`} style={inputStyle} />

            <label className="text-[11px] block mb-1" style={{ color: C.muted }} htmlFor="plg">
              Nama pelanggan (opsional, dipakai di nota)
            </label>
            <input id="plg" value={pelanggan} onChange={(e) => setPelanggan(e.target.value)}
              placeholder="mis. Bu Rina" className={`${inputCls} mb-3`} style={inputStyle} />

            <label className="text-[11px] block mb-1" style={{ color: C.muted }} htmlFor="ctn">Catatan (opsional)</label>
            <input id="ctn" value={catatan} onChange={(e) => setCatatan(e.target.value)}
              placeholder="mis. pesanan arisan RT 03" className={inputCls} style={inputStyle} />

            {keranjang.length > 0 && (
              <div className="rounded-xl px-3.5 py-3 mt-3" style={{ background: C.sand }}>
                <div className="flex justify-between text-[13px]" style={{ color: C.brown }}>
                  <span>Omzet</span><b>{rp(omzetDraf)}</b>
                </div>
                <div className="flex justify-between text-[13px]" style={{ color: C.muted }}>
                  <span>Harga pokok</span><span>{rp(hppDraf)}</span>
                </div>
                <div className="flex justify-between text-[14px] mt-1 pt-1.5"
                  style={{ color: C.forest, borderTop: `1px solid ${C.taupe}66` }}>
                  <b>Laba kotor</b><b>{rp(omzetDraf - hppDraf)}</b>
                </div>
              </div>
            )}

            <button onClick={simpan} disabled={sibuk === 'simpan' || keranjang.length === 0}
              className="w-full rounded-full py-3.5 mt-3 text-sm font-bold disabled:opacity-50"
              style={{ background: C.gold, color: C.forest }}>
              {sibuk === 'simpan' ? 'Menyimpan…' : 'Simpan Penjualan'}
            </button>
          </div>

          {penjualan.length > 0 && (
            <>
              <p className="text-[11px] font-bold uppercase tracking-wider mt-6 mb-2" style={{ color: C.muted }}>
                Penjualan terakhir
              </p>
              <p className="text-[11.5px] mb-2" style={{ color: C.muted }}>
                Nota pelanggan terbit dari catatan ini — tidak perlu mengetik ulang barangnya.
                Harga pokokmu tidak ikut tercetak.
              </p>
              {penjualan.slice(0, 15).map((p) => (
                <div key={p.id} className="rounded-2xl px-4 py-3.5 mb-2.5" style={kartu}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[14px] font-bold" style={{ color: C.forest }}>
                        {rp(p.omzet)} <span className="text-[12px]" style={{ color: C.muted }}>· {p.kode}</span>
                      </p>
                      <p className="text-[11.5px]" style={{ color: C.muted }}>
                        {tanggalID(p.tanggal)} · {p.totalBotol} botol
                        {p.pelanggan ? ` · ${p.pelanggan}` : ''}
                      </p>
                      <p className="text-[11.5px]" style={{ color: C.ok }}>Laba kotor {rp(p.laba)}</p>
                    </div>
                  </div>
                  {p.items.length > 0 && (
                    <p className="text-[11.5px] mt-1.5" style={{ color: C.muted }}>
                      {p.items.map((i) => `${i.nama} ${i.ukuran} ml × ${i.qty}`).join(' · ')}
                    </p>
                  )}
                  <div className="flex gap-2 mt-3">
                    <button onClick={() => generateNotaMitra(p, { nama, noHp, kota })}
                      className="flex-1 rounded-full py-2.5 text-[12.5px] font-bold"
                      style={{ background: C.forest, color: C.ivory }}>
                      Unduh Nota Pelanggan
                    </button>
                    <button onClick={() => hapus(p)} disabled={sibuk === p.id}
                      className="rounded-full px-4 py-2.5 text-[12.5px] font-semibold disabled:opacity-50"
                      style={{ background: '#fff', border: `1px solid ${C.taupe}88`, color: C.merah }}>
                      Hapus
                    </button>
                  </div>
                </div>
              ))}
            </>
          )}
        </>
      )}

      {/* ---------------- LABA ---------------- */}
      {sub === 'laba' && (
        <>
          <div className="flex gap-2 mb-3">
            {([['hari', 'Hari ini'], ['7hari', '7 hari'], ['bulan', 'Bulan ini']] as const).map(([id, l]) => (
              <button key={id} onClick={() => setPeriode(id)}
                className="flex-1 rounded-full py-2 text-[12.5px] font-bold"
                style={periode === id ? { background: C.green, color: C.ivory } : { ...kartu, color: C.muted }}>
                {l}
              </button>
            ))}
          </div>

          <div className="rounded-2xl px-4 py-4 mb-3" style={kartu}>
            {[
              ['Omzet', rp(laba.omzet)],
              ['Harga pokok (HPP)', rp(laba.hpp)],
            ].map(([l, v]) => (
              <div key={l} className="flex justify-between gap-3 py-2 text-sm">
                <span style={{ color: C.muted }}>{l}</span>
                <span style={{ color: C.brown }}>{v}</span>
              </div>
            ))}
            <div className="flex justify-between gap-3 py-2 mt-1 text-[15px]"
              style={{ borderTop: `1px solid ${C.taupe}66` }}>
              <b style={{ color: C.forest }}>Laba kotor</b>
              <b style={{ color: laba.laba < 0 ? C.merah : C.forest }}>{rp(laba.laba)}</b>
            </div>
            <div className="grid grid-cols-3 gap-2 mt-3">
              {[
                [`${laba.margin}%`, 'Margin'],
                [rp(laba.labaPerBotol), 'Per botol'],
                [String(laba.transaksi), 'Transaksi'],
              ].map(([b, s]) => (
                <div key={s} className="rounded-xl px-2.5 py-2" style={{ background: C.sand }}>
                  <p className="text-[13px] font-bold" style={{ color: C.forest }}>{b}</p>
                  <p className="text-[10px]" style={{ color: C.muted }}>{s}</p>
                </div>
              ))}
            </div>
          </div>

          {laba.perProduk.length === 0 ? (
            <div className="rounded-2xl px-4 py-6 text-center text-sm" style={kartu}>
              <p style={{ color: C.muted }}>Belum ada penjualan tercatat pada periode ini.</p>
            </div>
          ) : (
            <>
              <p className="text-[11px] font-bold uppercase tracking-wider mb-2" style={{ color: C.muted }}>
                Rincian per produk
              </p>
              {laba.perProduk.map((x) => (
                <div key={x.nama + x.ukuran} className="rounded-2xl px-4 py-3 mb-2" style={kartu}>
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="text-[14px] font-bold" style={{ color: C.forest }}>
                      {x.nama} <span style={{ color: C.muted }}>{x.ukuran} ml</span>
                    </p>
                    <b className="text-[14px]" style={{ color: x.laba < 0 ? C.merah : C.ok }}>{rp(x.laba)}</b>
                  </div>
                  <p className="text-[11.5px] mt-0.5" style={{ color: C.muted }}>
                    {x.botol} botol · omzet {rp(x.omzet)} · modal {rp(x.hpp)}
                  </p>
                </div>
              ))}
            </>
          )}

          <div className="rounded-2xl px-4 py-3 mt-3" style={{ background: '#FBE9E3', border: `1px solid ${C.warn}55` }}>
            <p className="text-[12px]" style={{ color: '#8A3F10' }}>
              <b>Ini laba kotor.</b> Belum dikurangi ongkir, es, kemasan tambahan, bensin, atau
              biaya lapak. Kalau biaya-biaya itu mau ikut dihitung, bilang saja — kolomnya bisa
              ditambahkan.
            </p>
          </div>
        </>
      )}

      {/* ---------------- FORM KOREKSI STOK ---------------- */}
      {korFor && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          style={{ background: 'rgba(23,63,50,.55)' }} role="dialog" aria-modal="true"
          aria-label="Koreksi stok">
          <div className="w-full sm:max-w-md max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl p-5"
            style={{ background: C.ivory }}>
            <div className="flex items-start justify-between gap-3 mb-1">
              <h3 className="font-serif text-xl" style={{ color: C.forest }}>Koreksi Stok</h3>
              <button onClick={() => setKorFor(null)} aria-label="Tutup"
                className="shrink-0 rounded-full w-8 h-8 text-lg leading-none"
                style={{ background: '#fff', border: `1px solid ${C.taupe}88`, color: C.brown }}>×</button>
            </div>
            <p className="text-xs mb-4" style={{ color: C.muted }}>
              {korFor.nama} {korFor.ukuran} ml · sisa tercatat {korFor.sisa} botol.
            </p>

            <label className="text-xs font-semibold block mb-1.5" style={{ color: C.muted }} htmlFor="korTipe">
              Alasannya apa?
            </label>
            <select id="korTipe" value={korTipe} onChange={(e) => setKorTipe(e.target.value)}
              className={`${inputCls} mb-3`} style={inputStyle}>
              <option value="rusak">Botol pecah atau bocor</option>
              <option value="kedaluwarsa">Lewat masa simpan ({MASA_SIMPAN_MAKS_HARI} hari)</option>
              <option value="hilang">Hilang</option>
              <option value="opname">Hitung ulang — jumlah fisik berbeda</option>
              <option value="lainnya">Lainnya</option>
            </select>

            <label className="text-xs font-semibold block mb-1.5" style={{ color: C.muted }} htmlFor="korQty">
              {korTipe === 'opname' ? 'Selisihnya berapa botol? (boleh minus)' : 'Berapa botol?'}
            </label>
            <input id="korQty" type="number" inputMode="numeric" value={korQty}
              onChange={(e) => setKorQty(Math.round(Number(e.target.value) || 0))}
              className={`${inputCls} qty-mitra mb-3`} style={inputStyle} />

            <label className="text-xs font-semibold block mb-1.5" style={{ color: C.muted }} htmlFor="korCtn">
              Catatan (opsional)
            </label>
            <input id="korCtn" value={korCatatan} onChange={(e) => setKorCatatan(e.target.value)}
              placeholder="mis. jatuh saat bongkar muat" className={inputCls} style={inputStyle} />

            <p className="text-[11px] mt-3" style={{ color: C.muted }}>
              {korTipe === 'opname'
                ? 'Hitung ulang menambah atau mengurangi sesuai selisih yang kamu isi.'
                : 'Jumlah ini akan mengurangi stok.'}
              {' '}Koreksi tidak mengubah laba — botol yang hilang bukan botol yang terjual.
            </p>

            <button onClick={simpanKoreksi} disabled={sibuk === 'koreksi' || !korQty}
              className="w-full rounded-full py-3.5 mt-4 text-sm font-bold disabled:opacity-50"
              style={{ background: C.gold, color: C.forest }}>
              {sibuk === 'koreksi' ? 'Menyimpan…' : 'Simpan Koreksi'}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
