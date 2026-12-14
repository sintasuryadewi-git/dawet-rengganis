'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminLayout } from '@/components/AdminLayout';
import type { KontenAdmin } from '@/lib/mitra-konten';
import { LABEL_FORMAT, LABEL_JENIS } from '@/lib/mitra-konten';
import type { EventMitra } from '@/lib/mitra-event';
import { LABEL_JENIS_EVENT, LABEL_STATUS_EVENT } from '@/lib/mitra-event';
import { rp, tanggalID } from '@/lib/mitra-bisnis';

type Tab = 'materi' | 'event';

const kartu = 'rounded-2xl bg-white border border-gray-200 p-4';
const kendali = 'rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm';
const tombol = 'rounded-xl px-3.5 py-2 text-xs font-bold transition-colors disabled:opacity-50';

const KATEGORI: Array<[string, string]> = [
  ['sosmed', 'Perpustakaan konten (untuk diposting)'],
  ['katalog', 'Katalog (dikirim ke pelanggan)'],
  ['flyer', 'Flyer (dicetak mitra)'],
];

const kosong = {
  id: '', kategori: 'sosmed', jenis: 'promo', format: 'foto', judul: '',
  deskripsi: '', caption: '', hashtag: '', berkasUrl: '', thumbUrl: '',
  tanggalTayang: '', urutan: 0, aktif: true,
};

