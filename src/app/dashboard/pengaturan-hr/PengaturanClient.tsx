'use client';

import { useCallback, useEffect, useState } from 'react';
import { AdminLayout } from '@/components/AdminLayout';
import { PENJELASAN_PARAMETER, PENJELASAN_BONUS_MODE, type Cabang, type ItemSop, type ParameterPayroll } from '@/lib/hr-master';

const kartu = 'rounded-2xl bg-white border border-gray-200 p-4';
const tombol = 'rounded-xl px-3.5 py-2 text-xs font-bold transition-colors disabled:opacity-50';
const kendali = 'rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm';

type Tab = 'parameter' | 'sop' | 'cabang';

const PRORATA: { nilai: string; label: string; jelas: string }[] = [
  { nilai: 'tidak', label: 'Tidak diprorata', jelas: 'Gaji pokok sebulan penuh walau masuk tanggal 20. Ini perilaku sistem sejak awal.' },
  { nilai: 'hari_kerja', label: 'Sebanding hari kerja', jelas: 'Gaji pokok dikalikan hari kerja terjadwal dibagi pembagi upah harian.' },
  { nilai: 'hari_kalender', label: 'Sebanding hari kalender', jelas: 'Gaji pokok dikalikan sisa hari dalam bulan sejak tanggal masuk.' },
];

