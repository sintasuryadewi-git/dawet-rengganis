/**
 * HR / Absensi & Payroll — tipe & utilitas inti (SIAP).
 *
 * Fase 1: tipe data, perhitungan geofence (meter sebenarnya), dan helper jam.
 * Fungsi akses database dijalankan server-side (lihat API route) memakai
 * supabaseAdmin. Modul ini sengaja tidak meng-import supabase agar bisa dipakai
 * baik di server maupun untuk unit test murni.
 */

export type BasisBayar = 'Bulanan' | 'Harian' | 'Per Jam';
export type PolaJadwal = 'Shift' | 'Non-Shift';
export type KodeShift = 'P' | 'S' | 'M' | 'REG' | 'EVT' | 'OFF';
export type StatusAbsen =
  | 'Hadir' | 'Telat' | 'Izin' | 'Sakit' | 'Cuti' | 'Alpha' | 'Libur';

export interface StoreLocation {
  id: string;
  nama: string;
  lat: number;
  lng: number;
  radius_m: number;
}

export interface Employee {
  id: string;
  nama: string;
  posisi: string | null;
  cabang: string;
  pola_jadwal: PolaJadwal;
  basis_bayar: BasisBayar;
  gaji_pokok: number;
  tunj_jabatan: number;
  upah_harian: number;
  upah_per_jam: number;
  aktif: boolean;
}

export interface Schedule {
  employee_id: string;
  tanggal: string;      // YYYY-MM-DD
  kode: KodeShift;
  jam_in: string | null;   // HH:MM (khusus EVT)
  jam_out: string | null;
  nama_event: string | null;
}

/**
 * Jarak great-circle ANTAR dua koordinat dalam METER (tanpa faktor jalan).
 *
 * CATATAN: berbeda dengan calculateDistance() di haversine.ts yang mengembalikan
 * KM dan mengalikan faktor rute kota 1.3 untuk estimasi ongkir. Untuk geofence
 * kita butuh jarak lurus sebenarnya, jadi fungsi khusus ini dipakai.
 */
export function geofenceDistanceMeters(
  lat1: number, lng1: number,
  lat2: number, lng2: number
): number {
  const R = 6371000; // radius bumi dalam meter
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

/** "HH:MM" -> menit sejak 00:00. null untuk input kosong. */
export function toMinutes(hhmm: string | null | undefined): number | null {
  if (!hhmm) return null;
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  return h * 60 + m;
}

export interface ShiftTime { kode: KodeShift; nama: string; jamIn: string; jamOut: string; }

/** Definisi jam default per kode shift (REG/EVT diisi dari data). */
export function shiftTime(
  sch: {
    kode?: KodeShift;
    jam_in?: string | null;
    jam_out?: string | null;
    nama_event?: string | null;
  } | null,
  regIn = '08:00', regOut = '17:00'
): ShiftTime {
  const kode = (sch?.kode ?? 'OFF') as KodeShift;
  const map: Record<string, ShiftTime> = {
    P:   { kode: 'P',   nama: 'Pagi',    jamIn: '08:00', jamOut: '16:00' },
    S:   { kode: 'S',   nama: 'Siang',   jamIn: '13:00', jamOut: '21:00' },
    M:   { kode: 'M',   nama: 'Malam',   jamIn: '14:00', jamOut: '22:00' },
    REG: { kode: 'REG', nama: 'Reguler', jamIn: regIn,   jamOut: regOut  },
    OFF: { kode: 'OFF', nama: 'Libur',   jamIn: '',      jamOut: ''      },
  };
  if (kode === 'EVT') {
    return {
      kode: 'EVT',
      nama: sch?.nama_event || 'Event',
      jamIn: sch?.jam_in || '',
      jamOut: sch?.jam_out || '',
    };
  }
  return map[kode] ?? map.OFF;
}

export interface ClockInResult {
  status: StatusAbsen;     // Hadir | Telat
  menitTelat: number;
  jamIn: string;           // HH:MM
}

/**
 * Hitung status & menit telat saat clock in, relatif jam masuk shift.
 * Telat efektif = selisih di atas toleransi.
 */
export function evaluateClockIn(
  jamMasukShift: string,
  jamClockIn: string,
  toleransiMenit: number
): ClockInResult {
  const start = toMinutes(jamMasukShift);
  const now = toMinutes(jamClockIn);
  if (start === null || now === null) {
    return { status: 'Hadir', menitTelat: 0, jamIn: jamClockIn };
  }
  const late = Math.max(now - start, 0);
  return {
    status: late > toleransiMenit ? 'Telat' : 'Hadir',
    menitTelat: late,
    jamIn: jamClockIn,
  };
}
