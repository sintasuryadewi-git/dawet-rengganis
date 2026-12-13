'use client';

import { useMemo, useState } from 'react';

const C = {
  forest: '#173F32', green: '#496B4E', ivory: '#F7F3E9',
  cream: '#FFFDF7', gold: '#C5A66B', brown: '#382E25', taupe: '#B5A58F',
};
const KOMISI = 1500;
const KOMISI_BORONG = 2000;
const AMBANG = 100;
const WA = '6285231954540';

const rp = (n: number) => 'Rp' + Math.round(n || 0).toLocaleString('id-ID');
const namaBulan = (p: string) => {
  const [y, m] = p.split('-').map(Number);
  const nm = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
  return `${nm[m - 1]} ${y}`;
};

function badgeFor(pct: number) {
  if (pct >= 100) return { emoji: '🏆', label: 'Target Tercapai', note: 'Luar biasa. Kamu menutup target bulan ini.' };
  if (pct >= 75) return { emoji: '🚀', label: 'Hampir Sampai', note: 'Tinggal sedikit lagi — jaga ritmenya.' };
  if (pct >= 50) return { emoji: '⭐', label: 'Setengah Jalan', note: 'Separuh target sudah lewat. Konsisten ya.' };
  if (pct >= 25) return { emoji: '🔥', label: 'Mulai Panas', note: 'Momentumnya sudah terbentuk.' };
  return { emoji: '🌱', label: 'Baru Mulai', note: 'Langkah pertama paling menentukan.' };
}

type Props = {
  nama: string;
  kota: string | null;
  noHp: string;
  periode: string;
  initial: { target_omset: number; harga_per_botol: number; botol_terjual: number };
  hargaRata: number;
  /** Saat dipakai sebagai tab di dalam dashboard baru, kerangka halaman
   *  dan header disembunyikan agar tidak dobel. */
  tanpaKerangka?: boolean;
};

