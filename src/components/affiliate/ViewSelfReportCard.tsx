import React from 'react';
import { SelfReportedView } from './types';
import { FileText, Plus } from './ui-exports';

interface ViewSelfReportCardProps {
  history: SelfReportedView[];
  onOpenModal: () => void;
}

export default function ViewSelfReportCard({ history, onOpenModal }: ViewSelfReportCardProps) {
  // Compute sum of all logged manual views
  const totalViews = history.reduce((sum, item) => sum + (Number(item.viewCount) || 0), 0);

  return (
    <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm flex flex-col justify-between transition-all duration-300 hover:shadow-md min-h-[300px]">
      <div className="space-y-4">
        <div className="flex justify-between items-start gap-4 border-b pb-4">
          <div className="space-y-0.5">
            <span className="text-[10px] font-bold text-primary uppercase tracking-wider block">
              Pencatatan Mandiri
            </span>
            <h3 className="text-base font-serif font-bold text-[#04342C]">
              Laporan View Konten
            </h3>
          </div>
          <button
            onClick={onOpenModal}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#04342C] hover:text-emerald-800 bg-[#F3C477]/10 hover:bg-[#F3C477]/20 px-3 py-2 rounded-xl transition-all duration-200"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Lapor View</span>
          </button>
        </div>

        {/* Counter of aggregated self reported views */}
        <div className="bg-gray-50 border border-gray-150 rounded-2xl p-4 flex justify-between items-center">
          <div className="space-y-0.5">
            <span className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider block">
              Total Views Dilaporkan
            </span>
            <span className="text-xl font-bold text-gray-800 block">
              {totalViews.toLocaleString('id-ID')} View
            </span>
          </div>
          <div className="w-9 h-9 rounded-xl bg-[#04342C]/5 text-primary flex items-center justify-center">
            <FileText className="w-4 h-4" />
          </div>
        </div>

        {/* History log rows */}
        <div className="space-y-2 max-h-[140px] overflow-y-auto pr-1">
          {history.length === 0 ? (
            <p className="text-xs text-gray-400 font-light text-center py-6 leading-relaxed">
              Belum ada data laporan views mingguan. Masukkan data terbaru Anda untuk mengukur rasio engagement konten secara riil!
            </p>
          ) : (
            history.map((item, idx) => {
              const weekDate = new Date(item.weekStartDate);
              const formattedWeek = weekDate.toLocaleDateString('id-ID', {
                month: 'short',
                day: 'numeric',
              });

              return (
                <div
                  key={`${item.channel}-${item.weekStartDate}-${idx}`}
                  className="flex justify-between items-center text-xs py-2 border-b border-gray-50 hover:bg-gray-50/20 px-1 transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-primary" />
                    <span className="font-semibold text-gray-700 capitalize">
                      {item.channel}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-gray-800 block">
                      {item.viewCount.toLocaleString('id-ID')} Views
                    </span>
                    <span className="text-[9px] text-gray-400 block font-light">
                      Minggu: {formattedWeek}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
