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
              <tr className="bg-[#04342C] text-white border-b border-[#04342C]/20">
                <th className="p-4 text-xs sm:text-sm font-bold uppercase tracking-wider text-[#F3C477]">Saluran Promo</th>
                <th className="p-4 text-center text-xs sm:text-sm font-bold uppercase tracking-wider text-[#F3C477]">Klik</th>
                <th className="p-4 text-center text-xs sm:text-sm font-bold uppercase tracking-wider text-[#F3C477]">Deal</th>
                <th className="p-4 text-center text-xs sm:text-sm font-bold uppercase tracking-wider text-[#F3C477]">Komisi</th>
                <th className="p-4 text-center text-xs sm:text-sm font-bold uppercase tracking-wider text-[#F3C477]">CR %</th>
                <th className="p-4 text-center text-xs sm:text-sm font-bold uppercase tracking-wider text-[#F3C477]">Indikator Badge</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-150/30 text-gray-650">
              {channels.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-gray-400 font-light text-xs bg-white/50">
                    Belum ada riwayat klik link untuk dianalisis.
                  </td>
                </tr>
              ) : (
                channels.map((chan, idx) => {
                  return (
                    <tr key={chan.channel} className="hover:bg-[#EAF4EE]/40 transition-colors odd:bg-white even:bg-[#FEF8EC] border-b border-gray-150/40">
                      {/* Channel label with ranking */}
                      <td className="p-4 flex items-center gap-3">
                        <div className="w-7 h-7 rounded-lg bg-[#04342C]/10 text-[#04342C] flex items-center justify-center text-sm font-bold font-mono">
                          {idx + 1}
                        </div>
                        <div className="space-y-1">
                          <span className="font-bold text-gray-900 text-sm block">
                            {chan.label}
                          </span>
                          <span className="text-[10px] text-gray-450 block font-light capitalize">
                            Ref: {chan.channel}
                          </span>
                        </div>
                      </td>

                      {/* Clicks */}
                      <td className="p-4 text-center font-mono font-bold text-gray-800 text-sm">
                        {chan.clicks.toLocaleString('id-ID')}
                      </td>

                      {/* Deals */}
                      <td className="p-4 text-center font-mono font-bold text-[#04342C] text-sm">
                        {chan.deals}
                      </td>

                      {/* Commissions */}
                      <td className="p-4 text-center font-mono font-bold text-emerald-800 text-sm">
                        Rp {chan.commission.toLocaleString('id-ID')}
                      </td>

                      {/* Conversion Rate */}
                      <td className="p-4 text-center font-mono font-bold text-primary text-sm">
                        {chan.crPercent}%
                      </td>

                      {/* Actionable Indicators / Badges */}
                      <td className="p-4 text-center">
                        {chan.badge === 'top' && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-[#F3C477]/25 text-amber-900 border border-[#F3C477]/45 px-2.5 py-0.5 rounded-full uppercase tracking-wide">
                            <Award className="w-3.5 h-3.5 text-[#A37E2C]" />
                            Top Channel
                          </span>
                        )}
                        {chan.badge === 'needs_evaluation' && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-rose-50 text-rose-800 border border-rose-200 px-2.5 py-0.5 rounded-full uppercase tracking-wide">
                            <AlertCircle className="w-3.5 h-3.5 text-rose-500" />
                            Butuh Evaluasi
                          </span>
                        )}
                        {chan.badge === 'high_volume' && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-blue-50 text-blue-800 border border-blue-200 px-2.5 py-0.5 rounded-full uppercase tracking-wide">
                            High Traffic
                          </span>
                        )}
                        {!chan.badge && (
                          <span className="text-xs text-gray-500 font-light">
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
