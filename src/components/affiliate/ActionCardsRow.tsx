import React from 'react';
import { Award, FileText, ArrowUpRight } from './ui-exports';

interface ActionCardsRowProps {
  onOpenWithdrawalModal: () => void;
  isWithdrawDisabled: boolean;
}

export default function ActionCardsRow({ onOpenWithdrawalModal, isWithdrawDisabled }: ActionCardsRowProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full">
      {/* Card 1: Outreach Copywriting Kit Library Link */}
      <a
        href="/Downloads/rengganis_outreach_kit_v2.pdf"
        target="_blank"
        rel="noopener noreferrer"
        className="bg-white hover:bg-emerald-50/20 border border-gray-100 rounded-3xl p-6 shadow-sm flex flex-col justify-between items-start gap-4 transition-all duration-300 hover:shadow-md hover:border-primary/20 group min-h-[160px]"
      >
        <div className="space-y-2">
          <div className="w-9 h-9 rounded-xl bg-[#04342C]/5 text-primary flex items-center justify-center transition-transform duration-300 group-hover:rotate-6">
            <FileText className="w-4.5 h-4.5" />
          </div>
          <div className="space-y-0.5">
            <h4 className="font-serif font-bold text-gray-800 text-sm">Outreach Kit Lengkap</h4>
            <p className="text-xs text-gray-400 font-light leading-relaxed">
              Dapatkan ratusan template poster digital, copy promosi broadcast, dan ide konten mingguan.
            </p>
          </div>
        </div>
        <span className="text-xs font-bold text-primary flex items-center gap-1 group-hover:underline">
          Buka Library Kit <ArrowUpRight className="w-3.5 h-3.5" />
        </span>
      </a>

      {/* Card 2: Product Tester Request Form Modal link */}
      <a
        href="https://wa.me/6281234567890?text=Halo%20Admin%20Rengganis,%20saya%20tertarik%20mengajukan%20sample%20produk%20tester%20untuk%20kegiatan%20pembuatan%20video%20konten%20mitra%20afiliasi."
        target="_blank"
        rel="noopener noreferrer"
        className="bg-white hover:bg-emerald-50/20 border border-gray-100 rounded-3xl p-6 shadow-sm flex flex-col justify-between items-start gap-4 transition-all duration-300 hover:shadow-md hover:border-primary/20 group min-h-[160px]"
      >
        <div className="space-y-2">
          <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center transition-transform duration-300 group-hover:scale-105">
            <Award className="w-4.5 h-4.5 text-[#F3C477]" />
          </div>
          <div className="space-y-0.5">
            <h4 className="font-serif font-bold text-gray-800 text-sm">Minta Sample Tester</h4>
            <p className="text-xs text-gray-400 font-light leading-relaxed">
              Ajukan contoh cup tester rasa baru gratis untuk kebutuhan pembuatan konten ulasan video Anda.
            </p>
          </div>
        </div>
        <span className="text-xs font-bold text-primary flex items-center gap-1 group-hover:underline">
          Hubungi Admin WA <ArrowUpRight className="w-3.5 h-3.5" />
        </span>
      </a>

      {/* Card 3: Fast Withdrawal Modal trigger card */}
      <button
        onClick={onOpenWithdrawalModal}
        disabled={isWithdrawDisabled}
        className="w-full text-left bg-gradient-to-br from-gray-50 to-white hover:from-emerald-50/5 hover:to-white border border-gray-100 rounded-3xl p-6 shadow-sm flex flex-col justify-between items-start gap-4 transition-all duration-300 hover:shadow-md hover:border-primary/25 disabled:opacity-75 disabled:pointer-events-none group min-h-[160px]"
      >
        <div className="space-y-2">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center transition-transform duration-300 group-hover:-translate-y-0.5">
            <ArrowUpRight className="w-4.5 h-4.5" />
          </div>
          <div className="space-y-0.5">
            <h4 className="font-serif font-bold text-gray-800 text-sm">Pencairan Saldo</h4>
            <p className="text-xs text-gray-400 font-light leading-relaxed">
              Tarik hasil komisi penjualan Anda langsung ke rekening bank atau dompet digital terdaftar.
            </p>
          </div>
        </div>
        <span className="text-xs font-bold text-primary flex items-center gap-1 group-hover:underline">
          Ajukan Pencairan Dana <ArrowUpRight className="w-3.5 h-3.5" />
        </span>
      </button>
    </div>
  );
}
