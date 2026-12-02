'use client';

import { useState } from 'react';

/**
 * Portal Karyawan — Clock In/Out berbasis lokasi (Fase 1).
 *
 * Mengambil lokasi GPS perangkat lalu mengirim ke /api/hr/clockin yang
 * memverifikasi geofence & mencatat absensi di server. Pemilihan karyawan
 * memakai input ID sementara; login peran (staff/manager/owner) menyusul di Fase 2.
 */

type ApiResult = {
  success: boolean;
  rejected?: boolean;
  error?: string;
  status?: string;
  menitTelat?: number;
  jamIn?: string;
  jamOut?: string;
  distanceM?: number;
  shift?: string;
  type?: 'in' | 'out';
};

export default function ClockInPage() {
  const [employeeId, setEmployeeId] = useState('');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [geoLoading, setGeoLoading] = useState(false);
  const [result, setResult] = useState<ApiResult | null>(null);
  const [geoError, setGeoError] = useState('');

  function ambilLokasi() {
    setGeoError('');
    if (!('geolocation' in navigator)) {
      setGeoError('Perangkat tidak mendukung GPS.');
      return;
    }
    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setGeoLoading(false);
      },
      (err) => {
        setGeoError('Gagal mengambil lokasi: ' + err.message);
        setGeoLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }

  async function clock(type: 'in' | 'out') {
    if (!employeeId.trim()) {
      setResult({ success: false, error: 'Masukkan ID karyawan dulu.' });
      return;
    }
    if (!coords) {
      setResult({ success: false, error: 'Ambil lokasi dulu.' });
      return;
    }
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch('/api/hr/clockin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ employeeId: employeeId.trim(), lat: coords.lat, lng: coords.lng, type }),
      });
      setResult((await res.json()) as ApiResult);
    } catch {
      setResult({ success: false, error: 'Gagal menghubungi server.' });
    } finally {
      setLoading(false);
    }
  }

  const ok = result?.success;

  return (
    <main className="min-h-screen bg-[#efe2cc] flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-[#fffbf3] border border-[#e6d6ba] shadow-lg p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-[#0b5b3b] grid place-items-center text-[#f7ecdc] text-xl">⏱</div>
          <div>
            <h1 className="text-lg font-bold text-[#0b5b3b] leading-tight">Absen — Dawet Rengganis</h1>
            <p className="text-xs text-[#8a8068]">Clock in/out terverifikasi lokasi kedai</p>
          </div>
        </div>

        <label className="block text-xs font-medium text-[#8a8068] mb-1">ID Karyawan</label>
        <input
          value={employeeId}
          onChange={(e) => setEmployeeId(e.target.value)}
          placeholder="mis. UUID karyawan"
          className="w-full rounded-lg border border-[#e6d6ba] bg-[#fffdf8] px-3 py-2 text-sm outline-none focus:border-[#0b5b3b] mb-4"
        />

        <button
          onClick={ambilLokasi}
          disabled={geoLoading}
          className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#f7ecdc] border border-[#e6d6ba] text-[#243528] py-2.5 text-sm font-semibold mb-3 disabled:opacity-60"
        >
          {geoLoading ? '⏳ Mengambil…' : coords ? '📍 Lokasi diambil ✓' : '📍 Ambil Lokasi Saya'}
        </button>
        {coords && (
          <p className="text-[11px] text-[#8a8068] mb-3">
            {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
          </p>
        )}
        {geoError && <p className="text-[11px] text-[#d1431f] mb-3">{geoError}</p>}

        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => clock('in')}
            disabled={loading}
            className="flex items-center justify-center gap-2 rounded-xl bg-[#5e8f34] text-white py-3 text-sm font-bold disabled:opacity-60"
          >
            {loading ? '⏳' : '⏱'} Clock In
          </button>
          <button
            onClick={() => clock('out')}
            disabled={loading}
            className="flex items-center justify-center gap-2 rounded-xl bg-[#0b5b3b] text-white py-3 text-sm font-bold disabled:opacity-60"
          >
            ⏱ Clock Out
          </button>
        </div>

        {result && (
          <div
            className={`mt-4 flex items-start gap-2 rounded-xl p-3 text-sm border ${
              ok
                ? 'bg-[rgba(94,143,52,0.12)] border-[rgba(94,143,52,0.4)] text-[#4a7329]'
                : 'bg-[rgba(231,90,60,0.1)] border-[rgba(231,90,60,0.35)] text-[#d1431f]'
            }`}
          >
            <span>{ok ? '✓' : '✕'}</span>
            <span>
              {ok
                ? `Clock ${result.type} berhasil${result.shift ? ' (shift ' + result.shift + ')' : ''} · ±${result.distanceM} m dari kedai` +
                  (result.jamIn ? ` · masuk ${result.jamIn}` : '') +
                  (result.status === 'Telat' ? ` · telat ${result.menitTelat} mnt` : result.status === 'Hadir' ? ' · tepat waktu' : '') +
                  (result.jamOut ? ` · keluar ${result.jamOut}` : '')
                : result.error}
            </span>
          </div>
        )}

        <p className="mt-5 text-[11px] text-[#8a8068] leading-relaxed">
          Fase 1: pemilihan karyawan memakai input ID sementara. Login peran
          (staff/manager/owner) &amp; daftar karyawan menyusul di Fase 2.
        </p>
      </div>
    </main>
  );
}
