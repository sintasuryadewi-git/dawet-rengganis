import React, { useState, useEffect } from 'react';
import { FileText } from './ui-exports';

interface ViewInputModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (channel: string, count: number, startDate: string) => Promise<boolean>;
}

export default function ViewInputModal({ isOpen, onClose, onSave }: ViewInputModalProps) {
  const [channelVal, setChannelVal] = useState('whatsapp');
  const [viewsCount, setViewsCount] = useState('');
  const [weekStart, setWeekStart] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setChannelVal('whatsapp');
      setViewsCount('');
      
      // Auto-set the current Monday as default date
      const d = new Date();
      const day = d.getDay();
      const diff = d.getDate() - day + (day === 0 ? -6 : 1); // adjust when day is sunday
      const monday = new Date(d.setDate(diff));
      const yyyy = monday.getFullYear();
      const mm = String(monday.getMonth() + 1).padStart(2, '0');
      const dd = String(monday.getDate()).padStart(2, '0');
      setWeekStart(`${yyyy}-${mm}-${dd}`);
      
      setErrorMsg('');
      setIsSaving(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setIsSaving(true);

    const count = parseInt(viewsCount);
    if (isNaN(count) || count < 0) {
      setErrorMsg('Harap masukkan angka view yang valid (minimal 0).');
      setIsSaving(false);
      return;
    }

    if (!weekStart) {
      setErrorMsg('Harap tentukan tanggal mulai minggu pelaporan.');
      setIsSaving(false);
      return;
    }

    try {
      const ok = await onSave(channelVal, count, weekStart);
      if (ok) {
        onClose();
      } else {
        setErrorMsg('Gagal mengirimkan laporan views. Silakan coba sesaat lagi.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Koneksi database terputus.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-primaryHover/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white max-w-md w-full rounded-2xl shadow-2xl p-6 md:p-8 border border-gray-150 relative overflow-hidden animate-slide-over max-h-[90vh] overflow-y-auto">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-emerald-600 via-[#F3C477] to-emerald-700" />

        <div className="flex justify-between items-center mb-5">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-primary" />
            <h3 className="text-lg font-serif font-bold text-[#04342C]">Laporkan Views Mingguan</h3>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-gray-105 hover:bg-gray-250 text-gray-500 font-bold flex items-center justify-center transition-colors"
          >
            &times;
          </button>
        </div>

        {errorMsg && (
          <div className="bg-red-50 text-red-700 text-xs p-3 rounded-xl mb-4 border border-red-100 font-medium">
            ⚠️ {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Channel selection */}
          <div className="flex flex-col">
            <label className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-1.5">
              Saluran Media Sosial
            </label>
            <select
              value={channelVal}
              onChange={(e) => setChannelVal(e.target.value)}
              disabled={isSaving}
              className="px-4 py-3 rounded-xl border border-gray-200 text-sm font-semibold bg-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
            >
              <option value="whatsapp">📱 WhatsApp Status / Chat</option>
              <option value="instagram">📸 Instagram Bio / Stories</option>
              <option value="tiktok">🎵 TikTok Bio / Konten</option>
              <option value="youtube">🎥 YouTube Shorts</option>
              <option value="other">🌐 Platform / Media Lain</option>
            </select>
          </div>

          {/* Date Picker */}
          <div className="flex flex-col">
            <label className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-1.5">
              Tanggal Senin Awal Minggu
            </label>
            <input
              type="date"
              required
              disabled={isSaving}
              value={weekStart}
              onChange={(e) => setWeekStart(e.target.value)}
              className="px-4 py-3 rounded-xl border border-gray-200 text-sm font-semibold bg-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
            />
          </div>

          {/* Views count */}
          <div className="flex flex-col">
            <label className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-1.5">
              Jumlah Penayangan (Views)
            </label>
            <input
              type="number"
              required
              disabled={isSaving}
              placeholder="Contoh: 1250"
              value={viewsCount}
              onChange={(e) => setViewsCount(e.target.value)}
              className="px-4 py-3 rounded-xl border border-gray-200 text-sm font-semibold bg-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
            />
          </div>

          <div className="pt-3 flex gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="flex-1 py-3 text-xs font-bold text-gray-500 hover:text-gray-700 bg-gray-55 hover:bg-gray-100 rounded-xl border border-gray-250/20 transition-all active:scale-[0.98]"
            >
              Kembali
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="flex-1 py-3 text-xs font-bold text-white bg-[#04342C] hover:bg-[#03251F] rounded-xl shadow-md transition-all active:scale-[0.98]"
            >
              {isSaving ? 'Mengirim...' : 'Simpan Laporan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
