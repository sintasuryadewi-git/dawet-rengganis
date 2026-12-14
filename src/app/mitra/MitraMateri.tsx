'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Konten } from '@/lib/mitra-konten';
import { isiCaption, kalender, kontenHariIni, konsistensi, LABEL_FORMAT, LABEL_JENIS } from '@/lib/mitra-konten';
import type { EventMitra } from '@/lib/mitra-event';
import { LABEL_JENIS_EVENT, LABEL_STATUS_EVENT } from '@/lib/mitra-event';
import { rp, tanggalID, hariIniWIB } from '@/lib/mitra-bisnis';

const C = {
  forest: '#173F32', green: '#496B4E', ivory: '#F7F3E9', cream: '#FFFDF7',
  gold: '#C5A66B', brown: '#382E25', taupe: '#B5A58F', muted: '#6F6354',
  sand: '#EFE6D5', ok: '#4a7329', warn: '#A85716', merah: '#9A3B28',
};

type Sub = 'hari' | 'pustaka' | 'cetak' | 'event';
type Urut = 'terbaru' | 'belum' | 'judul';

type Props = {
  nama: string; noHp: string; kota: string | null;
  konten: Konten[]; event: EventMitra[];
};

const kartu = { background: C.cream, border: `1px solid ${C.taupe}66` };
const inputCls = 'w-full rounded-xl px-4 py-3 text-sm outline-none';
const inputStyle = { background: '#fff', border: `1px solid ${C.taupe}88`, color: C.brown };

const HARI_PENDEK = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

