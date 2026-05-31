import React from 'react';
import { ChannelStats } from './types';
import { TrendingUp, Award, AlertCircle } from './ui-exports';

interface ChannelPerformanceListProps {
  channels: ChannelStats[];
}

export default function ChannelPerformanceList({ channels }: ChannelPerformanceListProps) {
  return (
    <div className="bg-gradient-to-br from-white via-emerald-50/5 to-[#EAF4EE]/20 rounded-3xl p-6 border border-gray-150/50 shadow-sm space-y-5 transition-all duration-300 hover:shadow-md hover:border-primary/10">
      <div className="flex justify-between items-start gap-4 border-b pb-4 border-[#04342C]/10">
        <div className="space-y-1">
          <span className="text-[10px] font-bold text-primary uppercase tracking-wider block">
            Analisis Saluran
          </span>
          <h3 className="text-base font-serif font-bold text-[#04342C]">
            Ranking Konversi Media Sosial
          </h3>
        </div>
        <div className="bg-emerald-50 text-emerald-800 text-[10px] font-bold px-2.5 py-1 rounded-lg border border-emerald-100 flex items-center gap-1">
          <TrendingUp className="w-3.5 h-3.5" />
          <span>Terurut CR Terbaik</span>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-gray-150/40">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="bg-[#04342C]/5 text-[#04342C] text-xs font-bold uppercase tracking-wider border-b border-gray-150/50">
                <th className="p-4 font-semibold">Saluran Promo</th>
                <th className="p-4 text-center font-semibold">Klik</th>
                <th className="p-4 text-center font-semibold">Deal</th>
                <th className="p-4 text-center font-semibold">Komisi</th>
                <th className="p-4 text-center font-semibold">CR %</th>
                <th className="p-4 text-center font-semibold">Indikator Badge</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-150/30 text-gray-600">
              {channels.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-gray-400 font-light text-xs bg-white/50">
                    Belum ada riwayat klik link untuk dianalisis.
                  </td>
                </tr>
              ) : (
                channels.map((chan, idx) => {
                  return (
                    <tr key={chan.channel} className="hover:bg-[#EAF4EE]/40 transition-colors odd:bg-white/40 even:bg-emerald-50/10">
                      {/* Channel label with ranking */}
                      <td className="p-4 flex items-center gap-3">
                        <div className="w-6 h-6 rounded-lg bg-gray-100 text-gray-500 flex items-center justify-center text-xs font-bold font-mono">
                          {idx + 1}
                        </div>
                        <div className="space-y-0.5">
                          <span className="font-bold text-gray-800 text-xs">
                            {chan.label}
                          </span>
                          <span className="text-[9px] text-gray-400 block font-light capitalize">
                            Ref: {chan.channel}
                          </span>
                        </div>
                      </td>

                      {/* Clicks */}
                      <td className="p-4 text-center font-mono font-semibold text-gray-700 text-xs">
                        {chan.clicks.toLocaleString('id-ID')}
                      </td>

                      {/* Deals */}
                      <td className="p-4 text-center font-mono font-semibold text-[#04342C] text-xs">
                        {chan.deals}
                      </td>

                      {/* Commissions */}
                      <td className="p-4 text-center font-mono font-bold text-emerald-700 text-xs">
                        Rp {chan.commission.toLocaleString('id-ID')}
                      </td>

                      {/* Conversion Rate */}
                      <td className="p-4 text-center font-mono font-bold text-primary text-xs">
                        {chan.crPercent}%
                      </td>

                      {/* Actionable Indicators / Badges */}
                      <td className="p-4 text-center">
                        {chan.badge === 'top' && (
                          <span className="inline-flex items-center gap-0.5 text-[9px] font-bold bg-[#F3C477]/10 text-amber-800 border border-[#F3C477]/30 px-2 py-0.5 rounded-full uppercase tracking-wide">
                            <Award className="w-3 h-3 text-[#F3C477]" />
                            Top Channel
                          </span>
                        )}
                        {chan.badge === 'needs_evaluation' && (
                          <span className="inline-flex items-center gap-0.5 text-[9px] font-bold bg-rose-50 text-rose-700 border border-rose-100 px-2 py-0.5 rounded-full uppercase tracking-wide">
                            <AlertCircle className="w-3 h-3 text-rose-500" />
                            Butuh Evaluasi
                          </span>
                        )}
                        {chan.badge === 'high_volume' && (
                          <span className="inline-flex items-center gap-0.5 text-[9px] font-bold bg-blue-50 text-blue-700 border border-blue-100 px-2 py-0.5 rounded-full uppercase tracking-wide">
                            High Traffic
                          </span>
                        )}
                        {!chan.badge && (
                          <span className="text-[10px] text-gray-400 font-light">
                            Stabil
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
