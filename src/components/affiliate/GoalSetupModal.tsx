import React, { useState, useEffect } from 'react';
import { Target } from './ui-exports';

interface GoalSetupModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentLimit: number;
  onSave: (targetAmount: number) => Promise<boolean>;
}

export default function GoalSetupModal({ isOpen, onClose, currentLimit, onSave }: GoalSetupModalProps) {
  const [amountInput, setAmountInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setAmountInput(currentLimit > 0 ? currentLimit.toString() : '');
      setErrorMsg('');
      setIsSaving(false);
    }
  }, [isOpen, currentLimit]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setIsSaving(true);

    const val = parseInt(amountInput);
    if (isNaN(val) || val <= 0) {
      setErrorMsg('Harap masukkan nominal target angka yang valid dan positif.');
      setIsSaving(false);
      return;
    }

    if (val < 100000) {
      setErrorMsg('Target komisi bulanan minimal adalah Rp 100.000.');
      setIsSaving(false);
      return;
    }

    try {
      const ok = await onSave(val);
      if (ok) {
        onClose();
      } else {
        setErrorMsg('Gagal memperbarui target. Silakan coba sesaat lagi.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Koneksi error terdeteksi.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-primaryHover/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white max-w-md w-full rounded-2xl shadow-2xl p-6 md:p-8 border border-gray-150 relative overflow-hidden animate-slide-over max-h-[90vh] overflow-y-auto">
        {/* Top green/gold stripe */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#04342C] via-[#F3C477] to-emerald-700" />

        <div className="flex justify-between items-center mb-5">
          <div className="flex items-center gap-2">
            <Target className="w-5 h-5 text-primary" />
            <h3 className="text-lg font-serif font-bold text-[#04342C]">Atur Target Komisi Bulanan</h3>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-250 text-gray-500 font-bold flex items-center justify-center transition-colors"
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
          <div className="space-y-2">
            <label className="text-xs font-bold text-gray-400 uppercase tracking-wide block">
              Nominal Target Komisi Bulanan (Rp)
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 font-medium text-gray-400 text-sm">
                Rp
              </span>
              <input
                type="number"
                required
                disabled={isSaving}
                placeholder="Contoh: 1500000"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                className="w-full pl-11 pr-4 py-3 rounded-xl border border-gray-200 text-sm font-semibold bg-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
              />
            </div>
            <p className="text-[10px] text-gray-400 font-light leading-relaxed">
              Target ini akan dihitung mundur secara terbalik untuk menjabarkan jumlah penjualan cup dawet Rengganis (Komisi Rp 1.500/cup) yang harus Anda kumpulkan agar target lunas tercapai.
            </p>
          </div>

          <div className="pt-3 flex gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="flex-1 py-3 text-xs font-bold text-gray-500 hover:text-gray-700 bg-gray-50 hover:bg-gray-100 rounded-xl border border-gray-250/20 transition-all active:scale-[0.98]"
            >
              Kembali
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="flex-1 py-3 text-xs font-bold text-white bg-[#04342C] hover:bg-[#03251F] rounded-xl shadow-md transition-all active:scale-[0.98]"
            >
              {isSaving ? 'Menyimpan...' : 'Simpan Target'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