export default function MitraMateriAdminClient({ peran }: { peran: string }) {
  const owner = peran === 'owner';
  const [tab, setTab] = useState<Tab>('materi');
  const [konten, setKonten] = useState<KontenAdmin[]>([]);
  const [event, setEvent] = useState<EventMitra[]>([]);
  const [saringKategori, setSaringKategori] = useState('semua');
  const [statusEvent, setStatusEvent] = useState('semua');
  const [form, setForm] = useState({ ...kosong });
  const [bukaForm, setBukaForm] = useState(false);
  const [muat, setMuat] = useState(true);
  const [sibuk, setSibuk] = useState('');
  const [pesan, setPesan] = useState<{ tipe: 'ok' | 'err'; teks: string } | null>(null);

  const ambil = useCallback(async () => {
    setMuat(true);
    try {
      const [a, b] = await Promise.all([
        fetch('/api/mitra/admin/konten').then((r) => r.json()),
        fetch(`/api/mitra/admin/event?status=${statusEvent}`).then((r) => r.json()),
      ]);
      if (a.success) setKonten(a.konten);
      if (b.success) setEvent(b.event);
    } catch {
      setPesan({ tipe: 'err', teks: 'Gagal memuat data.' });
    } finally { setMuat(false); }
  }, [statusEvent]);

  useEffect(() => { ambil(); }, [ambil]);

  const tampilKonten = useMemo(
    () => konten.filter((k) => saringKategori === 'semua' || k.kategori === saringKategori),
    [konten, saringKategori]
  );

  const antreEvent = event.filter((e) => e.status === 'baru' || e.status === 'diproses').length;

  async function simpan() {
    if (form.judul.trim().length < 3) {
      setPesan({ tipe: 'err', teks: 'Judul materi belum diisi.' }); return;
    }
    setSibuk('simpan'); setPesan(null);
    try {
      const res = await fetch('/api/mitra/admin/konten', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, id: form.id || undefined }),
      });
      const json = await res.json();
      if (!json.success) { setPesan({ tipe: 'err', teks: json.error || 'Gagal menyimpan.' }); return; }
      setForm({ ...kosong }); setBukaForm(false);
      setPesan({ tipe: 'ok', teks: 'Materi tersimpan.' });
      await ambil();
    } catch {
      setPesan({ tipe: 'err', teks: 'Gagal menghubungi server.' });
    } finally { setSibuk(''); }
  }

  async function hapus(k: KontenAdmin) {
    const peringatan = k.dipakai > 0
      ? `${k.dipakai} mitra sudah menandai "${k.judul}" diposting.\n\nMaterinya tidak akan dihapus melainkan dinonaktifkan, supaya hitungan konsistensi mereka tidak mundur tanpa sebab. Lanjutkan?`
      : `Hapus "${k.judul}"? Belum ada mitra yang memakainya.`;
    if (!window.confirm(peringatan)) return;

    setSibuk(k.id); setPesan(null);
    try {
      const res = await fetch('/api/mitra/admin/konten', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ aksi: 'hapus', id: k.id }),
      });
      const json = await res.json();
      if (!json.success) { setPesan({ tipe: 'err', teks: json.error || 'Gagal menghapus.' }); return; }
      setPesan({
        tipe: 'ok',
        teks: json.dinonaktifkan
          ? `"${k.judul}" dinonaktifkan — tidak lagi tampil di dashboard mitra, tapi jejak postingnya utuh.`
          : `"${k.judul}" dihapus.`,
      });
      await ambil();
    } catch {
      setPesan({ tipe: 'err', teks: 'Gagal menghubungi server.' });
    } finally { setSibuk(''); }
  }

  async function aksiEvent(e: EventMitra, aksi: string, muatan: Record<string, unknown> = {}) {
    setSibuk(e.id); setPesan(null);
    try {
      const res = await fetch('/api/mitra/admin/event', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ aksi, id: e.id, ...muatan }),
      });
      const json = await res.json();
      if (!json.success) { setPesan({ tipe: 'err', teks: json.error || 'Gagal memproses.' }); return; }
      await ambil();
    } catch {
      setPesan({ tipe: 'err', teks: 'Gagal menghubungi server.' });
    } finally { setSibuk(''); }
  }

  async function bayarCashback(e: EventMitra) {
    const isi = window.prompt(
      `Cashback acara ${e.kode} — ${e.namaAcara}, untuk ${e.mitraNama}?\n\n` +
      'Masukkan nominal rupiah. Langsung menjadi saldo belanja mitra dan hanya bisa dibayar sekali.',
      ''
    );
    if (isi === null) return;
    const nominal = Math.round(Number(String(isi).replace(/[^0-9]/g, '')) || 0);
    if (nominal <= 0) { setPesan({ tipe: 'err', teks: 'Nominal cashback belum diisi.' }); return; }
    await aksiEvent(e, 'cashback', { nominal });
    setPesan({ tipe: 'ok', teks: `${rp(nominal)} masuk ke saldo ${e.mitraNama} sebagai cashback acara.` });
  }

  return (
    <AdminLayout title="Materi & Event Mitra">
      <div className="max-w-5xl">
        <h1 className="text-2xl font-serif font-black text-[#04342C] mb-1">Materi &amp; Event Mitra</h1>
        <p className="text-sm text-gray-600 mb-4">
          Materi yang kamu simpan di sini langsung muncul di dashboard semua mitra. Caption
          ditulis sekali dengan penanda, lalu nama dan nomor tiap mitra terisi sendiri saat
          mereka membukanya.
        </p>

        {pesan && (
          <div className={`rounded-xl px-4 py-3 text-sm mb-4 ${pesan.tipe === 'ok' ? 'bg-emerald-50 border border-emerald-200 text-emerald-900' : 'bg-red-50 border border-red-200 text-red-800'}`}>
            {pesan.teks}
          </div>
        )}

        <div className="flex flex-wrap gap-2 mb-4">
          {([['materi', `Materi (${konten.length})`], ['event', `Pengajuan Acara${antreEvent ? ` (${antreEvent})` : ''}`]] as const)
            .map(([id, l]) => (
              <button key={id} onClick={() => setTab(id as Tab)}
                className={`rounded-full px-5 py-2.5 text-sm font-bold ${tab === id ? 'bg-[#173F2B] text-[#E1BD73]' : 'bg-white border border-gray-200 text-gray-600'}`}>
                {l}
              </button>
            ))}
          <button onClick={ambil} className="ml-auto rounded-full px-4 py-2.5 text-xs font-bold bg-white border border-gray-200 text-gray-600">
            Muat ulang
          </button>
        </div>

        {muat && <p className="text-sm text-gray-500 py-6">Memuat…</p>}

        {/* ---------------- MATERI ---------------- */}
        {!muat && tab === 'materi' && (
          <>
            <div className="flex flex-wrap gap-2 mb-4">
              <select value={saringKategori} onChange={(e) => setSaringKategori(e.target.value)}
                aria-label="Saring kategori" className={kendali}>
                <option value="semua">Kategori: Semua</option>
                {KATEGORI.map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
              <button onClick={() => { setForm({ ...kosong }); setBukaForm(true); }}
                className={`${tombol} bg-[#173F2B] text-[#E1BD73]`}>+ Materi Baru</button>
            </div>

            {bukaForm && (
              <div className={`${kartu} mb-4`}>
                <p className="text-sm font-bold text-[#04342C] mb-3">
                  {form.id ? 'Ubah materi' : 'Materi baru'}
                </p>

                <div className="grid md:grid-cols-3 gap-2 mb-2">
                  <select value={form.kategori} onChange={(e) => setForm({ ...form, kategori: e.target.value })}
                    aria-label="Kategori materi" className={kendali}>
                    {KATEGORI.map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                  <select value={form.jenis} onChange={(e) => setForm({ ...form, jenis: e.target.value })}
                    aria-label="Jenis materi" className={kendali}>
                    {Object.entries(LABEL_JENIS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                  <select value={form.format} onChange={(e) => setForm({ ...form, format: e.target.value })}
                    aria-label="Format materi" className={kendali}>
                    {Object.entries(LABEL_FORMAT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </div>

                <input value={form.judul} onChange={(e) => setForm({ ...form, judul: e.target.value })}
                  placeholder="Judul materi" aria-label="Judul materi" className={`${kendali} w-full mb-2`} />
                <input value={form.deskripsi} onChange={(e) => setForm({ ...form, deskripsi: e.target.value })}
                  placeholder="Keterangan singkat untuk mitra (opsional)" aria-label="Keterangan"
                  className={`${kendali} w-full mb-2`} />

                <textarea value={form.caption} onChange={(e) => setForm({ ...form, caption: e.target.value })}
                  rows={5} placeholder="Caption. Pakai penanda: {nama} {hp} {wa} {kota}"
                  aria-label="Caption" className={`${kendali} w-full mb-1`} />
                <p className="text-[11px] text-gray-500 mb-2">
                  Penanda yang tersedia: <b>{'{nama}'}</b> nama mitra, <b>{'{hp}'}</b> nomornya,{' '}
                  <b>{'{wa}'}</b> tautan wa.me, <b>{'{kota}'}</b> kotanya. Tulis sekali di sini —
                  tiap mitra membacanya sudah terisi namanya sendiri.
                </p>

                <input value={form.hashtag} onChange={(e) => setForm({ ...form, hashtag: e.target.value })}
                  placeholder="#dawetrengganis #dawetsurabaya" aria-label="Hashtag"
                  className={`${kendali} w-full mb-2`} />
                <input value={form.berkasUrl} onChange={(e) => setForm({ ...form, berkasUrl: e.target.value })}
                  placeholder="Tautan berkas (foto, video, atau PDF)" aria-label="Tautan berkas"
                  className={`${kendali} w-full mb-2`} />

                <div className="grid md:grid-cols-3 gap-2 mb-3">
                  <div>
                    <label className="text-[11px] text-gray-500 block mb-1" htmlFor="tglTayang">
                      Tanggal tayang (kosongkan = bebas waktu)
                    </label>
                    <input id="tglTayang" type="date" value={form.tanggalTayang}
                      onChange={(e) => setForm({ ...form, tanggalTayang: e.target.value })}
                      className={`${kendali} w-full`} />
                  </div>
                  <div>
                    <label className="text-[11px] text-gray-500 block mb-1" htmlFor="urutan">Urutan</label>
                    <input id="urutan" type="number" value={form.urutan}
                      onChange={(e) => setForm({ ...form, urutan: Number(e.target.value) || 0 })}
                      className={`${kendali} w-full`} />
                  </div>
                  <label className="flex items-center gap-2 text-sm text-gray-700 md:mt-5">
                    <input type="checkbox" checked={form.aktif}
                      onChange={(e) => setForm({ ...form, aktif: e.target.checked })}
                      className="h-4 w-4 accent-[#173F2B]" />
                    Tampilkan ke mitra
                  </label>
                </div>

                <div className="flex gap-2">
                  <button onClick={simpan} disabled={sibuk === 'simpan'}
                    className={`${tombol} bg-[#173F2B] text-[#E1BD73]`}>
                    {sibuk === 'simpan' ? 'Menyimpan…' : 'Simpan Materi'}
                  </button>
                  <button onClick={() => { setBukaForm(false); setForm({ ...kosong }); }}
                    className={`${tombol} bg-white border border-gray-200 text-gray-700`}>Batal</button>
                </div>
              </div>
            )}

            {tampilKonten.length === 0 ? (
              <p className={`${kartu} p-8 text-center text-sm text-gray-500`}>
                Belum ada materi. Tekan &ldquo;+ Materi Baru&rdquo; untuk menambahkan.
              </p>
            ) : (
              <div className="space-y-3">
                {tampilKonten.map((k) => (
                  <div key={k.id} className={kartu}>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-bold text-[15px] text-[#04342C]">
                          {k.judul}
                          {!k.aktif && <span className="ml-2 text-xs font-normal text-gray-500">(nonaktif)</span>}
                        </p>
                        <p className="text-xs text-gray-500">
                          {KATEGORI.find(([x]) => x === k.kategori)?.[1] ?? k.kategori}
                          {' · '}{LABEL_JENIS[k.jenis] ?? k.jenis}
                          {' · '}{LABEL_FORMAT[k.format] ?? k.format}
                          {k.tanggalTayang ? ` · tayang ${tanggalID(k.tanggalTayang)}` : ' · bebas waktu'}
                        </p>
                        <p className="text-xs text-gray-500">
                          {k.dipakai > 0 ? `${k.dipakai} mitra sudah memakainya` : 'Belum dipakai mitra'}
                          {k.berkasUrl ? '' : ' · berkas belum diunggah'}
                        </p>
                      </div>
                    </div>

                    {k.caption && (
                      <p className="mt-2 text-xs text-gray-600 whitespace-pre-wrap line-clamp-3">{k.caption}</p>
                    )}

                    <div className="flex flex-wrap gap-2 mt-3">
                      <button onClick={() => {
                        setForm({
                          id: k.id, kategori: k.kategori, jenis: k.jenis, format: k.format,
                          judul: k.judul, deskripsi: k.deskripsi ?? '', caption: k.caption ?? '',
                          hashtag: k.hashtag ?? '', berkasUrl: k.berkasUrl ?? '',
                          thumbUrl: k.thumbUrl ?? '', tanggalTayang: k.tanggalTayang ?? '',
                          urutan: k.urutan, aktif: k.aktif,
                        });
                        setBukaForm(true);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }} className={`${tombol} bg-white border border-gray-200 text-gray-700`}>Ubah</button>
                      {k.berkasUrl && (
                        <a href={k.berkasUrl} target="_blank" rel="noopener noreferrer"
                          className={`${tombol} bg-white border border-gray-200 text-gray-700`}>Lihat berkas</a>
                      )}
                      <button onClick={() => hapus(k)} disabled={sibuk === k.id}
                        className={`${tombol} bg-red-50 border border-red-200 text-red-700`}>
                        {k.dipakai > 0 ? 'Nonaktifkan' : 'Hapus'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* ---------------- PENGAJUAN ACARA ---------------- */}
        {!muat && tab === 'event' && (
          <>
            <select value={statusEvent} onChange={(e) => setStatusEvent(e.target.value)}
              aria-label="Saring status" className={`${kendali} mb-3`}>
              <option value="semua">Status: Semua</option>
              {Object.entries(LABEL_STATUS_EVENT).map(([k, v]) => <option key={k} value={k}>Status: {v}</option>)}
            </select>

            {event.length === 0 ? (
              <p className={`${kartu} p-8 text-center text-sm text-gray-500`}>
                Belum ada pengajuan acara pada saringan ini.
              </p>
            ) : (
              <div className="space-y-3">
                {event.map((e) => (
                  <div key={e.id} className={kartu}>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-bold text-[15px] text-[#04342C]">
                          {e.namaAcara} <span className="text-xs font-normal text-gray-500">· {e.kode}</span>
                        </p>
                        <p className="text-sm text-gray-600">
                          {e.mitraNama}{e.mitraHp ? ` · ${e.mitraHp}` : ''}
                        </p>
                        <p className="text-xs text-gray-500">
                          {LABEL_JENIS_EVENT[e.jenis] ?? e.jenis}
                          {e.tanggalAcara ? ` · ${tanggalID(e.tanggalAcara)}` : ' · tanggal belum pasti'}
                          {e.perkiraanPorsi ? ` · ±${e.perkiraanPorsi} porsi` : ''}
                          {e.lokasi ? ` · ${e.lokasi}` : ''}
                        </p>
                        {e.kontak && <p className="text-xs text-gray-500">Kontak: {e.kontak}</p>}
                      </div>
                      <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${
                        e.status === 'deal' ? 'bg-green-100 text-green-800'
                        : e.status === 'batal' ? 'bg-red-100 text-red-700'
                        : e.status === 'baru' ? 'bg-amber-100 text-amber-800'
                        : 'bg-sky-100 text-sky-800'}`}>
                        {LABEL_STATUS_EVENT[e.status]}
                      </span>
                    </div>

                    {e.catatan && <p className="mt-2 text-xs text-gray-600 italic">&ldquo;{e.catatan}&rdquo;</p>}
                    {e.catatanAdmin && (
                      <p className="mt-2 text-xs text-gray-700 bg-gray-50 rounded-xl px-3 py-2">{e.catatanAdmin}</p>
                    )}
                    {e.cashbackDibayar && (
                      <p className="mt-2 text-xs text-green-800">
                        Cashback {rp(e.cashback)} sudah masuk ke saldo {e.mitraNama}.
                      </p>
                    )}

                    <div className="flex flex-wrap gap-2 mt-3">
                      <select value={e.status} aria-label={`Status ${e.kode}`} disabled={sibuk === e.id}
                        onChange={(ev) => aksiEvent(e, 'ubah', { status: ev.target.value })}
                        className="rounded-xl border border-gray-200 bg-white px-2.5 py-2 text-xs text-gray-700">
                        {Object.entries(LABEL_STATUS_EVENT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                      </select>

                      <button disabled={sibuk === e.id}
                        onClick={() => {
                          const url = window.prompt('Tautan proposal untuk diteruskan mitra ke calon pelanggan:', e.proposalUrl ?? '');
                          if (url === null) return;
                          aksiEvent(e, 'ubah', { proposalUrl: url.trim(), status: url.trim() ? 'proposal_terkirim' : e.status });
                        }}
                        className={`${tombol} bg-[#C99A45] text-[#173F2B]`}>
                        {e.proposalUrl ? 'Ganti Proposal' : 'Lampirkan Proposal'}
                      </button>

                      <button disabled={sibuk === e.id}
                        onClick={() => {
                          const c = window.prompt('Catatan untuk mitra (dibaca di dashboard mereka):', e.catatanAdmin ?? '');
                          if (c === null) return;
                          aksiEvent(e, 'ubah', { catatanAdmin: c.trim() });
                        }}
                        className={`${tombol} bg-white border border-gray-200 text-gray-700`}>Catatan untuk Mitra</button>

                      {e.proposalUrl && (
                        <a href={e.proposalUrl} target="_blank" rel="noopener noreferrer"
                          className={`${tombol} bg-white border border-gray-200 text-gray-700`}>Buka proposal</a>
                      )}

                      {e.status === 'deal' && !e.cashbackDibayar && (
                        owner ? (
                          <button disabled={sibuk === e.id} onClick={() => bayarCashback(e)}
                            className={`${tombol} bg-[#173F2B] text-[#E1BD73]`}>Bayar Cashback</button>
                        ) : (
                          <span className="rounded-xl bg-gray-50 border border-dashed border-gray-300 px-3 py-2 text-xs text-gray-600">
                            Cashback hanya oleh Owner
                          </span>
                        )
                      )}
                    </div>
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