export default function MitraMateri({ nama, noHp, kota, konten, event }: Props) {
  const router = useRouter();
  const [sub, setSub] = useState<Sub>('hari');
  const [saringJenis, setSaringJenis] = useState('semua');
  const [saringFormat, setSaringFormat] = useState('semua');
  const [urut, setUrut] = useState<Urut>('belum');
  const [sibuk, setSibuk] = useState('');
  const [pesan, setPesan] = useState<{ tipe: 'ok' | 'err'; teks: string } | null>(null);
  const [disalin, setDisalin] = useState('');

  // form pengajuan acara
  const [evJenis, setEvJenis] = useState('corporate');
  const [evNama, setEvNama] = useState('');
  const [evTanggal, setEvTanggal] = useState('');
  const [evPorsi, setEvPorsi] = useState(0);
  const [evLokasi, setEvLokasi] = useState('');
  const [evKontak, setEvKontak] = useState('');
  const [evCatatan, setEvCatatan] = useState('');
  const [evBuka, setEvBuka] = useState(false);

  const mitra = { nama, noHp, kota };
  const hari = hariIniWIB();
  const kons = useMemo(() => konsistensi(konten, hari), [konten, hari]);
  const hariIni = useMemo(() => kontenHariIni(konten, hari), [konten, hari]);
  const jadwal = useMemo(() => kalender(konten, hari), [konten, hari]);

  const pustaka = useMemo(() => {
    const l = konten.filter((k) =>
      k.kategori === 'sosmed' &&
      (saringJenis === 'semua' || k.jenis === saringJenis) &&
      (saringFormat === 'semua' || k.format === saringFormat));
    const s = [...l];
    if (urut === 'judul') s.sort((a, b) => a.judul.localeCompare(b.judul));
    else if (urut === 'belum') s.sort((a, b) => Number(a.sudahDiposting) - Number(b.sudahDiposting) || a.urutan - b.urutan);
    else s.sort((a, b) => a.urutan - b.urutan);
    return s;
  }, [konten, saringJenis, saringFormat, urut]);

  const cetak = useMemo(() => konten.filter((k) => k.kategori !== 'sosmed'), [konten]);

  async function salin(k: Konten) {
    const teks = [isiCaption(k.caption, mitra), k.hashtag].filter(Boolean).join('\n\n');
    try {
      await navigator.clipboard.writeText(teks);
      setDisalin(k.id);
      setTimeout(() => setDisalin(''), 2500);
    } catch {
      setPesan({ tipe: 'err', teks: 'Peramban menolak menyalin. Tekan lama pada captionnya lalu salin manual.' });
    }
  }

  async function tandai(k: Konten, batal = false) {
    setSibuk(k.id); setPesan(null);
    try {
      const res = await fetch('/api/mitra/konten', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kontenId: k.id, aksi: batal ? 'batal' : 'tandai' }),
      });
      const json = await res.json();
      if (!json.success) { setPesan({ tipe: 'err', teks: json.error || 'Gagal menyimpan.' }); return; }
      router.refresh();
    } catch {
      setPesan({ tipe: 'err', teks: 'Gagal menghubungi server.' });
    } finally { setSibuk(''); }
  }

  async function kirimEvent() {
    setPesan(null);
    if (evNama.trim().length < 3) { setPesan({ tipe: 'err', teks: 'Tulis dulu nama atau keterangan acaranya.' }); return; }
    setSibuk('event');
    try {
      const res = await fetch('/api/mitra/event', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jenis: evJenis, namaAcara: evNama, tanggal: evTanggal, porsi: evPorsi,
          lokasi: evLokasi, kontak: evKontak, catatan: evCatatan,
        }),
      });
      const json = await res.json();
      if (!json.success) { setPesan({ tipe: 'err', teks: json.error || 'Pengajuan gagal dikirim.' }); return; }
      setEvNama(''); setEvTanggal(''); setEvPorsi(0); setEvLokasi(''); setEvKontak(''); setEvCatatan('');
      setEvBuka(false);
      setPesan({ tipe: 'ok', teks: `Pengajuan ${json.kode} terkirim. Pusat menyiapkan proposalnya, lalu dikirim balik ke kamu.` });
      router.refresh();
    } catch {
      setPesan({ tipe: 'err', teks: 'Gagal menghubungi server.' });
    } finally { setSibuk(''); }
  }

  function KartuKonten({ k }: { k: Konten }) {
    const teks = isiCaption(k.caption, mitra);
    return (
      <div className="rounded-2xl px-4 py-4 mb-2.5" style={kartu}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[14.5px] font-bold" style={{ color: C.forest }}>{k.judul}</p>
            <p className="text-[11.5px] mt-0.5" style={{ color: C.muted }}>
              {LABEL_JENIS[k.jenis] ?? k.jenis} · {LABEL_FORMAT[k.format] ?? k.format}
              {k.tanggalTayang ? ` · untuk ${tanggalID(k.tanggalTayang)}` : ' · bebas waktu'}
            </p>
          </div>
          {k.sudahDiposting && (
            <span className="shrink-0 rounded-full px-2.5 py-1 text-[10.5px] font-bold"
              style={{ background: 'rgba(94,143,52,.17)', color: C.ok }}>Sudah diposting</span>
          )}
        </div>

        {k.deskripsi && (
          <p className="text-[12.5px] mt-2" style={{ color: C.muted }}>{k.deskripsi}</p>
        )}

        {teks && (
          <div className="rounded-xl px-3.5 py-3 mt-3 whitespace-pre-wrap text-[12.5px]"
            style={{ background: C.sand, color: C.brown }}>
            {teks}
            {k.hashtag && <span style={{ color: C.green }}>{'\n\n' + k.hashtag}</span>}
          </div>
        )}

        <div className="flex flex-wrap gap-2 mt-3">
          {teks && (
            <button onClick={() => salin(k)}
              className="flex-1 min-w-[120px] rounded-full py-2.5 text-[12.5px] font-bold"
              style={{ background: C.forest, color: C.ivory }}>
              {disalin === k.id ? 'Caption tersalin' : 'Salin Caption'}
            </button>
          )}
          {k.berkasUrl ? (
            <a href={k.berkasUrl} target="_blank" rel="noopener noreferrer" download
              className="flex-1 min-w-[120px] rounded-full py-2.5 text-[12.5px] font-bold text-center"
              style={{ background: C.gold, color: C.forest }}>
              Unduh Berkas
            </a>
          ) : (
            <span className="flex-1 min-w-[120px] rounded-full py-2.5 text-[11.5px] text-center"
              style={{ background: '#fff', border: `1px dashed ${C.taupe}`, color: C.muted }}>
              Berkasnya belum diunggah pusat
            </span>
          )}
        </div>

        <button onClick={() => tandai(k, k.sudahDiposting)} disabled={sibuk === k.id}
          className="w-full rounded-full py-2.5 mt-2 text-[12.5px] font-semibold disabled:opacity-50"
          style={{ background: '#fff', border: `1px solid ${C.taupe}88`, color: k.sudahDiposting ? C.merah : C.brown }}>
          {sibuk === k.id ? 'Menyimpan…'
            : k.sudahDiposting ? 'Batalkan tanda sudah diposting' : 'Tandai Sudah Diposting'}
        </button>
      </div>
    );
  }

  return (
    <>
      <h2 className="font-serif text-2xl" style={{ color: C.forest }}>Materi &amp; Alat Jualan</h2>
      <p className="text-xs mb-3" style={{ color: C.muted }}>
        Caption di sini sudah menyisipkan namamu, nomor WhatsApp, dan kotamu — tidak perlu
        diedit lagi sebelum diposting.
      </p>

      {pesan && (
        <div className="rounded-xl px-3.5 py-3 text-[12.5px] mb-3" style={pesan.tipe === 'ok'
          ? { background: 'rgba(94,143,52,.12)', border: '1px solid rgba(94,143,52,.4)', color: '#2F4A18' }
          : { background: '#FBE9E3', border: `1px solid ${C.warn}73`, color: '#8A3F10' }}>
          {pesan.teks}
        </div>
      )}

      <div className="rounded-3xl p-5 mb-4" style={{ background: C.forest }}>
        <p className="text-[11px] tracking-[0.2em] uppercase" style={{ color: C.gold }}>Konsistensi 7 hari</p>
        <p className="font-serif text-3xl mt-1" style={{ color: C.ivory }}>
          {kons.hariTerisi} <span className="text-lg" style={{ color: C.taupe }}>dari {kons.totalHari} hari</span>
        </p>
        <p className="text-[11.5px] mt-1" style={{ color: C.taupe }}>
          {kons.beruntun > 1 ? `${kons.beruntun} hari berturut-turut. ` : ''}
          {kons.belumDipakai > 0
            ? `${kons.belumDipakai} materi di Perpustakaan belum kamu pakai.`
            : 'Semua materi sudah pernah kamu pakai.'}
        </p>
      </div>

      <div className="grid grid-cols-4 gap-1.5 mb-4">
        {([['hari', 'Hari Ini'], ['pustaka', 'Pustaka'], ['cetak', 'Katalog'], ['event', 'Event']] as const)
          .map(([id, l]) => (
            <button key={id} onClick={() => { setSub(id as Sub); setPesan(null); }}
              className="rounded-full py-2.5 text-[12px] font-bold"
              style={sub === id ? { background: C.forest, color: C.ivory } : { ...kartu, color: C.muted }}>
              {l}
            </button>
          ))}
      </div>

      {/* ---------------- HARI INI ---------------- */}
      {sub === 'hari' && (
        <>
          <p className="text-[12.5px] mb-3" style={{ color: C.muted }}>
            Tidak harus semuanya dipakai. Ambil satu yang paling cocok dengan harimu —
            sisanya tetap tersimpan di Perpustakaan.
          </p>

          {hariIni.length === 0 ? (
            <div className="rounded-2xl px-4 py-6 text-center text-sm" style={kartu}>
              <p style={{ color: C.muted }}>
                Belum ada materi yang disiapkan untuk hari ini. Lihat Perpustakaan — semua
                materi di sana bisa dipakai kapan saja.
              </p>
            </div>
          ) : hariIni.map((k) => <KartuKonten key={k.id} k={k} />)}

          <p className="text-[11px] font-bold uppercase tracking-wider mt-5 mb-2" style={{ color: C.muted }}>
            Tujuh hari ke depan
          </p>
          <p className="text-[11.5px] mb-2" style={{ color: C.muted }}>
            Hanya anjuran — kamu bebas menggeser.
          </p>
          <div className="rounded-2xl px-2 py-2" style={kartu}>
            {jadwal.map((h) => {
              const d = new Date(Date.parse(h.tanggal + 'T00:00:00Z'));
              return (
                <div key={h.tanggal} className="flex gap-3 px-2 py-2"
                  style={{ borderBottom: `1px solid ${C.taupe}2b` }}>
                  <div className="w-11 shrink-0 text-center">
                    <p className="text-[10.5px]" style={{ color: C.muted }}>{HARI_PENDEK[d.getUTCDay()]}</p>
                    <p className="text-[15px] font-bold" style={{ color: h.tanggal === hari ? C.forest : C.taupe }}>
                      {d.getUTCDate()}
                    </p>
                  </div>
                  <div className="min-w-0 flex-1 self-center">
                    {h.konten.length === 0 ? (
                      <p className="text-[12px]" style={{ color: C.taupe }}>Belum dijadwalkan</p>
                    ) : h.konten.map((k) => (
                      <p key={k.id} className="text-[12.5px]" style={{ color: C.brown }}>
                        {k.judul} <span style={{ color: C.muted }}>· {LABEL_FORMAT[k.format] ?? k.format}</span>
                      </p>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* ---------------- PERPUSTAKAAN ---------------- */}
      {sub === 'pustaka' && (
        <>
          <div className="rounded-2xl px-4 py-3.5 mb-3" style={{ background: C.sand }}>
            <p className="text-[12.5px] font-bold mb-1" style={{ color: C.brown }}>Isinya apa saja, dan cara memakainya</p>
            <ol className="text-[12px] space-y-1" style={{ color: C.brown }}>
              <li>1. Pilih materi yang cocok — saring per jenis atau format di bawah.</li>
              <li>2. Salin caption. Nama dan nomor WhatsApp-mu sudah tertulis otomatis.</li>
              <li>3. Unduh berkasnya, lalu unggah ke akunmu seperti biasa.</li>
              <li>4. Tandai sudah diposting, supaya hitungan konsistensimu jalan dan kamu tahu
                materi mana yang belum terpakai.</li>
            </ol>
          </div>

          <div className="flex flex-wrap gap-2 mb-3">
            <select value={saringJenis} onChange={(e) => setSaringJenis(e.target.value)}
              aria-label="Saring jenis" className="flex-1 min-w-[120px] rounded-xl px-3 py-2.5 text-[12.5px]"
              style={inputStyle}>
              <option value="semua">Jenis: Semua</option>
              {Object.entries(LABEL_JENIS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <select value={saringFormat} onChange={(e) => setSaringFormat(e.target.value)}
              aria-label="Saring format" className="flex-1 min-w-[120px] rounded-xl px-3 py-2.5 text-[12.5px]"
              style={inputStyle}>
              <option value="semua">Format: Semua</option>
              {Object.entries(LABEL_FORMAT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <select value={urut} onChange={(e) => setUrut(e.target.value as Urut)}
              aria-label="Urutkan" className="flex-1 min-w-[140px] rounded-xl px-3 py-2.5 text-[12.5px]"
              style={inputStyle}>
              <option value="belum">Urut: Belum diposting dulu</option>
              <option value="terbaru">Urut: Terbaru</option>
              <option value="judul">Urut: Judul</option>
            </select>
          </div>

          {pustaka.length === 0 ? (
            <div className="rounded-2xl px-4 py-6 text-center text-sm" style={kartu}>
              <p style={{ color: C.muted }}>Tidak ada materi pada saringan ini.</p>
            </div>
          ) : pustaka.map((k) => <KartuKonten key={k.id} k={k} />)}
        </>
      )}

      {/* ---------------- KATALOG & FLYER ---------------- */}
      {sub === 'cetak' && (
        <>
          <div className="rounded-2xl px-4 py-3.5 mb-3" style={{ background: C.sand }}>
            <p className="text-[12.5px]" style={{ color: C.brown }}>
              <b>Beda dengan Perpustakaan:</b> yang di sini bukan untuk diposting, melainkan
              untuk dikirim langsung ke pelanggan atau dicetak. <b>Flyer kamu cetak sendiri</b> —
              bawa berkas PDF-nya ke percetakan terdekat, atau cetak di rumah pada kertas biasa.
            </p>
          </div>

          {cetak.length === 0 ? (
            <div className="rounded-2xl px-4 py-6 text-center text-sm" style={kartu}>
              <p style={{ color: C.muted }}>Belum ada katalog atau flyer yang diunggah pusat.</p>
            </div>
          ) : cetak.map((k) => (
            <div key={k.id} className="rounded-2xl px-4 py-4 mb-2.5" style={kartu}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[14.5px] font-bold" style={{ color: C.forest }}>{k.judul}</p>
                  <p className="text-[11.5px] mt-0.5" style={{ color: C.muted }}>
                    {k.kategori === 'flyer' ? 'Flyer — untuk dicetak' : 'Katalog — untuk dikirim'}
                    {' · '}{LABEL_FORMAT[k.format] ?? k.format}
                  </p>
                </div>
              </div>
              {k.deskripsi && <p className="text-[12.5px] mt-2" style={{ color: C.muted }}>{k.deskripsi}</p>}
              {k.berkasUrl ? (
                <a href={k.berkasUrl} target="_blank" rel="noopener noreferrer" download
                  className="block w-full rounded-full py-2.5 mt-3 text-[12.5px] font-bold text-center"
                  style={{ background: C.forest, color: C.ivory }}>
                  {k.kategori === 'flyer' ? 'Unduh untuk Dicetak' : 'Unduh Katalog'}
                </a>
              ) : (
                <p className="rounded-full py-2.5 mt-3 text-[11.5px] text-center"
                  style={{ background: '#fff', border: `1px dashed ${C.taupe}`, color: C.muted }}>
                  Berkasnya belum diunggah pusat
                </p>
              )}
            </div>
          ))}
        </>
      )}

      {/* ---------------- EVENT & HAMPERS ---------------- */}
      {sub === 'event' && (
        <>
          <div className="rounded-2xl px-4 py-3.5 mb-3" style={{ background: C.sand }}>
            <p className="text-[12.5px] mb-2" style={{ color: C.brown }}>
              Dapat tawaran pesanan besar — kantor, pernikahan, ulang tahun, hampers? Ajukan di
              sini; pusat yang menyiapkan proposal penawarannya untukmu.
            </p>
            <ol className="text-[12px] space-y-1" style={{ color: C.brown }}>
              <li>1. Isi keterangan acaranya sedetail yang kamu tahu.</li>
              <li>2. Pusat menyiapkan proposal lengkap dengan harga dan pilihan paket.</li>
              <li>3. Proposalnya dikirim balik ke kamu — <b>kamu yang meneruskan ke calon
                pelanggan</b>, jadi hubungannya tetap denganmu.</li>
              <li>4. Kalau deal, pusat menyiapkan produksinya dan komisimu tetap jalan.</li>
            </ol>
            <p className="text-[12px] mt-2" style={{ color: C.brown }}>
              <b>Komisimu sama seperti pesanan biasa</b> — tidak dikurangi karena acaranya besar.
              Setelah acara selesai ada cashback tambahan yang masuk sebagai saldo belanjamu.
              Besarannya ditentukan admin per acara.
            </p>
          </div>

          {!evBuka ? (
            <button onClick={() => setEvBuka(true)}
              className="w-full rounded-full py-3.5 text-sm font-bold mb-4"
              style={{ background: C.gold, color: C.forest }}>
              Ajukan Permintaan Proposal
            </button>
          ) : (
            <div className="rounded-2xl px-4 py-4 mb-4" style={kartu}>
              <label className="text-[11px] block mb-1" style={{ color: C.muted }} htmlFor="evJenis">Jenis acara</label>
              <select id="evJenis" value={evJenis} onChange={(e) => setEvJenis(e.target.value)}
                className={`${inputCls} mb-3`} style={inputStyle}>
                {Object.entries(LABEL_JENIS_EVENT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>

              <label className="text-[11px] block mb-1" style={{ color: C.muted }} htmlFor="evNama">
                Nama atau keterangan acara
              </label>
              <input id="evNama" value={evNama} onChange={(e) => setEvNama(e.target.value)}
                placeholder="mis. Syukuran kantor PT Surya Jaya" className={`${inputCls} mb-3`} style={inputStyle} />

              <div className="flex gap-2 mb-3">
                <div className="flex-1">
                  <label className="text-[11px] block mb-1" style={{ color: C.muted }} htmlFor="evTgl">Tanggal acara</label>
                  <input id="evTgl" type="date" min={hari} value={evTanggal}
                    onChange={(e) => setEvTanggal(e.target.value)} className={inputCls} style={inputStyle} />
                </div>
                <div className="flex-1">
                  <label className="text-[11px] block mb-1" style={{ color: C.muted }} htmlFor="evPorsi">Perkiraan porsi</label>
                  <input id="evPorsi" type="number" inputMode="numeric" min={0} value={evPorsi || ''}
                    placeholder="mis. 200"
                    onChange={(e) => setEvPorsi(Math.max(0, Number(e.target.value) || 0))}
                    className={`${inputCls} qty-mitra`} style={inputStyle} />
                </div>
              </div>

              <label className="text-[11px] block mb-1" style={{ color: C.muted }} htmlFor="evLok">Lokasi</label>
              <input id="evLok" value={evLokasi} onChange={(e) => setEvLokasi(e.target.value)}
                placeholder="mis. Gedung Serbaguna, Gresik" className={`${inputCls} mb-3`} style={inputStyle} />

              <label className="text-[11px] block mb-1" style={{ color: C.muted }} htmlFor="evKontak">
                Kontak calon pelanggan (opsional)
              </label>
              <input id="evKontak" value={evKontak} onChange={(e) => setEvKontak(e.target.value)}
                placeholder="mis. Bu Dina, HRD" className={`${inputCls} mb-3`} style={inputStyle} />

              <label className="text-[11px] block mb-1" style={{ color: C.muted }} htmlFor="evCtn">
                Keterangan lain
              </label>
              <textarea id="evCtn" rows={3} value={evCatatan} onChange={(e) => setEvCatatan(e.target.value)}
                placeholder="mis. minta kemasan botol kecil, ada logo perusahaan di stiker"
                className={inputCls} style={inputStyle} />

              <p className="text-[11px] mt-2" style={{ color: C.muted }}>
                Makin detail keterangannya, makin cepat proposalnya jadi — pusat tidak perlu
                bertanya balik.
              </p>

              <div className="flex gap-2 mt-3">
                <button onClick={kirimEvent} disabled={sibuk === 'event'}
                  className="flex-1 rounded-full py-3 text-[13px] font-bold disabled:opacity-50"
                  style={{ background: C.gold, color: C.forest }}>
                  {sibuk === 'event' ? 'Mengirim…' : 'Kirim Pengajuan'}
                </button>
                <button onClick={() => setEvBuka(false)}
                  className="rounded-full px-5 py-3 text-[13px] font-semibold"
                  style={{ background: '#fff', border: `1px solid ${C.taupe}88`, color: C.brown }}>
                  Batal
                </button>
              </div>
            </div>
          )}

          <p className="text-[11px] font-bold uppercase tracking-wider mb-2" style={{ color: C.muted }}>
            Pengajuanku
          </p>
          {event.length === 0 ? (
            <div className="rounded-2xl px-4 py-6 text-center text-sm" style={kartu}>
              <p style={{ color: C.muted }}>Belum ada pengajuan acara.</p>
            </div>
          ) : event.map((e) => (
            <div key={e.id} className="rounded-2xl px-4 py-4 mb-2.5" style={kartu}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[14.5px] font-bold" style={{ color: C.forest }}>{e.namaAcara}</p>
                  <p className="text-[11.5px]" style={{ color: C.muted }}>
                    {e.kode} · {LABEL_JENIS_EVENT[e.jenis] ?? e.jenis}
                    {e.tanggalAcara ? ` · ${tanggalID(e.tanggalAcara)}` : ''}
                    {e.perkiraanPorsi ? ` · ±${e.perkiraanPorsi} porsi` : ''}
                  </p>
                </div>
                <span className="shrink-0 rounded-full px-2.5 py-1 text-[10.5px] font-bold"
                  style={e.status === 'deal' ? { background: 'rgba(94,143,52,.17)', color: C.ok }
                    : e.status === 'batal' ? { background: '#FBE9E3', color: C.merah }
                    : { background: C.sand, color: C.brown }}>
                  {LABEL_STATUS_EVENT[e.status]}
                </span>
              </div>

              {e.catatanAdmin && (
                <p className="text-[12px] mt-2 rounded-xl px-3 py-2" style={{ background: C.sand, color: C.brown }}>
                  Dari pusat: {e.catatanAdmin}
                </p>
              )}

              {e.proposalUrl && (
                <a href={e.proposalUrl} target="_blank" rel="noopener noreferrer"
                  className="block w-full rounded-full py-2.5 mt-3 text-[12.5px] font-bold text-center"
                  style={{ background: C.forest, color: C.ivory }}>
                  Buka Proposal — teruskan ke calon pelangganmu
                </a>
              )}

              {e.cashbackDibayar && (
                <p className="text-[12px] mt-2" style={{ color: C.ok }}>
                  Cashback {rp(e.cashback)} sudah masuk ke saldomu.
                </p>
              )}
            </div>
          ))}
        </>
      )}
    </>
  );
}
