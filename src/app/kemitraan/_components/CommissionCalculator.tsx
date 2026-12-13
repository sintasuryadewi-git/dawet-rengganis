'use client';

import { useMemo, useRef, useState } from 'react';
import { C, rp, KOMISI_DASAR, KOMISI_TINGKAT_2, AMBANG_BOTOL } from './theme';
import { track } from './track';

/**
 * SECTION 5 — Commission & Earning Potential.
 * Kalkulator memakai komisi DASAR (Rp1.500/botol) untuk semua botol.
 * Tarif Rp2.000 (pesanan di atas 100 botol) TIDAK diterapkan otomatis karena
 * dihitung per pesanan, bukan per akumulasi harian — ditampilkan terpisah
 * sebagai informasi agar estimasi tidak melebih-lebihkan.
 */
export default function CommissionCalculator() {
  const [botolPerHari, setBotolPerHari] = useState(20);
  const [hariAktif, setHariAktif] = useState(22);
  const tracked = useRef(false);

  function onInteract() {
    if (!tracked.current) {
      tracked.current = true;
      track('partnership_calculator_interaction');
    }
  }

  const { totalBotol, totalKomisi, perBulan } = useMemo(() => {
    const tb = botolPerHari * hariAktif;
    const tk = tb * KOMISI_DASAR;
    const pb = botolPerHari * 30 * KOMISI_DASAR;
    return { totalBotol: tb, totalKomisi: tk, perBulan: pb };
  }, [botolPerHari, hariAktif]);

  const sliderStyle = { accentColor: C.gold } as React.CSSProperties;

  return (
    <section className="py-16 sm:py-20" style={{ background: C.forest }}>
      <div className="max-w-5xl mx-auto px-6">
        <div className="max-w-2xl mb-10">
          <p className="text-[11px] tracking-[0.3em] uppercase mb-3" style={{ color: C.gold }}>Potensi Komisi</p>
          <h2 className="font-serif text-[1.8rem] leading-tight sm:text-4xl mb-3" style={{ color: C.ivory }}>
            Setiap Penjualan Membuka Peluang Komisi untukmu.
          </h2>
          <p className="text-[15px] leading-relaxed" style={{ color: '#F7F3E9BB' }}>
            Semakin aktif kamu mengenalkan Dawet Rengganis, semakin besar peluang penjualan yang
            bisa kamu hasilkan.
          </p>
        </div>

        {/* Tarif komisi */}
        <div className="grid sm:grid-cols-2 gap-4 mb-6">
          <div className="rounded-[1.5rem] p-6" style={{ background: '#1E4C3D', border: `1px solid ${C.gold}33` }}>
            <p className="text-xs mb-1" style={{ color: C.gold }}>Komisi dasar</p>
            <p className="font-serif text-4xl font-bold" style={{ color: C.ivory }}>{rp(KOMISI_DASAR)}</p>
            <p className="text-sm mt-1" style={{ color: '#F7F3E9AA' }}>per botol terjual</p>
          </div>
          <div className="rounded-[1.5rem] p-6" style={{ background: C.gold }}>
            <p className="text-xs mb-1" style={{ color: '#4A3A1C' }}>Pesanan di atas {AMBANG_BOTOL} botol</p>
            <p className="font-serif text-4xl font-bold text-white">{rp(KOMISI_TINGKAT_2)}</p>
            <p className="text-sm mt-1" style={{ color: '#FFFFFFCC' }}>per botol untuk pesanan tersebut</p>
          </div>
        </div>

        {/* Kalkulator */}
        <div className="rounded-[1.75rem] p-7 sm:p-9" style={{ background: C.cream }}>
          <h3 className="font-serif text-2xl mb-6" style={{ color: C.forest }}>Simulasi komisimu</h3>

          <div className="grid sm:grid-cols-2 gap-7 mb-8">
            <div>
              <label htmlFor="botol" className="flex justify-between text-sm font-semibold mb-2" style={{ color: C.brown }}>
                <span>Botol terjual per hari</span>
                <span style={{ color: C.green }}>{botolPerHari}</span>
              </label>
              <input
                id="botol" type="range" min={1} max={100} value={botolPerHari} style={sliderStyle}
                onChange={(e) => { setBotolPerHari(Number(e.target.value)); onInteract(); }}
                className="w-full"
              />
            </div>
            <div>
              <label htmlFor="hari" className="flex justify-between text-sm font-semibold mb-2" style={{ color: C.brown }}>
                <span>Hari aktif berjualan</span>
                <span style={{ color: C.green }}>{hariAktif} hari</span>
              </label>
              <input
                id="hari" type="range" min={1} max={30} value={hariAktif} style={sliderStyle}
                onChange={(e) => { setHariAktif(Number(e.target.value)); onInteract(); }}
                className="w-full"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-4 mb-5">
            <div className="rounded-2xl p-5 text-center" style={{ background: C.ivory }}>
              <p className="text-xs mb-1" style={{ color: C.taupe }}>Estimasi botol terjual</p>
              <p className="font-serif text-2xl font-bold" style={{ color: C.forest }}>{totalBotol.toLocaleString('id-ID')}</p>
            </div>
            <div className="rounded-2xl p-5 text-center" style={{ background: C.forest }}>
              <p className="text-xs mb-1" style={{ color: C.gold }}>Estimasi total komisi</p>
              <p className="font-serif text-2xl font-bold" style={{ color: C.ivory }}>{rp(totalKomisi)}</p>
            </div>
            <div className="rounded-2xl p-5 text-center" style={{ background: C.ivory }}>
              <p className="text-xs mb-1" style={{ color: C.taupe }}>Setara per bulan (30 hari)</p>
              <p className="font-serif text-2xl font-bold" style={{ color: C.forest }}>{rp(perBulan)}</p>
            </div>
          </div>

          <p className="text-[11px] leading-relaxed" style={{ color: C.taupe }}>
            Simulasi ini merupakan ilustrasi berdasarkan jumlah penjualan dan ketentuan komisi yang
            dipilih. Hasil aktual bergantung pada jumlah pesanan yang berhasil diproses dan
            ketentuan program kemitraan. Tidak ada jaminan pendapatan tertentu. Perhitungan memakai
            komisi dasar {rp(KOMISI_DASAR)}/botol; tarif {rp(KOMISI_TINGKAT_2)}/botol berlaku untuk
            pesanan di atas {AMBANG_BOTOL} botol dan tidak dihitung otomatis di simulasi ini.
          </p>
        </div>
      </div>
    </section>
  );
}
