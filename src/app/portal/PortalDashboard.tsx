'use client';

import type { StaffDashboard } from '@/lib/hrStaff';

const rp = (n: number) => 'Rp' + Math.round(n).toLocaleString('id-ID');

function monthLabel(period: string): string {
  const [y, m] = period.split('-').map(Number);
  const nm = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  return `${nm[m - 1]} ${y}`;
}
function recentPeriods(current: string, n = 3): string[] {
  const [y, m] = current.split('-').map(Number);
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    const d = new Date(y, m - 1 - i, 1);
    out.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  }
  return out;
}

export default function PortalDashboard({ data }: { data: StaffDashboard }) {
  const { employee, period, today, payroll: p, bonus } = data;

  const statusTodayText =
    !today.scheduled
      ? 'Libur hari ini 🌴'
      : today.status === 'Hadir'
      ? `Hadir tepat waktu · masuk ${today.jamIn}`
      : today.status === 'Telat'
      ? `Telat ${today.menitTelat} menit · masuk ${today.jamIn}`
      : today.status === 'Izin' || today.status === 'Sakit' || today.status === 'Cuti'
      ? today.status
      : 'Belum absen';
  const statusTodayColor =
    today.status === 'Hadir' ? '#4a7329'
    : today.status === 'Telat' ? '#a85716'
    : !today.scheduled ? '#8a8068'
    : '#d1431f';

  const tkPct = p.tkMaks > 0 ? Math.round((p.tunjKinerja / p.tkMaks) * 100) : 0;
  const erosiTotal = p.erosiTelat + p.erosiSOP;
  const sopTodayPct = today.sopTotal > 0 ? Math.round((today.sopDone / today.sopTotal) * 100) : 0;

  return (
    <main className="min-h-screen bg-[#efe2cc] p-4 flex justify-center">
      <div className="w-full max-w-md space-y-4">
        {/* Header */}
        <div className="bg-[#0b5b3b] text-[#f7ecdc] rounded-2xl p-5">
          <p className="text-xs opacity-80">Dawet Rengganis · {employee.cabang}</p>
          <h1 className="text-xl font-bold leading-tight">Halo, {employee.nama} 👋</h1>
          <div className="flex items-center gap-2 mt-3">
            {recentPeriods(period).map((pr) => (
              <a
                key={pr}
                href={`/portal?period=${pr}`}
                className={`text-[11px] px-2.5 py-1 rounded-full border ${
                  pr === period
                    ? 'bg-[#c46a1b] border-[#c46a1b] text-white font-bold'
                    : 'border-[#f7ecdc]/40 text-[#f7ecdc]/90'
                }`}
              >
                {monthLabel(pr)}
              </a>
            ))}
          </div>
        </div>

        {/* Hari ini */}
        <div className="bg-[#fffbf3] border border-[#e6d6ba] rounded-2xl p-5">
          <p className="text-xs text-[#8a8068] mb-1">Hari ini · {today.tanggal}</p>
          <p className="text-base font-bold" style={{ color: statusTodayColor }}>
            {statusTodayText}
          </p>
          {today.scheduled && (
            <p className="text-xs text-[#8a8068] mt-0.5">
              {today.namaShift ? today.namaShift + ' · ' : ''}
              {today.shiftIn}–{today.shiftOut}
            </p>
          )}

          <div className="mt-4">
            <div className="flex justify-between text-xs mb-1">
              <span className="text-[#243528] font-medium">SOP hari ini</span>
              <span className="text-[#8a8068]">
                {today.sopDone}/{today.sopTotal}
                {today.sopApproved ? ' · ✓ tervalidasi' : today.sopSubmitted ? ' · ⏳ nunggu manager' : ''}
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-[#e6d6ba] overflow-hidden">
              <div
                className="h-full bg-[#5e8f34] transition-all"
                style={{ width: `${sopTodayPct}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 mt-4">
            <a href="/portal/clockin" className="rounded-xl bg-[#5e8f34] text-white py-2.5 text-center text-sm font-bold">
              ⏱ Absen
            </a>
            <a href="/portal/sop" className="rounded-xl bg-[#f7ecdc] border border-[#e6d6ba] text-[#243528] py-2.5 text-center text-sm font-bold">
              ✓ Isi SOP
            </a>
          </div>
          <a
            href="/portal/izin"
            className="mt-2 block rounded-xl bg-[#f7ecdc] border border-[#e6d6ba] text-[#243528] py-2.5 text-center text-sm font-bold"
          >
            📝 Ajukan izin / cuti / sakit
          </a>
        </div>

        {/* Gaji berjalan */}
        <div className="bg-[#fffbf3] border border-[#e6d6ba] rounded-2xl p-5">
          <p className="text-xs text-[#8a8068]">Estimasi gaji berjalan · {monthLabel(period)}</p>
          <p className="text-3xl font-extrabold text-[#0b5b3b] mt-1">{rp(p.netto)}</p>
          <p className="text-[11px] text-[#8a8068]">
            s/d hari ini · basis {employee.basis}
            {p.bpjs > 0 ? ` · setelah BPJS ${rp(p.bpjs)}` : ''}
          </p>

          {/* Upah dasar — dilindungi */}
          <div className="mt-4 rounded-xl bg-[rgba(94,143,52,0.1)] border border-[rgba(94,143,52,0.3)] p-3">
            <div className="flex justify-between items-center">
              <span className="text-sm font-semibold text-[#4a7329]">🔒 Upah dasar (aman)</span>
              <span className="text-sm font-bold text-[#4a7329]">{rp(p.upahDasar)}</span>
            </div>
            <p className="text-[11px] text-[#4a7329]/80 mt-0.5">
              Telat & SOP tidak pernah memotong bagian ini.
            </p>
          </div>

          {/* Tunjangan kinerja — variabel */}
          <div className="mt-3">
            <div className="flex justify-between text-sm mb-1">
              <span className="font-medium text-[#243528]">⭐ Tunjangan kinerja</span>
              <span className="font-bold text-[#c46a1b]">{rp(p.tunjKinerja)}</span>
            </div>
            <div className="h-3 rounded-full bg-[#e6d6ba] overflow-hidden">
              <div className="h-full bg-[#c46a1b] transition-all" style={{ width: `${tkPct}%` }} />
            </div>
            <p className="text-[11px] text-[#8a8068] mt-1">
              dari maks {rp(p.tkMaks)} ({tkPct}% tersisa)
            </p>
            {erosiTotal > 0 && (
              <div className="mt-2 text-[11px] text-[#d1431f] space-y-0.5">
                {p.erosiTelat > 0 && (
                  <p>− {rp(p.erosiTelat)} karena telat ({p.totalTelatMenit} mnt di atas toleransi)</p>
                )}
                {p.erosiSOP > 0 && <p>− {rp(p.erosiSOP)} karena {p.sopMissTotal} item SOP terlewat</p>}
              </div>
            )}
          </div>
        </div>

        {/* Bonus disiplin */}
        {bonus.aktif && (
          <div
            className={`rounded-2xl p-5 border ${
              bonus.onTrack
                ? 'bg-[rgba(94,143,52,0.12)] border-[rgba(94,143,52,0.4)]'
                : 'bg-[#fffbf3] border-[#e6d6ba]'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-[#243528]">🎯 Bonus disiplin</span>
              <span className="text-lg font-extrabold text-[#0b5b3b]">{rp(bonus.amount)}</span>
            </div>

            {bonus.mode === 'pilar' ? (
              <>
                {/* Dua sisi dinilai terpisah: kalau salah satu sudah
                    hangus, yang lain masih punya alasan untuk dijaga
                    sampai akhir bulan. */}
                <div className="mt-2 space-y-2">
                  {bonus.pilar.map((x) => (
                    <div
                      key={x.nama}
                      className={`rounded-xl p-3 border ${
                        x.aman
                          ? 'bg-[rgba(94,143,52,0.10)] border-[rgba(94,143,52,0.35)]'
                          : 'bg-[#fffbf3] border-[#e6d6ba]'
                      }`}
                    >
                      <div className="flex items-baseline justify-between">
                        <span className="text-xs font-bold text-[#243528]">
                          {x.aman ? '✓' : '✗'} {x.nama}
                        </span>
                        <span className={`text-sm font-extrabold ${x.aman ? 'text-[#4a7329]' : 'text-[#8a8068]'}`}>
                          {x.aman ? rp(x.bonus) : `0 dari ${rp(x.jatah)}`}
                        </span>
                      </div>
                      {x.aman ? (
                        <p className="mt-0.5 text-[11px] text-[#4a7329]">Masih aman. Jaga sampai akhir bulan.</p>
                      ) : (
                        <ul className="mt-1 list-inside list-disc space-y-0.5 text-[11px] text-[#a85716]">
                          {x.sebab.map((r, i) => <li key={i}>{r}</li>)}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
                {bonus.pilar.some((x) => !x.aman) && bonus.pilar.some((x) => x.aman) && (
                  <p className="mt-2 text-[11px] text-[#8a8068]">
                    Satu bagian memang sudah lewat bulan ini, tapi bagian satunya masih utuh —
                    itu yang masih bisa kamu jaga sampai tanggal tutup.
                  </p>
                )}
              </>
            ) : bonus.mode === 'mingguan' ? (
              <>
                {/* Yang dikejar adalah minggu ini, bukan sebulan. Minggu yang
                    sudah lewat tidak bisa diperbaiki, jadi menampilkannya
                    sebagai "sudah aman" — bukan sebagai daftar kesalahan. */}
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="text-xs text-[#6F6354]">Sudah aman dari minggu lalu</span>
                  <span className="text-sm font-bold text-[#0b5b3b]">{rp(bonus.terkumpul)}</span>
                </div>
                {bonus.mingguIni ? (
                  <div className="mt-2 rounded-xl bg-[rgba(255,255,255,0.6)] p-3">
                    <div className="flex items-baseline justify-between">
                      <span className="text-xs font-bold text-[#243528]">Minggu ini</span>
                      <span className={`text-sm font-extrabold ${bonus.mingguIni.persen === 100 ? 'text-[#4a7329]' : 'text-[#a85716]'}`}>
                        {bonus.mingguIni.persen}%
                      </span>
                    </div>
                    {bonus.onTrack ? (
                      <p className="mt-1 text-sm font-semibold text-[#4a7329]">
                        Minggu ini masih bersih. Jaga sampai Sabtu untuk bagian penuhnya. 🔥
                      </p>
                    ) : (
                      <>
                        <p className="mt-1 text-xs text-[#a85716]">
                          {bonus.mingguIni.hariTidakTertib} hari tidak tertib minggu ini:
                        </p>
                        <ul className="mt-1 list-inside list-disc space-y-0.5 text-xs text-[#243528]">
                          {bonus.reasons.map((r, i) => (
                            <li key={i}>{r}</li>
                          ))}
                        </ul>
                        <p className="mt-2 text-[11px] text-[#8a8068]">
                          Bagian minggu-minggu lain tidak ikut hilang, dan Senin depan hitungannya
                          mulai bersih lagi.
                        </p>
                      </>
                    )}
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-[#6F6354]">Belum ada hari kerja terjadwal minggu ini.</p>
                )}
              </>
            ) : bonus.onTrack ? (
              <p className="text-sm text-[#4a7329] font-semibold mt-1">
                Kamu on-track! Pertahankan sampai akhir bulan untuk dapat bonus penuh. 🔥
              </p>
            ) : (
              <>
                <p className="text-xs text-[#a85716] mt-1">Bonus belum aman bulan ini karena:</p>
                <ul className="text-xs text-[#243528] mt-1 space-y-0.5 list-disc list-inside">
                  {bonus.reasons.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
                <p className="text-[11px] text-[#8a8068] mt-2">
                  Bonus penuh butuh: tanpa telat, tanpa hari tidak dibayar, dan semua SOP lengkap
                  di tiap hari kerja.
                </p>
              </>
            )}
          </div>
        )}

        {/* Rekap bulanan */}
        <div className="bg-[#fffbf3] border border-[#e6d6ba] rounded-2xl p-5">
          <p className="text-sm font-bold text-[#243528] mb-3">Rekap {monthLabel(period)}</p>
          <div className="grid grid-cols-3 gap-3 text-center">
            {[
              { label: 'Hari jadwal', val: p.hariJadwal },
              { label: 'Hadir', val: p.hadir },
              { label: 'Telat', val: p.telat },
              { label: 'Alpha', val: p.alpha },
              { label: 'SOP lengkap', val: `${p.sopFullDays}/${p.hariJadwal}` },
              { label: 'Tervalidasi', val: `${p.approvedDays}/${p.hariJadwal}` },
            ].map((c) => (
              <div key={c.label} className="rounded-xl bg-[#f7ecdc] py-3">
                <p className="text-lg font-extrabold text-[#0b5b3b]">{c.val}</p>
                <p className="text-[10px] text-[#8a8068]">{c.label}</p>
              </div>
            ))}
          </div>
          {(p.izin > 0 || p.sakit > 0 || p.cuti > 0) && (
            <p className="text-[11px] text-[#8a8068] mt-3">
              Izin {p.izin} · Sakit {p.sakit} · Cuti {p.cuti}
            </p>
          )}
        </div>

        <p className="text-center text-[11px] text-[#8a8068] pb-2">
          Angka di atas estimasi berjalan, bisa berubah sampai gajian. Final mengikuti slip resmi.
        </p>
      </div>
    </main>
  );
}
