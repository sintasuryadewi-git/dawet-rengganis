'use client';

import { useRouter } from 'next/navigation';
import { generatePayslipPDF } from '@/lib/generatePayslipPDF';
import type { PayrollResult } from '@/lib/payroll';

const rp = (n: number) => 'Rp' + Math.round(n || 0).toLocaleString('id-ID');

export default function PayrollClient({
  rows,
  period,
  error,
}: {
  rows: PayrollResult[];
  period: string;
  error: string | null;
}) {
  const router = useRouter();

  const total = (sel: (p: PayrollResult) => number) => rows.reduce((s, p) => s + sel(p), 0);

  return (
    <main className="min-h-screen bg-[#efe2cc] p-5">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between flex-wrap gap-3 mb-5">
          <div>
            <h1 className="text-2xl font-bold text-[#0b5b3b]">Payroll</h1>
            <p className="text-sm text-[#8a8068]">Periode {period} &middot; upah dasar dilindungi, telat &amp; SOP hanya mengurangi tunjangan kinerja</p>
          </div>
          <input
            type="month"
            defaultValue={period}
            onChange={(e) => router.push(`/dashboard/payroll?period=${e.target.value}`)}
            className="rounded-lg border border-[#e6d6ba] bg-[#fffbf3] px-3 py-2 text-sm"
          />
        </div>

        {error && (
          <div className="rounded-xl bg-[rgba(231,90,60,0.1)] border border-[rgba(231,90,60,0.35)] text-[#d1431f] text-sm p-3 mb-4">
            {error.includes('belum dikonfigurasi')
              ? 'Server belum dikonfigurasi: set SUPABASE_SERVICE_ROLE_KEY di Vercel, dan jalankan supabase/hr_schema.sql.'
              : error}
          </div>
        )}

        {!error && rows.length === 0 && (
          <div className="rounded-xl bg-[#fffbf3] border border-[#e6d6ba] text-sm text-[#8a8068] p-6 text-center">
            Belum ada data karyawan/absensi untuk periode ini.
          </div>
        )}

        {rows.length > 0 && (
          <div className="overflow-auto rounded-2xl border border-[#e6d6ba] bg-[#fffbf3]">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-[11px] uppercase tracking-wide text-[#8a8068]">
                  <th className="text-left p-3">Karyawan</th>
                  <th className="text-left p-3">Basis</th>
                  <th className="text-right p-3">Upah Dasar</th>
                  <th className="text-right p-3">Tunj. Kinerja</th>
                  <th className="text-right p-3">Bonus</th>
                  <th className="text-right p-3">BPJS</th>
                  <th className="text-right p-3">Gaji Bersih</th>
                  <th className="p-3"></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => (
                  <tr key={p.employeeId} className="border-t border-[#e6d6ba]">
                    <td className="p-3 font-semibold text-[#243528]">{p.nama}</td>
                    <td className="p-3">{p.basis}</td>
                    <td className="p-3 text-right tabular-nums">{rp(p.upahDasar)}</td>
                    <td className="p-3 text-right tabular-nums">{rp(p.tunjKinerja)}</td>
                    <td className="p-3 text-right tabular-nums" style={{ color: p.bonusDisiplin ? '#4a7329' : undefined }}>
                      {p.bonusDisiplin ? '+' + rp(p.bonusDisiplin) : '—'}
                    </td>
                    <td className="p-3 text-right tabular-nums text-[#d1431f]">{p.bpjs ? rp(p.bpjs) : '—'}</td>
                    <td className="p-3 text-right tabular-nums font-bold">{rp(p.netto)}</td>
                    <td className="p-3 text-right">
                      <button
                        onClick={() => generatePayslipPDF(p, period)}
                        className="rounded-lg bg-[#0b5b3b] text-[#f7ecdc] px-3 py-1.5 text-xs font-semibold"
                      >
                        Slip PDF
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-[#e6d6ba] font-bold bg-[#f7ecdc]">
                  <td className="p-3" colSpan={2}>TOTAL ({rows.length})</td>
                  <td className="p-3 text-right tabular-nums">{rp(total((p) => p.upahDasar))}</td>
                  <td className="p-3 text-right tabular-nums">{rp(total((p) => p.tunjKinerja))}</td>
                  <td className="p-3 text-right tabular-nums">{rp(total((p) => p.bonusDisiplin))}</td>
                  <td className="p-3 text-right tabular-nums text-[#d1431f]">{rp(total((p) => p.bpjs))}</td>
                  <td className="p-3 text-right tabular-nums">{rp(total((p) => p.netto))}</td>
                  <td className="p-3"></td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}
