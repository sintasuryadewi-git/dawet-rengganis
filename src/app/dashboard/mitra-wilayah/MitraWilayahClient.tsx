'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminLayout } from '@/components/AdminLayout';
import type { RingkasMitra } from '@/lib/mitra-roster';
import type { Pesanan } from '@/lib/mitra-order';
import type { Klaim } from '@/lib/mitra-klaim';
import { STATUS_PESANAN, LABEL_KLAIM } from '@/lib/mitra-bisnis';
import { WILAYAH, urutWilayah } from '@/lib/mitra-wilayah';
import { BULAN_NONAKTIF, rp, tanggalID } from '@/lib/mitra-bisnis';

type Tab = 'aktif' | 'nonaktif' | 'followup';
type Urut = 'wilayah' | 'belanja' | 'terakhir' | 'nama';

const kartu = 'rounded-2xl bg-white border border-gray-200 p-4';
const tombol = 'rounded-xl px-3.5 py-2 text-xs font-bold transition-colors disabled:opacity-50';
const kendali = 'rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm';

const waLink = (no: string, teks: string) => {
  const d = (no || '').replace(/\D/g, '');
  const intl = d.startsWith('62') ? d : d.startsWith('0') ? '62' + d.slice(1) : d;
  return `https://wa.me/${intl}?text=${encodeURIComponent(teks)}`;
};

