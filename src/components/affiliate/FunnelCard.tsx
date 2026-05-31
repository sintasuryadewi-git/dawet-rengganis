import React from 'react';
import { FunnelStats, BalanceDetails } from './types';
import { Wallet, ArrowUpRight } from './ui-exports';

interface FunnelCardProps {
  funnel: FunnelStats;
  balance: BalanceDetails;
  onOpenWithdrawalModal: () => void;
}

export default function FunnelCard({ funnel, balance, onOpenWithdrawalModal }: FunnelCardProps) {
  // Safe math conversion formats
  const formattedCTR = funnel.clickToDealRate > 0 ? (funnel.clickToDealRate * 100).toFixed(1) : '0.0';

  return (
    <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
      {/* 1. Left Section: SVG Visualized 3-tier Funnel Layout (Spans 3 cols on desktop) */}
      <div className="md:col-span-3 bg-white rounded-3xl p-6 border border-gray-100 shadow-sm flex flex-col justify-between transition-all duration-300 hover:shadow-md">
        <div className="space-y-1 mb-5">
          <span className="text-[10px] font-bold text-primary uppercase tracking-wider block">
            Corong Konversi (Funnel)
          </span>
          <h3 className="text-base font-serif font-bold text-[#04342C]">
            Visualisasi Klik ke Deal Penjualan
          </h3>
        </div>

        {/* Funnel Layout Container */}
        <div className="flex flex-col items-center justify-center py-4 relative w-full max-w-sm mx-auto">
          {/* Level 1: Clicks (Top Tier) */}
          <div className="w-full bg-[#04342C]/5 border border-[#04342C]/10 rounded-2xl p-3 flex justify-between items-center transition-all duration-300 hover:bg-[#04342C]/10 group">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#04342C] text-[#F3C477] flex items-center justify-center text-xs font-bold">
                1
              </div>
              <span className="text-xs font-semibold text-[#04342C]">Kunjungan Tautan (Klik)</span>
            </div>
            <span className="text-sm font-mono font-bold text-gray-800">
              {funnel.totalClicks.toLocaleString('id-ID')}
            </span>
          </div>

          {/* Connected Arrow Indicator down */}
          <div className="w-0.5 h-4 bg-dashed border-l border-gray-300 my-1" />

          {/* Level 2: Deals (Middle Tier) */}
          <div className="w-[85%] bg-[#F3C477]/10 border border-[#F3C477]/25 rounded-2xl p-3 flex justify-between items-center transition-all duration-300 hover:bg-[#F3C477]/20 group">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#F3C477] text-[#04342C] flex items-center justify-center text-xs font-bold">
                2
              </div>
              <span className="text-xs font-semibold text-gray-800">Deal Pembelian</span>
            </div>
            <span className="text-sm font-mono font-bold text-[#04342C]">
              {funnel.totalDeals.toLocaleString('id-ID')}
            </span>
          </div>

          {/* Connected Arrow Indicator down */}
          <div className="w-0.5 h-4 bg-dashed border-l border-gray-300 my-1" />

          {/* Level 3: Commissions (Bottom Tier) */}
          <div className="w-[70%] bg-emerald-50 border border-emerald-100 rounded-2xl p-3 flex justify-between items-center transition-all duration-300 hover:bg-emerald-100 group">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center text-xs font-bold">
                3
              </div>
              <span className="text-xs font-semibold text-emerald-800">Komisi Diperoleh</span>
            </div>
            <span className="text-sm font-mono font-bold text-emerald-700">
              Rp {funnel.totalCommission.toLocaleString('id-ID')}
            </span>
          </div>
        </div>

        {/* Conversion Rate summary footer */}
        <div className="flex justify-between items-center text-xs text-gray-400 border-t pt-4 mt-4 border-gray-150/70">
          <span>Click-to-Deal Rate (CR)</span>
          <span className="font-mono font-bold text-primary text-sm">
            {formattedCTR}%
          </span>
        </div>
      </div>

      {/* 2. Right Section: Wallet Balances & Settlements (Spans 2 cols on desktop) */}
      <div className="md:col-span-2 bg-[#04342C] rounded-3xl p-6 border border-[#F3C477]/15 shadow-xl text-white flex flex-col justify-between transition-all duration-300 hover:shadow-2xl hover:border-[#F3C477]/30">
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-bold text-[#F3C477] uppercase tracking-wider flex items-center gap-1.5">
              <Wallet className="w-4 h-4" />
              Dompet Mitra Afiliasi
            </span>
            <span className="text-[9px] px-2 py-0.5 rounded-full bg-white/10 text-emerald-200 border border-white/5">
              Aman & Terkunci
            </span>
          </div>

          <div className="space-y-1">
            <span className="text-xs text-emerald-100/60 block font-light">
              Total Akumulasi Penghasilan
            </span>
            <span className="text-3xl font-serif font-bold text-white tracking-tight">
              Rp {balance.totalEarned.toLocaleString('id-ID')}
            </span>
          </div>

          <div className="border-t border-white/10 pt-4 space-y-3">
            {/* Settlement Jendela Penahanan */}
            <div className="flex justify-between items-start text-xs">
              <div className="space-y-0.5">
                <span className="text-emerald-100/50 block font-light">Penahanan (Settlement)</span>
                <span className="text-[10px] text-emerald-100/40 block leading-tight">
                  Jendela retur aman (7 hari)
                </span>
              </div>
              <span className="font-mono font-semibold text-amber-300">
                Rp {balance.pendingSettlement.toLocaleString('id-ID')}
              </span>
            </div>

            {/* Tersedia untuk ditarik */}
            <div className="flex justify-between items-start text-xs pt-1">
              <div className="space-y-0.5">
                <span className="text-emerald-100/90 block font-semibold">Tersedia Ditarik</span>
                <span className="text-[10px] text-emerald-100/50 block leading-tight">
                  Minimal pencairan Rp 25.000
                </span>
              </div>
              <span className="font-mono font-bold text-[#F3C477] text-sm">
                Rp {balance.availableWithdrawal.toLocaleString('id-ID')}
              </span>
            </div>
          </div>
        </div>

        <button
          onClick={onOpenWithdrawalModal}
          disabled={balance.availableWithdrawal < 25000}
          className="w-full mt-6 py-3 bg-gradient-to-r from-[#F3C477] to-amber-300 hover:from-amber-400 hover:to-amber-300 disabled:from-white/10 disabled:to-white/10 disabled:text-white/30 disabled:border-white/5 active:scale-[0.98] text-[#04342C] font-bold text-xs rounded-xl shadow-lg transition-all duration-200 flex items-center justify-center gap-1.5"
        >
          <ArrowUpRight className="w-4 h-4" />
          <span>Tarik Komisi Sekarang</span>
        </button>
      </div>
    </div>
  );
}