export default function MitraDashboard({ nama, kota, noHp, periode, initial, hargaRata, tanpaKerangka }: Props) {
  const [targetOmset, setTargetOmset] = useState(initial.target_omset || 5_000_000);
  const [harga, setHarga] = useState(initial.harga_per_botol || hargaRata || 15000);
  const [terjual, setTerjual] = useState(initial.botol_terjual || 0);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [tab, setTab] = useState<'po' | 'affiliate' | 'resell'>('po');

  const hitung = useMemo(() => {
    const h = Math.max(harga, 1);
    const botolBulan = Math.ceil(targetOmset / h);
    const botolHari = Math.ceil(botolBulan / 30);
    const botolMinggu = Math.ceil(botolBulan / 4);
    const komisi = botolBulan * KOMISI;
    const pct = botolBulan > 0 ? Math.min(100, Math.round((terjual / botolBulan) * 100)) : 0;
    const sisa = Math.max(0, botolBulan - terjual);
    return { botolBulan, botolHari, botolMinggu, komisi, pct, sisa };
  }, [targetOmset, harga, terjual]);

  const badge = badgeFor(hitung.pct);

  async function simpan() {
    setSaving(true);
    setMsg('');
    try {
      const res = await fetch('/api/mitra/target', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target_omset: targetOmset, harga_per_botol: harga, botol_terjual: terjual }),
      });
      const json = await res.json();
      setMsg(json.success ? 'Tersimpan.' : (json.error || 'Gagal menyimpan.'));
    } catch {
      setMsg('Gagal menghubungi server.');
    } finally {
      setSaving(false);
    }
  }

  const card = { background: C.cream, border: `1px solid ${C.taupe}55` };
  const inputCls = 'w-full rounded-xl px-4 py-3 text-sm outline-none';
  const inputStyle = { background: '#fff', border: `1px solid ${C.taupe}66`, color: C.brown };

  const strategi = {
    po: {
      judul: 'Open Order (PO terjadwal)',
      intro: `Cocok untuk target ${hitung.botolBulan.toLocaleString('id-ID')} botol/bulan tanpa perlu stok. Kamu kumpulkan pesanan dulu, baru diteruskan ke dapur kami.`,
      langkah: [
        `Tetapkan 2 hari PO tetap tiap minggu — target ~${Math.ceil(hitung.botolMinggu / 2).toLocaleString('id-ID')} botol per batch.`,
        'Broadcast H-1 ke status WA & grup keluarga/RT/kantor, sertakan katalog dan batas waktu pesan.',
        'Tutup PO di jam yang sama tiap batch supaya pelanggan hafal ritmenya.',
        'Rekap pesanan (varian, jumlah, alamat, jam kirim) lalu kirim ke admin.',
        `Incar pesanan besar: satu pesanan di atas ${AMBANG} botol membuat komisimu naik jadi ${rp(KOMISI_BORONG)}/botol.`,
      ],
    },
    affiliate: {
      judul: 'Affiliate (sebar link & konten)',
      intro: `Paling ringan — tidak perlu menangani pesanan satu per satu. Andalkan konsistensi konten untuk menjaring ~${hitung.botolHari} botol/hari.`,
      langkah: [
        'Ambil konten siap posting dari Grup Mitra setiap hari — jangan menunggu ide sendiri.',
        'Posting minimal 1× sehari di status WA dan 3× seminggu di feed/reels.',
        'Manfaatkan momen: cuaca panas, akhir pekan, arisan, hajatan, dan bulan Ramadan.',
        'Selalu sertakan ajakan jelas (pesan sekarang, kirim hari ini) plus link/kontakmu.',
        'Pantau performa lewat halaman Affiliate yang sudah tersedia di aplikasi.',
      ],
      link: '/affiliate/dashboard',
    },
    resell: {
      judul: 'Re-sell (ambil stok, jual sendiri)',
      intro: 'Untuk yang punya lokasi jualan atau pasar tetap. Kamu ambil produk lebih dulu lalu menjual langsung.',
      langkah: [
        `Mulai dari batch kecil, sekitar ${Math.min(hitung.botolMinggu, 50).toLocaleString('id-ID')} botol, lalu naikkan setelah pola lakunya terbaca.`,
        'Pilih titik jualan dengan lalu lintas orang: CFD, bazar, kantin kantor/sekolah, atau depan rumah di sore hari.',
        'Jaga rantai dingin dan jual di hari yang sama — kesegaran adalah nilai jual utama dawet.',
        'Catat varian tercepat laku, lalu perbesar porsinya di batch berikutnya.',
        'Skema harga khusus re-sell dibahas langsung dengan admin agar marginmu jelas sejak awal.',
      ],
    },
  } as const;

  const aktif = strategi[tab];

  const Kerangka = tanpaKerangka
    ? ({ children }: { children: React.ReactNode }) => <div className="space-y-4">{children}</div>
    : ({ children }: { children: React.ReactNode }) => (
        <main className="min-h-screen px-5 py-8" style={{ background: C.ivory }}>
          <div className="max-w-2xl mx-auto space-y-4">{children}</div>
        </main>
      );

  return (
    <Kerangka>
        {/* Header */}
        {!tanpaKerangka && <div className="rounded-3xl p-6" style={{ background: C.forest }}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] tracking-[0.25em] uppercase mb-1" style={{ color: C.gold }}>Dashboard Mitra</p>
              <h1 className="font-serif text-2xl" style={{ color: C.ivory }}>Halo, {nama}</h1>
              <p className="text-xs mt-1" style={{ color: '#F7F3E999' }}>
                {kota ? `${kota} · ` : ''}{noHp} · periode {namaBulan(periode)}
              </p>
            </div>
            <span className="shrink-0 text-[10px] font-bold px-2.5 py-1 rounded-full" style={{ background: C.gold, color: '#3A2D12' }}>
              MITRA AKTIF
            </span>
          </div>
        </div>}

        {/* Progress & badge */}
        <div className="rounded-3xl p-6" style={{ ...card }}>
          <div className="flex items-center gap-4 mb-4">
            <div className="text-4xl">{badge.emoji}</div>
            <div>
              <p className="font-serif text-xl" style={{ color: C.forest }}>{badge.label}</p>
              <p className="text-xs" style={{ color: C.taupe }}>{badge.note}</p>
            </div>
          </div>
          <div className="h-3 rounded-full overflow-hidden mb-2" style={{ background: `${C.taupe}44` }}>
            <div className="h-full transition-all duration-500" style={{ width: `${hitung.pct}%`, background: C.gold }} />
          </div>
          <div className="flex justify-between text-xs" style={{ color: C.brown }}>
            <span><b>{terjual.toLocaleString('id-ID')}</b> dari {hitung.botolBulan.toLocaleString('id-ID')} botol</span>
            <span><b>{hitung.pct}%</b></span>
          </div>
          <p className="text-[11px] mt-2" style={{ color: C.taupe }}>
            {hitung.sisa > 0
              ? `Sisa ${hitung.sisa.toLocaleString('id-ID')} botol lagi untuk menutup target bulan ini.`
              : 'Target bulan ini sudah tertutup. Silakan naikkan targetmu.'}
          </p>
        </div>

        {/* Target & hitungan */}
        <div className="rounded-3xl p-6" style={{ ...card }}>
          <h2 className="font-serif text-xl mb-1" style={{ color: C.forest }}>Targetmu bulan ini</h2>
          <p className="text-xs mb-5" style={{ color: C.taupe }}>
            Tentukan target omset, dan kami hitung berapa botol yang perlu kamu jual.
          </p>

          <label className="block text-xs font-semibold mb-1.5" style={{ color: C.taupe }}>Target omset per bulan</label>
          <input type="number" min={0} step={100000} value={targetOmset}
            onChange={(e) => setTargetOmset(Math.max(0, Number(e.target.value)))}
            className={inputCls} style={inputStyle} />
          <div className="flex gap-2 mt-2 mb-4 flex-wrap">
            {[3_000_000, 5_000_000, 10_000_000].map((v) => (
              <button key={v} onClick={() => setTargetOmset(v)}
                className="text-[11px] px-3 py-1.5 rounded-full border font-semibold"
                style={targetOmset === v
                  ? { background: C.forest, color: C.ivory, borderColor: C.forest }
                  : { background: '#fff', color: C.brown, borderColor: `${C.taupe}66` }}>
                {rp(v)}
              </button>
            ))}
          </div>

          <label className="block text-xs font-semibold mb-1.5" style={{ color: C.taupe }}>
            Harga jual rata-rata per botol
            {hargaRata > 0 && <span className="font-normal"> · rata-rata produk: {rp(hargaRata)}</span>}
          </label>
          <input type="number" min={1} step={500} value={harga}
            onChange={(e) => setHarga(Math.max(1, Number(e.target.value)))}
            className={inputCls} style={inputStyle} />

          <div className="grid grid-cols-3 gap-3 mt-5">
            <div className="rounded-2xl p-4 text-center" style={{ background: C.ivory }}>
              <p className="text-[10px] mb-1" style={{ color: C.taupe }}>Per bulan</p>
              <p className="font-serif text-xl font-bold" style={{ color: C.forest }}>{hitung.botolBulan.toLocaleString('id-ID')}</p>
              <p className="text-[10px]" style={{ color: C.taupe }}>botol</p>
            </div>
            <div className="rounded-2xl p-4 text-center" style={{ background: C.ivory }}>
              <p className="text-[10px] mb-1" style={{ color: C.taupe }}>Per minggu</p>
              <p className="font-serif text-xl font-bold" style={{ color: C.forest }}>{hitung.botolMinggu.toLocaleString('id-ID')}</p>
              <p className="text-[10px]" style={{ color: C.taupe }}>botol</p>
            </div>
            <div className="rounded-2xl p-4 text-center" style={{ background: C.forest }}>
              <p className="text-[10px] mb-1" style={{ color: C.gold }}>Per hari</p>
              <p className="font-serif text-xl font-bold" style={{ color: C.ivory }}>{hitung.botolHari.toLocaleString('id-ID')}</p>
              <p className="text-[10px]" style={{ color: '#F7F3E999' }}>botol</p>
            </div>
          </div>

          <div className="rounded-2xl p-4 mt-3 flex justify-between items-center" style={{ background: `${C.gold}22`, border: `1px solid ${C.gold}66` }}>
            <span className="text-xs font-semibold" style={{ color: C.brown }}>Estimasi komisimu</span>
            <span className="font-serif text-xl font-bold" style={{ color: C.forest }}>{rp(hitung.komisi)}</span>
          </div>
          <p className="text-[11px] mt-2" style={{ color: C.taupe }}>
            Dihitung dari komisi dasar {rp(KOMISI)}/botol. Pesanan di atas {AMBANG} botol dihargai {rp(KOMISI_BORONG)}/botol,
            jadi angka nyatamu bisa lebih tinggi. Estimasi, bukan jaminan pendapatan.
          </p>

          <div className="mt-5 pt-5" style={{ borderTop: `1px solid ${C.taupe}44` }}>
            <label className="block text-xs font-semibold mb-1.5" style={{ color: C.taupe }}>
              Sudah terjual bulan ini (isi sendiri)
            </label>
            <input type="number" min={0} value={terjual}
              onChange={(e) => setTerjual(Math.max(0, Number(e.target.value)))}
              className={inputCls} style={inputStyle} />
            <p className="text-[11px] mt-1.5" style={{ color: C.taupe }}>
              Catatan pribadimu untuk mengukur progres — belum otomatis dari sistem pesanan.
            </p>
          </div>

          {msg && <p className="text-xs mt-3" style={{ color: msg === 'Tersimpan.' ? C.green : '#C0392B' }}>{msg}</p>}

          <button onClick={simpan} disabled={saving}
            className="w-full mt-4 rounded-full py-3.5 text-sm font-bold text-white disabled:opacity-60" style={{ background: C.gold }}>
            {saving ? 'Menyimpan…' : 'Simpan Target & Progres'}
          </button>
        </div>

        {/* Strategi */}
        <div className="rounded-3xl p-6" style={{ ...card }}>
          <h2 className="font-serif text-xl mb-1" style={{ color: C.forest }}>Strategi mencapai target</h2>
          <p className="text-xs mb-4" style={{ color: C.taupe }}>Tiga cara berjualan — pilih yang paling cocok dengan keseharianmu.</p>

          <div className="grid grid-cols-3 gap-2 mb-5">
            {([['po', 'Open Order'], ['affiliate', 'Affiliate'], ['resell', 'Re-sell']] as const).map(([k, label]) => (
              <button key={k} onClick={() => setTab(k)}
                className="py-2.5 rounded-xl text-xs font-bold border"
                style={tab === k
                  ? { background: C.forest, color: C.ivory, borderColor: C.forest }
                  : { background: '#fff', color: C.brown, borderColor: `${C.taupe}66` }}>
                {label}
              </button>
            ))}
          </div>

          <h3 className="font-bold text-[15px] mb-1" style={{ color: C.forest }}>{aktif.judul}</h3>
          <p className="text-[13px] leading-relaxed mb-4" style={{ color: C.brown }}>{aktif.intro}</p>
          <ol className="space-y-2.5">
            {aktif.langkah.map((l, i) => (
              <li key={i} className="flex gap-3">
                <span className="shrink-0 w-6 h-6 rounded-full grid place-items-center text-[11px] font-bold"
                  style={{ background: `${C.gold}33`, color: C.brown }}>{i + 1}</span>
                <span className="text-[13px] leading-relaxed" style={{ color: C.brown }}>{l}</span>
              </li>
            ))}
          </ol>
          {'link' in aktif && aktif.link && (
            <a href={aktif.link} className="inline-block mt-4 text-xs font-bold underline" style={{ color: C.forest }}>
              Buka halaman Affiliate →
            </a>
          )}
        </div>

        {/* Bantuan */}
        <div className="rounded-3xl p-6 text-center" style={{ background: C.forest }}>
          <p className="text-sm mb-3" style={{ color: '#F7F3E9CC' }}>Butuh katalog terbaru atau mau tanya stok?</p>
          <a href={`https://wa.me/${WA}?text=${encodeURIComponent(`Halo admin, saya ${nama} (mitra). Mau tanya:`)}`}
            target="_blank" rel="noopener noreferrer"
            className="inline-block rounded-full px-7 py-3 text-sm font-bold text-white" style={{ background: '#25D366' }}>
            Hubungi Admin
          </a>
        </div>
    </Kerangka>
  );
}