export default function MitraWilayahClient({ peran }: { peran: string }) {
  const owner = peran === 'owner';
  const [tab, setTab] = useState<Tab>('aktif');
  const [urut, setUrut] = useState<Urut>('wilayah');
  const [filterWilayah, setFilterWilayah] = useState('semua');
  const [cari, setCari] = useState('');
  const [rows, setRows] = useState<RingkasMitra[]>([]);
  const [pilih, setPilih] = useState<Record<string, boolean>>({});
  const [promo, setPromo] = useState('Diskon Rp500/botol untuk pesanan pertama setelah jeda');
  const [muat, setMuat] = useState(true);
  const [sibuk, setSibuk] = useState<string | null>(null);
  const [pesan, setPesan] = useState<{ tipe: 'ok' | 'err'; teks: string } | null>(null);
  const [riwayatFor, setRiwayatFor] = useState<RingkasMitra | null>(null);
  const [riwayat, setRiwayat] = useState<{ pesanan: Pesanan[]; klaim: Klaim[] } | null>(null);
  const [muatRiwayat, setMuatRiwayat] = useState(false);

  const ambil = useCallback(async () => {
    setMuat(true);
    try {
      const json = await fetch('/api/mitra/admin/roster').then((r) => r.json());
      if (json.success) setRows(json.mitra);
      else setPesan({ tipe: 'err', teks: json.error || 'Gagal memuat.' });
    } catch {
      setPesan({ tipe: 'err', teks: 'Gagal menghubungi server.' });
    } finally { setMuat(false); }
  }, []);

  useEffect(() => { ambil(); }, [ambil]);

  const aktif = useMemo(() => rows.filter((m) => m.aktif), [rows]);
  const nonaktif = useMemo(() => rows.filter((m) => !m.aktif), [rows]);
  const daftarFu = useMemo(() => rows.filter((m) => m.followUp), [rows]);

  const dasar = tab === 'aktif' ? aktif : tab === 'nonaktif' ? nonaktif : daftarFu;

  const tampil = useMemo(() => {
    const q = cari.trim().toLowerCase();
    const hasil = dasar.filter(
      (m) =>
        (filterWilayah === 'semua' || m.wilayah === filterWilayah) &&
        (!q || m.nama.toLowerCase().includes(q) || (m.kota || '').toLowerCase().includes(q) || m.noHp.includes(q))
    );
    const salinan = [...hasil];
    if (urut === 'belanja') salinan.sort((a, b) => b.totalBelanja - a.totalBelanja);
    else if (urut === 'nama') salinan.sort((a, b) => a.nama.localeCompare(b.nama));
    else if (urut === 'terakhir') {
      salinan.sort((a, b) => (b.pesananTerakhir || '').localeCompare(a.pesananTerakhir || ''));
    } else {
      salinan.sort((a, b) => urutWilayah(a.wilayah, b.wilayah) || a.nama.localeCompare(b.nama));
    }
    return salinan;
  }, [dasar, filterWilayah, cari, urut]);

  /** Kelompok per wilayah hanya saat diurutkan per wilayah. */
  const kelompok = useMemo(() => {
    if (urut !== 'wilayah') return [['', tampil]] as Array<[string, RingkasMitra[]]>;
    const peta = new Map<string, RingkasMitra[]>();
    for (const m of tampil) {
      const k = peta.get(m.wilayah) ?? [];
      k.push(m);
      peta.set(m.wilayah, k);
    }
    return Array.from(peta.entries());
  }, [tampil, urut]);

  const terpilih = Object.keys(pilih).filter((id) => pilih[id]);

  async function kirim(body: Record<string, unknown>, tandai: string) {
    setSibuk(tandai); setPesan(null);
    try {
      const res = await fetch('/api/mitra/admin/roster', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!json.success) { setPesan({ tipe: 'err', teks: json.error || 'Gagal memproses.' }); return null; }
      await ambil();
      return json as Record<string, unknown>;
    } catch {
      setPesan({ tipe: 'err', teks: 'Gagal menghubungi server.' });
      return null;
    } finally { setSibuk(null); }
  }

  async function tambahFollowUp() {
    if (!terpilih.length) return;
    const catatan = window.prompt(
      `Tambahkan ${terpilih.length} mitra ke daftar follow-up?\n\nCatatan untuk tim (boleh dikosongkan):`,
      ''
    );
    if (catatan === null) return;
    const json = await kirim({ aksi: 'followup', mitraIds: terpilih, promo, catatan }, 'followup');
    if (json) {
      const n = Number(json.ditambah) || 0;
      setPilih({});
      setPesan({
        tipe: 'ok',
        teks: n
          ? `${n} mitra masuk daftar follow-up. Buka tab Follow-Up untuk menghubungi mereka.`
          : 'Semua mitra yang dipilih sudah ada di daftar follow-up.',
      });
    }
  }

  async function ubahFu(m: RingkasMitra, status: 'dihubungi' | 'selesai') {
    if (!m.followUp) return;
    await kirim({ aksi: 'ubah-followup', id: m.followUp.id, status }, m.id);
  }

  async function ubahWilayah(m: RingkasMitra, wilayah: string) {
    await kirim({ aksi: 'wilayah', mitraId: m.id, wilayah }, m.id);
  }

  async function bukaRiwayat(m: RingkasMitra) {
    setRiwayatFor(m); setRiwayat(null); setMuatRiwayat(true);
    try {
      const json = await fetch(`/api/mitra/admin/riwayat?mitraId=${encodeURIComponent(m.id)}`)
        .then((r) => r.json());
      if (json.success) setRiwayat({ pesanan: json.pesanan, klaim: json.klaim });
      else setPesan({ tipe: 'err', teks: json.error || 'Gagal memuat riwayat.' });
    } catch {
      setPesan({ tipe: 'err', teks: 'Gagal menghubungi server.' });
    } finally { setMuatRiwayat(false); }
  }

  async function beriCashback(m: RingkasMitra) {
    const isi = window.prompt(
      `Cashback untuk ${m.nama}?\n\nMasukkan nominal rupiah. Cashback langsung menjadi saldo yang bisa dipakai belanja.`,
      ''
    );
    if (isi === null) return;
    const nominal = Math.round(Number(String(isi).replace(/[^0-9]/g, '')) || 0);
    if (nominal <= 0) { setPesan({ tipe: 'err', teks: 'Nominal cashback belum diisi.' }); return; }
    const keterangan = window.prompt('Keterangan (mis. "Cashback hampers wedding Bu Rina"):', 'Cashback pesanan event') || '';

    setSibuk(m.id); setPesan(null);
    try {
      const res = await fetch('/api/mitra/admin/klaim', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ aksi: 'cashback', mitraId: m.id, nominal, keterangan }),
      });
      const json = await res.json();
      if (!json.success) { setPesan({ tipe: 'err', teks: json.error || 'Gagal memproses.' }); return; }
      setPesan({ tipe: 'ok', teks: `${rp(nominal)} masuk ke saldo ${m.nama} sebagai cashback.` });
      await ambil();
    } catch {
      setPesan({ tipe: 'err', teks: 'Gagal menghubungi server.' });
    } finally { setSibuk(null); }
  }

  return (
    <AdminLayout title="Mitra per Wilayah">
      <div className="max-w-5xl">
        <h1 className="text-2xl font-serif font-black text-[#04342C] mb-1">Mitra per Wilayah</h1>
        <p className="text-sm text-gray-600 mb-4">
          Siapa yang masih jalan dan siapa yang berhenti. Tidak aktif dihitung dari data
          pesanan — tidak ada pembelian {BULAN_NONAKTIF} bulan terakhir — bukan dari status
          yang harus diubah manual, jadi tidak ada mitra yang terlewat karena lupa.
        </p>

        {pesan && (
          <div className={`rounded-xl px-4 py-3 text-sm mb-4 ${pesan.tipe === 'ok' ? 'bg-emerald-50 border border-emerald-200 text-emerald-900' : 'bg-red-50 border border-red-200 text-red-800'}`}>
            {pesan.teks}
          </div>
        )}

        <div className="flex flex-wrap gap-2 mb-3">
          {([
            ['aktif', `Aktif (${aktif.length})`],
            ['nonaktif', `Tidak aktif (${nonaktif.length})`],
            ['followup', `Follow-Up (${daftarFu.length})`],
          ] as const).map(([id, label]) => (
            <button key={id} onClick={() => { setTab(id as Tab); setPilih({}); }}
              className={`rounded-full px-5 py-2.5 text-sm font-bold ${tab === id ? 'bg-[#173F2B] text-[#E1BD73]' : 'bg-white border border-gray-200 text-gray-600'}`}>
              {label}
            </button>
          ))}
          <button onClick={ambil} className="ml-auto rounded-full px-4 py-2.5 text-xs font-bold bg-white border border-gray-200 text-gray-600">
            Muat ulang
          </button>
        </div>

        <div className="flex flex-wrap gap-2 mb-4">
          <input value={cari} onChange={(e) => setCari(e.target.value)} placeholder="Cari nama, kota, atau nomor"
            aria-label="Cari mitra" className={`${kendali} flex-1 min-w-[200px]`} />
          <select value={filterWilayah} onChange={(e) => setFilterWilayah(e.target.value)}
            aria-label="Saring wilayah" className={kendali}>
            <option value="semua">Wilayah: Semua</option>
            {WILAYAH.map((w) => <option key={w} value={w}>{w}</option>)}
          </select>
          <select value={urut} onChange={(e) => setUrut(e.target.value as Urut)}
            aria-label="Urutkan daftar" className={kendali}>
            <option value="wilayah">Urut: Wilayah</option>
            <option value="belanja">Urut: Belanja terbesar</option>
            <option value="terakhir">Urut: Pesanan terakhir</option>
            <option value="nama">Urut: Nama</option>
          </select>
        </div>

        {tab === 'nonaktif' && (
          <div className={`${kartu} mb-4`}>
            <p className="text-sm font-bold text-[#04342C] mb-1">Tawaran pengaktifan kembali</p>
            <p className="text-xs text-gray-600 mb-2">
              Dicatat bersama mitra yang kamu pilih, supaya siapa pun yang menghubungi nanti
              menawarkan hal yang sama.
            </p>
            <input value={promo} onChange={(e) => setPromo(e.target.value)} className={`${kendali} w-full mb-2`} />
            <div className="flex flex-wrap items-center gap-2">
              <button disabled={!terpilih.length || sibuk === 'followup'} onClick={tambahFollowUp}
                className={`${tombol} bg-[#173F2B] text-[#E1BD73]`}>
                {sibuk === 'followup' ? 'Menyimpan…' : `Masukkan ${terpilih.length || ''} ke Daftar Follow-Up`}
              </button>
              <button
                onClick={() => {
                  const semua: Record<string, boolean> = {};
                  for (const m of tampil) if (!m.followUp) semua[m.id] = true;
                  setPilih(semua);
                }}
                className={`${tombol} bg-white border border-gray-200 text-gray-700`}>
                Pilih semua yang tampil ({tampil.filter((m) => !m.followUp).length})
              </button>
              {terpilih.length > 0 && (
                <button onClick={() => setPilih({})} className={`${tombol} bg-white border border-gray-200 text-gray-700`}>
                  Kosongkan pilihan
                </button>
              )}
            </div>
          </div>
        )}

        {muat && <p className="text-sm text-gray-500 py-6">Memuat…</p>}

        {!muat && tampil.length === 0 && (
          <p className={`${kartu} p-8 text-center text-sm text-gray-500`}>
            {tab === 'followup'
              ? 'Belum ada mitra di daftar follow-up. Pilih dari tab Tidak aktif.'
              : 'Tidak ada mitra pada saringan ini.'}
          </p>
        )}

        {!muat && kelompok.map(([wilayah, isi]) => (
          <div key={wilayah || 'semua'} className="mb-5">
            {wilayah && (
              <p className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
                {wilayah} · {isi.length} mitra
              </p>
            )}
            <div className="space-y-3">
              {isi.map((m) => (
                <div key={m.id} className={kartu}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      {tab === 'nonaktif' && !m.followUp && (
                        <input type="checkbox" checked={!!pilih[m.id]} aria-label={`Pilih ${m.nama}`}
                          onChange={(e) => setPilih((p) => ({ ...p, [m.id]: e.target.checked }))}
                          className="mt-1.5 h-4 w-4 accent-[#173F2B]" />
                      )}
                      <div className="min-w-0">
                        <p className="font-bold text-[15px] text-[#04342C]">{m.nama}</p>
                        <p className="text-sm text-gray-600">
                          {m.noHp}{m.kota ? ` · ${m.kota}` : ''}{m.punyaAkun ? '' : ' · belum punya akun login'}
                        </p>
                        <p className="text-xs text-gray-500">
                          {m.jumlahPesanan} pesanan · {m.totalBotol} botol · {rp(m.totalBelanja)}
                          {' · saldo '}{rp(m.saldo)}
                        </p>
                        <p className="text-xs text-gray-500">
                          {m.pesananTerakhir
                            ? `Terakhir pesan ${tanggalID(m.pesananTerakhir.slice(0, 10))} (${m.hariSejakPesanan} hari lalu)`
                            : 'Belum pernah memesan sejak bergabung'}
                        </p>
                      </div>
                    </div>
                    <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${m.aktif ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'}`}>
                      {m.aktif ? 'Aktif' : 'Tidak aktif'}
                    </span>
                  </div>

                  {m.followUp && (
                    <div className="mt-3 rounded-xl bg-amber-50 border border-amber-200 px-3 py-2.5 text-xs text-amber-900">
                      <b>Daftar follow-up · {m.followUp.status === 'dihubungi' ? 'sudah dihubungi' : 'belum dihubungi'}.</b>
                      {m.followUp.promo ? ` Tawaran: ${m.followUp.promo}.` : ''}
                      {m.followUp.catatan ? ` ${m.followUp.catatan}` : ''}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 mt-3">
                    <button onClick={() => bukaRiwayat(m)}
                      className={`${tombol} bg-white border border-gray-200 text-gray-700`}>
                      Riwayat Pesanan{m.jumlahPesanan ? ` (${m.jumlahPesanan})` : ''}
                    </button>
                    <a href={waLink(m.noHp, `Halo ${m.nama}, ini admin Dawet Rengganis.`)}
                      target="_blank" rel="noopener noreferrer"
                      className={`${tombol} bg-white border border-gray-200 text-gray-700`}>Chat WhatsApp</a>

                    {m.followUp && m.followUp.status !== 'dihubungi' && (
                      <button disabled={sibuk === m.id} onClick={() => ubahFu(m, 'dihubungi')}
                        className={`${tombol} bg-[#C99A45] text-[#173F2B]`}>Tandai Sudah Dihubungi</button>
                    )}
                    {m.followUp && (
                      <button disabled={sibuk === m.id} onClick={() => ubahFu(m, 'selesai')}
                        className={`${tombol} bg-white border border-gray-200 text-gray-700`}>Selesaikan Follow-Up</button>
                    )}

                    {owner && (
                      <button disabled={sibuk === m.id} onClick={() => beriCashback(m)}
                        className={`${tombol} bg-[#173F2B] text-[#E1BD73]`}>Beri Cashback</button>
                    )}

                    <select value={m.wilayah} onChange={(e) => ubahWilayah(m, e.target.value)}
                      aria-label={`Wilayah ${m.nama}`}
                      className="rounded-xl border border-gray-200 bg-white px-2.5 py-2 text-xs text-gray-700">
                      {WILAYAH.map((w) => <option key={w} value={w}>{w}</option>)}
                    </select>
                    {!m.wilayahManual && (
                      <span className="text-[11px] text-gray-400">wilayah ditebak dari kota</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}

        {!owner && !muat && (
          <p className="mt-2 rounded-xl bg-gray-50 border border-dashed border-gray-300 px-3 py-2.5 text-xs text-gray-600">
            <b>Catatan peran.</b> Daftar follow-up dan koreksi wilayah terbuka untuk {peran};
            pemberian cashback menambah saldo mitra, jadi hanya owner.
          </p>
        )}

        {/* ---------------- RIWAYAT PESANAN SATU MITRA ---------------- */}
        {riwayatFor && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/45"
            role="dialog" aria-modal="true" aria-label={`Riwayat pesanan ${riwayatFor.nama}`}>
            <div className="w-full sm:max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white p-5">
              <div className="flex items-start justify-between gap-3 mb-1">
                <div className="min-w-0">
                  <h3 className="text-lg font-serif font-black text-[#04342C]">{riwayatFor.nama}</h3>
                  <p className="text-xs text-gray-600">
                    {riwayatFor.wilayah} · {riwayatFor.noHp} · saldo {rp(riwayatFor.saldo)}
                  </p>
                </div>
                <button onClick={() => setRiwayatFor(null)} aria-label="Tutup"
                  className="shrink-0 rounded-full w-8 h-8 text-lg leading-none bg-gray-100 text-gray-600">×</button>
              </div>

              <div className="grid grid-cols-3 gap-2 my-4">
                {[
                  ['Pesanan', String(riwayatFor.jumlahPesanan)],
                  ['Botol', riwayatFor.totalBotol.toLocaleString('id-ID')],
                  ['Total belanja', rp(riwayatFor.totalBelanja)],
                ].map(([l, v]) => (
                  <div key={l} className="rounded-xl bg-gray-50 border border-gray-200 px-3 py-2.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500">{l}</p>
                    <p className="text-sm font-bold text-[#04342C]">{v}</p>
                  </div>
                ))}
              </div>

              {muatRiwayat && <p className="text-sm text-gray-500 py-4">Memuat riwayat…</p>}

              {!muatRiwayat && riwayat && riwayat.pesanan.length === 0 && (
                <p className="rounded-xl bg-gray-50 border border-gray-200 px-4 py-6 text-center text-sm text-gray-500">
                  Mitra ini belum pernah memesan.
                </p>
              )}

              {!muatRiwayat && riwayat && riwayat.pesanan.map((o) => {
                const kl = riwayat.klaim.filter((k) => k.pesananId === o.id);
                return (
                  <div key={o.id} className="rounded-xl border border-gray-200 px-3.5 py-3 mb-2">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#04342C]">#{o.kode} · {rp(o.subtotal)}</p>
                        <p className="text-xs text-gray-500">
                          {tanggalID(o.tanggal)} · {o.totalBotol} botol
                          {o.tglDiterima ? ` · diterima ${tanggalID(o.tglDiterima)}` : ''}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full bg-gray-100 px-2.5 py-1 text-[11px] font-bold text-gray-700">
                        {STATUS_PESANAN[o.status]?.label ?? o.status}
                      </span>
                    </div>
                    {o.items.length > 0 && (
                      <p className="mt-1.5 text-xs text-gray-600">
                        {o.items.map((i) => `${i.nama} ${i.ukuran} ml × ${i.qty}`).join(' · ')}
                      </p>
                    )}
                    {kl.map((k) => (
                      <p key={k.id} className="mt-1.5 text-xs text-amber-800">
                        Klaim {k.jumlahBotol} botol · {LABEL_KLAIM[k.status]}
                        {k.status === 'disetujui' ? ` · ganti rugi ${rp(k.nominalGanti)}` : ''}
                      </p>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
