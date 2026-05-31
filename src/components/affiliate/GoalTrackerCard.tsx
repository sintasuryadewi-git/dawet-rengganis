import React from 'react';
import { Target, TrendingUp, HelpCircle } from './ui-exports';
import { GoalProgress } from './types';

interface GoalTrackerCardProps {
  goal: GoalProgress;
  onEdit: () => void;
}

export default function GoalTrackerCard({ goal, onEdit }: GoalTrackerCardProps) {
  return (
    <div className="w-full bg-gradient-to-br from-[#04342C] via-[#032d26] to-[#021f1a] rounded-3xl p-6 border border-[#F3C477]/15 shadow-xl text-white relative overflow-hidden flex flex-col justify-between transition-all duration-300 hover:shadow-2xl hover:border-[#F3C477]/35 group min-h-[300px]">
      {/* Visual background accents */}
      <div className="absolute right-0 bottom-0 w-48 h-48 bg-primary/20 rounded-full blur-3xl opacity-40 pointer-events-none" />
      <div className="absolute top-0 right-0 p-8 text-white/5 font-serif font-bold text-7xl select-none pointer-events-none transition-transform duration-500 group-hover:scale-105">
        TARGET
      </div>

      <div className="space-y-4">
        {/* Card Header Info */}
        <div className="flex justify-between items-start gap-4">
          <div className="space-y-1">
            <span className="text-[10px] md:text-xs font-bold text-[#F3C477] uppercase tracking-widest flex items-center gap-1.5">
              <Target className="w-4.5 h-4.5 text-[#F3C477]" />
              Target Komisi Bulan Ini
            </span>
            <h2 className="text-3xl md:text-4xl font-serif font-bold text-white tracking-tight">
              {goal.isSet ? `Rp ${goal.targetAmount.toLocaleString('id-ID')}` : 'Rp 0'}
            </h2>
          </div>
          <button
            onClick={onEdit}
            className="text-xs bg-[#F3C477] hover:bg-[#e4b568] text-[#04342C] font-bold px-3.5 py-2 rounded-xl transition-all duration-200 shadow-md shadow-amber-950/20 active:scale-95"
          >
            {goal.isSet ? 'Ubah Target' : 'Atur Target'}
          </button>
        </div>

        {/* Progress Bar and Indicator */}
        <div className="space-y-2 pt-2">
          <div className="flex justify-between text-xs text-emerald-100 font-light">
            <span className="flex items-center gap-1">
              Komisi terkumpul:{' '}
              <strong className="text-white font-bold">
                Rp {goal.currentAmount.toLocaleString('id-ID')}
              </strong>
            </span>
            <span className="font-bold text-[#F3C477]">{goal.progressPercent}%</span>
          </div>

          <div className="w-full h-3 bg-white/10 rounded-full overflow-hidden border border-white/5 p-0.5">
            <div
              className="h-full bg-gradient-to-r from-[#F3C477] to-amber-300 rounded-full transition-all duration-700 ease-out"
              style={{ width: `${goal.progressPercent}%` }}
            />
          </div>

          <div className="flex justify-between items-center text-[10px] text-emerald-200/80 pt-1 font-light">
            <span>Progress Bulanan</span>
            {goal.isSet && (
              <span className={`px-2 py-0.5 rounded-md font-bold ${goal.isOnTrack ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'}`}>
                {goal.isOnTrack ? '● Sesuai Target Pacing' : '▲ Lambat dari Target Pacing'}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Reverse Math Goal Breakdown Details */}
      <div className="mt-6 border-t border-white/10 pt-4 space-y-3.5">
        <div className="flex items-center gap-2 text-xs font-bold text-[#F3C477]">
          <TrendingUp className="w-4 h-4" />
          <span>Analisis Target & Reverse-Math</span>
        </div>

        {!goal.isSet ? (
          <p className="text-xs text-emerald-100/70 font-light leading-relaxed">
            Anda belum menentukan target komisi bulan ini. Tekan tombol &ldquo;Atur Target&rdquo; untuk memulai perhitungan deal & klik yang dibutuhkan demi mencapainya secara efisien!
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white/5 rounded-2xl p-3 border border-white/5 space-y-1">
              <span className="text-[10px] text-emerald-100/50 block font-light uppercase tracking-wider">Porsi Terjual (Deals)</span>
              <span className="text-base font-bold text-white block">
                {goal.dealsNeeded} Cup
              </span>
              <span className="text-[9px] text-emerald-100/60 block leading-tight">
                Lagi untuk capai target.
              </span>
            </div>

            <div className="bg-white/5 rounded-2xl p-3 border border-white/5 space-y-1">
              <span className="text-[10px] text-emerald-100/50 block font-light uppercase tracking-wider">Kunjungan Tautan (Clicks)</span>
              <span className="text-base font-bold text-white block">
                {goal.clicksNeeded} Klik
              </span>
              <span className="text-[9px] text-emerald-100/60 block leading-tight flex items-center gap-0.5">
                Estimasi klik dibutuhkan.
                <span className="relative group/tooltip inline-block cursor-help">
                  <HelpCircle className="w-2.5 h-2.5 text-emerald-200/50" />
                  <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 w-32 p-1.5 bg-gray-900 text-[8px] text-white rounded shadow-xl leading-normal pointer-events-none opacity-0 transition-opacity group-hover/tooltip:opacity-100 z-30 font-sans">
                    {goal.crSource === 'actual' 
                      ? 'Dihitung berdasarkan data Conversion Rate riil Anda.' 
                      : 'Dihitung memakai baseline standard CR 3%.'}
                  </span>
                </span>
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