export default function PengaturanClient() {
  const [tab, setTab] = useState<Tab>('parameter');
  const [parameter, setParameter] = useState<ParameterPayroll | null>(null);
  const [sop, setSop] = useState<ItemSop[]>([]);
  const [cabang, setCabang] = useState<Cabang[]>([]);
  const [muat, setMuat] = useState(true);
  const [sibuk, setSibuk] = useState(false);
  const [pesan, setPesan] = useState<{ tipe: 'ok' | 'err'; teks: string } | null>(null);
  const [sopBaru, setSopBaru] = useState('');
  const [cabangEdit, setCabangEdit] = useState<Partial<Cabang> | null>(null);

  const ambil = useCallback(async () => {
    setMuat(true);
    try {
      const res = await fetch('/api/hr/master');
      const json = await res.json();
      if (!json.success) setPesan({ tipe: 'err', teks: json.error || 'Gagal memuat.' });
      else {
        setParameter(json.parameter as ParameterPayroll);
        setSop(json.sop as ItemSop[]);
        setCabang(json.cabang as Cabang[]);
      }
    } catch {
      setPesan({ tipe: 'err', teks: 'Gagal menghubungi server.' });
    } finally {
      setMuat(false);
    }
  }, []);

  useEffect(() => { ambil(); }, [ambil]);

  async function simpan(bagian: string, data: Record<string, unknown>) {
    setSibuk(true);
    setPesan(null);
    try {
      const res = await fetch('/api/hr/master', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bagian, data }),
      });
      const json = await res.json();
      if (!json.success) { setPesan({ tipe: 'err', teks: json.error || 'Gagal menyimpan.' }); return false; }
      setPesan({ tipe: 'ok', teks: 'Tersimpan.' });
      await ambil();
      return true;
    } catch {
      setPesan({ tipe: 'err', teks: 'Gagal menghubungi server.' });
      return false;
    } finally {
      setSibuk(false);
    }
  }

  const tabKelas = (t: Tab) =>
    `${tombol} ${tab === t ? 'bg-[#173F32] text-white' : 'bg-[#eee9df] text-[#382E25]'}`;

  return (
    <AdminLayout title="Pengaturan HR">
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <button type="button" className={tabKelas('parameter')} onClick={() => setTab('parameter')}>
            Parameter payroll
          </button>
          <button type="button" className={tabKelas('sop')} onClick={() => setTab('sop')}>
            Item SOP ({sop.filter((s) => s.aktif).length} aktif)
          </button>
          <button type="button" className={tabKelas('cabang')} onClick={() => setTab('cabang')}>
            Cabang & geofence ({cabang.length})
          </button>
        </div>

        {pesan && (
          <div className={`rounded-2xl p-4 text-sm ${
            pesan.tipe === 'ok'
              ? 'bg-[#e6f0e6] text-[#2f5d3a] border border-[#c8ddc9]'
              : 'bg-[#f7e2dd] text-[#9A3B28] border border-[#eccabf]'
          }`}>{pesan.teks}</div>
        )}

        {muat && <div className={`${kartu} text-sm text-[#6F6354]`}>Memuat…</div>}

        {/* ======================= PARAMETER PAYROLL ======================= */}
        {!muat && tab === 'parameter' && parameter && (
          <form
            className={kartu}
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              const data: Record<string, unknown> = {};
              for (const k of Object.keys(PENJELASAN_PARAMETER)) data[k] = fd.get(k);
              data.bonus_disiplin_aktif = fd.get('bonus_disiplin_aktif') === 'on';
              data.proration_mode = fd.get('proration_mode');
              data.bonus_mode = fd.get('bonus_mode');
              data.bonus_tingkat = fd.get('bonus_tingkat');
              data.sop_batas_jam = fd.get('sop_batas_jam');
              data.telat_hanguskan_semua = fd.get('telat_hanguskan_semua') === 'on';
              simpan('parameter', data);
            }}
          >
            <p className="mb-3 text-sm text-[#6F6354]">
              Angka-angka yang menentukan isi slip gaji. Nilai di sini berlaku untuk semua karyawan; yang diisi di kartu karyawan menimpanya untuk orang itu saja.
            </p>

            <div className="grid gap-3 sm:grid-cols-2">
              {Object.entries(PENJELASAN_PARAMETER).map(([k, p]) => (
                <div key={k}>
                  <label className="block text-xs font-bold text-[#382E25]" htmlFor={k}>
                    {p.label} <span className="font-normal text-[#6F6354]">({p.satuan})</span>
                  </label>
                  <input
                    id={k} name={k} type="number" min={0} inputMode="numeric"
                    className={`${kendali} mt-1 w-full`}
                    defaultValue={String((parameter as unknown as Record<string, number>)[k] ?? 0)}
                  />
                  <p className="mt-1 text-[11px] leading-snug text-[#6F6354]">{p.jelas}</p>
                </div>
              ))}
            </div>

            <label className="mt-4 flex items-center gap-2 text-sm text-[#382E25]">
              <input type="checkbox" name="bonus_disiplin_aktif" defaultChecked={parameter.bonus_disiplin_aktif} />
              Bonus disiplin aktif
            </label>

            <div className="mt-4 rounded-xl bg-[#faf7f0] p-3">
              <p className="text-xs font-bold text-[#382E25]">Cara bonus disiplin dinilai</p>
              <div className="mt-2 space-y-1.5">
                {Object.entries(PENJELASAN_BONUS_MODE).map(([nilai, o]) => (
                  <label key={nilai} className="flex items-start gap-2 text-sm text-[#382E25]">
                    <input
                      type="radio" name="bonus_mode" value={nilai}
                      defaultChecked={(parameter.bonus_mode ?? 'bulanan') === nilai}
                      className="mt-1"
                    />
                    <span>
                      <span className="font-bold">{o.label}</span>
                      <span className="block text-[11px] text-[#6F6354]">{o.jelas}</span>
                    </span>
                  </label>
                ))}
              </div>

              <label className="mt-3 flex items-start gap-2 text-sm text-[#382E25]">
                <input
                  type="checkbox" name="telat_hanguskan_semua" className="mt-1"
                  defaultChecked={parameter.telat_hanguskan_semua ?? true}
                />
                <span>
                  <span className="font-bold">Telat melewati jatah menghanguskan seluruh bonus</span>
                  <span className="block text-[11px] text-[#6F6354]">
                    Mode dua pilar. Dicentang: bonus penuh hanya untuk yang tertib datangnya — sekali
                    melewati jatah mingguan atau batas menit, bagian laporan ikut hangus. Tidak
                    dicentang: bagian laporan tetap bisa dikejar sampai akhir bulan meski absensinya
                    sudah lewat.
                  </span>
                </span>
              </label>

              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-[#382E25]" htmlFor="bonus_tingkat">
                    Jenjang bonus mingguan <span className="font-normal text-[#6F6354]">(persen)</span>
                  </label>
                  <input
                    id="bonus_tingkat" name="bonus_tingkat" type="text" inputMode="numeric"
                    className={`${kendali} mt-1 w-full`}
                    defaultValue={(parameter.bonus_tingkat ?? [100, 60, 30, 0]).join(', ')}
                  />
                  <p className="mt-1 text-[11px] leading-snug text-[#6F6354]">
                    Persen bonus minggu itu menurut jumlah <b>hari</b> tidak tertib: angka pertama untuk nol hari,
                    berikutnya satu hari, dan seterusnya. Harus menurun. <b>100, 60, 30, 0</b> berarti satu hari
                    buruk menyisakan 60%, bukan nol — tanpa jenjang tengah, telat enam menit dan telat sejam
                    sama-sama menghanguskan semuanya.
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#382E25]" htmlFor="sop_batas_jam">
                    Batas submit laporan SOP <span className="font-normal text-[#6F6354]">(HH:MM, WIB)</span>
                  </label>
                  <input
                    id="sop_batas_jam" name="sop_batas_jam" type="text" placeholder="kosong = tidak dinilai"
                    className={`${kendali} mt-1 w-full`}
                    defaultValue={parameter.sop_batas_jam ?? ''}
                  />
                  <p className="mt-1 text-[11px] leading-snug text-[#6F6354]">
                    Laporan yang disubmit lewat jam ini dihitung satu hari tidak tertib. Kosongkan bila belum
                    mau dinilai. Yang dicatat adalah submit <b>pertama</b> hari itu — mengoreksi centang
                    setelah melapor bukan keterlambatan melapor.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-4 rounded-xl bg-[#faf7f0] p-3">
              <p className="text-xs font-bold text-[#382E25]">
                Karyawan bulanan yang masuk atau berhenti di tengah bulan
              </p>
              <p className="mt-1 text-[11px] text-[#A85716]">
                Sekarang mereka menerima gaji pokok sebulan penuh. Ini merugikan usaha, bukan karyawan —
                tapi cara memproratanya keputusanmu, jadi tidak kuubah sendiri.
              </p>
              <div className="mt-2 space-y-1.5">
                {PRORATA.map((o) => (
                  <label key={o.nilai} className="flex items-start gap-2 text-sm text-[#382E25]">
                    <input
                      type="radio" name="proration_mode" value={o.nilai}
                      defaultChecked={parameter.proration_mode === o.nilai}
                      className="mt-1"
                    />
                    <span>
                      <span className="font-bold">{o.label}</span>
                      <span className="block text-[11px] text-[#6F6354]">{o.jelas}</span>
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <button type="submit" disabled={sibuk} className={`${tombol} mt-4 bg-[#173F32] text-white`}>
              {sibuk ? 'Menyimpan…' : 'Simpan parameter'}
            </button>
          </form>
        )}

        {/* ============================ ITEM SOP ============================ */}
        {!muat && tab === 'sop' && (
          <div className={kartu}>
            <p className="mb-3 text-sm text-[#6F6354]">
              Jumlah item aktif menentukan besar erosi tunjangan kinerja. Item lama tidak dihapus,
              hanya dinonaktifkan — catatan SOP bulan lalu menunjuk id-nya, dan slip yang sudah
              dibayar harus tetap bisa dijelaskan.
            </p>

            <ul className="divide-y divide-gray-100">
              {sop.map((item) => (
                <li key={item.id} className="flex flex-wrap items-center gap-2 py-2">
                  <input
                    type="number" aria-label={`Urutan ${item.teks}`}
                    className={`${kendali} w-16`} defaultValue={item.urutan}
                    onBlur={(e) => {
                      const u = Number(e.target.value);
                      if (u !== item.urutan) simpan('sop', { id: item.id, teks: item.teks, urutan: u, aktif: item.aktif });
                    }}
                  />
                  <input
                    aria-label={`Teks SOP ${item.urutan}`}
                    className={`${kendali} min-w-0 grow`} defaultValue={item.teks}
                    onBlur={(e) => {
                      const t = e.target.value.trim();
                      if (t && t !== item.teks) simpan('sop', { id: item.id, teks: t, urutan: item.urutan, aktif: item.aktif });
                    }}
                  />
                  {!item.aktif && (
                    <span className="rounded-lg bg-gray-100 px-2 py-0.5 text-[11px] font-bold text-gray-500">
                      nonaktif
                    </span>
                  )}
                  {item.aktif ? (
                    <button
                      type="button" disabled={sibuk}
                      className={`${tombol} bg-[#f7e2dd] text-[#9A3B28]`}
                      onClick={() => simpan('sop-nonaktif', { id: item.id })}
                    >
                      Nonaktifkan
                    </button>
                  ) : (
                    <button
                      type="button" disabled={sibuk}
                      className={`${tombol} bg-[#eee9df] text-[#382E25]`}
                      onClick={() => simpan('sop', { id: item.id, teks: item.teks, urutan: item.urutan, aktif: true })}
                    >
                      Aktifkan
                    </button>
                  )}
                </li>
              ))}
            </ul>

            <div className="mt-3 flex flex-wrap gap-2 border-t border-gray-100 pt-3">
              <input
                aria-label="Teks item SOP baru"
                className={`${kendali} min-w-0 grow`}
                placeholder="Item SOP baru"
                value={sopBaru}
                onChange={(e) => setSopBaru(e.target.value)}
              />
              <button
                type="button" disabled={sibuk || sopBaru.trim().length < 3}
                className={`${tombol} bg-[#173F32] text-white`}
                onClick={async () => {
                  const ok = await simpan('sop', {
                    teks: sopBaru, urutan: (sop.at(-1)?.urutan ?? 0) + 1, aktif: true,
                  });
                  if (ok) setSopBaru('');
                }}
              >
                Tambah
              </button>
            </div>
          </div>
        )}

        {/* =========================== CABANG =========================== */}
        {!muat && tab === 'cabang' && (
          <div className={kartu}>
            <p className="mb-3 text-sm text-[#6F6354]">
              Titik dan radius di sini yang dipakai memeriksa lokasi saat karyawan absen.
              Cabang tanpa titik belum bisa dipakai absen — dan sekarang pesannya menyebut itu,
              bukan sekadar menolak.
            </p>

            <ul className="divide-y divide-gray-100">
              {cabang.map((c) => (
                <li key={c.id} className="py-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-[#173F32]">{c.nama}</span>
                    {c.lat === null && (
                      <span className="rounded-lg bg-[#f7e2dd] px-2 py-0.5 text-[11px] font-bold text-[#9A3B28]">
                        belum ada titik
                      </span>
                    )}
                    {!c.aktif && (
                      <span className="rounded-lg bg-gray-100 px-2 py-0.5 text-[11px] font-bold text-gray-500">
                        nonaktif
                      </span>
                    )}
                    <span className="text-xs text-[#6F6354]">
                      {c.jumlahKaryawan} karyawan · radius {c.radius_m} m
                    </span>
                    <span className="grow" />
                    <button
                      type="button" className={`${tombol} bg-[#eee9df] text-[#382E25]`}
                      onClick={() => setCabangEdit(cabangEdit?.id === c.id ? null : c)}
                    >
                      {cabangEdit?.id === c.id ? 'Batal' : 'Ubah'}
                    </button>
                  </div>
                  {c.alamat && <p className="text-xs text-[#6F6354]">{c.alamat}</p>}
                </li>
              ))}
            </ul>

            <div className="mt-3 border-t border-gray-100 pt-3">
              <button
                type="button" className={`${tombol} bg-[#eee9df] text-[#382E25]`}
                onClick={() => setCabangEdit(cabangEdit && !cabangEdit.id ? null : { nama: '', radius_m: 100, aktif: true })}
              >
                + Cabang baru
              </button>
            </div>

            {cabangEdit && (
              <form
                className="mt-3 rounded-xl bg-[#faf7f0] p-3"
                onSubmit={async (e) => {
                  e.preventDefault();
                  const fd = new FormData(e.currentTarget);
                  const lat = String(fd.get('lat') || '').trim();
                  const lng = String(fd.get('lng') || '').trim();
                  const ok = await simpan('cabang', {
                    id: cabangEdit.id,
                    nama: fd.get('nama'),
                    alamat: fd.get('alamat'),
                    lat: lat === '' ? null : Number(lat),
                    lng: lng === '' ? null : Number(lng),
                    radius_m: Number(fd.get('radius_m')),
                    aktif: fd.get('aktif') === 'on',
                  });
                  if (ok) setCabangEdit(null);
                }}
              >
                <div className="grid gap-2 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold text-[#382E25]" htmlFor="c-nama">Nama cabang</label>
                    <input id="c-nama" name="nama" required className={`${kendali} mt-1 w-full`} defaultValue={cabangEdit.nama || ''} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#382E25]" htmlFor="c-alamat">Alamat</label>
                    <input id="c-alamat" name="alamat" className={`${kendali} mt-1 w-full`} defaultValue={cabangEdit.alamat || ''} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#382E25]" htmlFor="c-lat">Lintang (lat)</label>
                    <input id="c-lat" name="lat" className={`${kendali} mt-1 w-full`} defaultValue={cabangEdit.lat ?? ''} placeholder="-7.1554" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#382E25]" htmlFor="c-lng">Bujur (lng)</label>
                    <input id="c-lng" name="lng" className={`${kendali} mt-1 w-full`} defaultValue={cabangEdit.lng ?? ''} placeholder="112.6511" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#382E25]" htmlFor="c-radius">Radius (meter)</label>
                    <input id="c-radius" name="radius_m" type="number" min={10} max={5000} className={`${kendali} mt-1 w-full`} defaultValue={cabangEdit.radius_m ?? 100} />
                  </div>
                  <label className="flex items-end gap-2 text-sm text-[#382E25]">
                    <input type="checkbox" name="aktif" defaultChecked={cabangEdit.aktif !== false} className="mb-2.5" />
                    <span className="mb-2">Aktif</span>
                  </label>
                </div>
                <p className="mt-2 text-[11px] text-[#6F6354]">
                  Titik bisa dikosongkan dulu. Ambil koordinatnya dari Google Maps: klik kanan di lokasi kedai,
                  angka pertama lintang, angka kedua bujur.
                </p>
                <button type="submit" disabled={sibuk} className={`${tombol} mt-2 bg-[#173F32] text-white`}>
                  {sibuk ? 'Menyimpan…' : 'Simpan cabang'}
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
