'use client';
import { useEffect, useState } from 'react';

interface PaymentSheetProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (method: 'qris' | 'transfer' | 'wallet') => void;
  memberBalance: number | null; // null = not logged in
  totalAmount: number;
}

export default function PaymentSheet({ isOpen, onClose, onSelect, memberBalance, totalAmount }: PaymentSheetProps) {
  const [visible, setVisible] = useState(false);
  const [animating, setAnimating] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setAnimating(true);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => setVisible(true));
      });
    } else {
      setVisible(false);
      const timer = setTimeout(() => setAnimating(false), 300);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  if (!animating && !isOpen) return null;

  const isLoggedIn = memberBalance !== null;
  const hasSufficientBalance = isLoggedIn && memberBalance >= totalAmount;

  const handleSelect = (method: 'qris' | 'transfer' | 'wallet') => {
    onSelect(method);
    onClose();
  };

  return (
    <div className={`fixed inset-0 z-50 transition-all duration-300 ${visible ? 'opacity-100' : 'opacity-0'}`}>
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Drawer Panel */}
      <div
        className={`absolute bottom-0 left-0 right-0 bg-white rounded-t-3xl shadow-[0_-8px_30px_rgba(0,0,0,0.2)] transition-transform duration-300 ease-out ${
          visible ? 'translate-y-0' : 'translate-y-full'
        }`}
      >
        {/* Handle Bar */}
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full bg-gray-300" />
        </div>

        {/* Title */}
        <div className="px-6 pt-2 pb-4 border-b border-gray-100">
          <h3 className="text-base font-bold text-gray-800 tracking-tight">Pilih Metode Pembayaran</h3>
          <p className="text-[11px] text-gray-400 mt-0.5 font-medium">Total tagihan: <span className="text-primary font-bold">Rp {totalAmount.toLocaleString('id-ID')}</span></p>
        </div>

        {/* Payment Options */}
        <div className="px-5 py-4 space-y-2.5 pb-8">
          {/* Wallet Option */}
          <button
            onClick={() => hasSufficientBalance && handleSelect('wallet')}
            disabled={!isLoggedIn || !hasSufficientBalance}
            className={`w-full flex items-center gap-4 p-4 rounded-2xl border-2 transition-all duration-200 text-left group ${
              hasSufficientBalance
                ? 'border-emerald-200 bg-emerald-50/50 hover:border-primary hover:bg-emerald-50 hover:shadow-md active:scale-[0.98]'
                : 'border-gray-100 bg-gray-50/50 opacity-60 cursor-not-allowed'
            }`}
          >
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-xl shrink-0 ${
              hasSufficientBalance ? 'bg-primary/10' : 'bg-gray-100'
            }`}>
              💳
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-bold text-sm text-gray-800">Rengganis Wallet</div>
              {isLoggedIn ? (
                <>
                  <div className={`text-xs mt-0.5 font-semibold ${hasSufficientBalance ? 'text-emerald-600' : 'text-red-500'}`}>
                    Saldo: Rp {memberBalance.toLocaleString('id-ID')}
                  </div>
                  {!hasSufficientBalance && (
                    <div className="text-[10px] text-red-400 mt-0.5 font-medium">Saldo tidak cukup — top-up dulu ya!</div>
                  )}
                </>
              ) : (
                <div className="text-xs text-gray-400 mt-0.5 font-medium">Login untuk menggunakan Wallet</div>
              )}
            </div>
            <div className={`text-gray-300 text-lg ${hasSufficientBalance ? 'group-hover:text-primary' : ''}`}>›</div>
          </button>

          {/* QRIS Option */}
          <button
            onClick={() => handleSelect('qris')}
            className="w-full flex items-center gap-4 p-4 rounded-2xl border-2 border-gray-100 bg-white hover:border-primary hover:bg-emerald-50/30 hover:shadow-md transition-all duration-200 text-left group active:scale-[0.98]"
          >
            <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center text-xl shrink-0">
              📱
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-bold text-sm text-gray-800">Scan QRIS BCA</div>
              <div className="text-xs text-gray-400 mt-0.5 font-medium">Bayar dengan e-wallet, mobile banking, atau QRIS</div>
            </div>
            <div className="text-gray-300 text-lg group-hover:text-primary">›</div>
          </button>

          {/* Transfer Option */}
          <button
            onClick={() => handleSelect('transfer')}
            className="w-full flex items-center gap-4 p-4 rounded-2xl border-2 border-gray-100 bg-white hover:border-primary hover:bg-emerald-50/30 hover:shadow-md transition-all duration-200 text-left group active:scale-[0.98]"
          >
            <div className="w-12 h-12 rounded-xl bg-amber-50 flex items-center justify-center text-xl shrink-0">
              🏦
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-bold text-sm text-gray-800">Transfer Manual BCA</div>
              <div className="text-xs text-gray-400 mt-0.5 font-medium">Transfer ke rekening BCA Rengganis</div>
            </div>
            <div className="text-gray-300 text-lg group-hover:text-primary">›</div>
          </button>
        </div>
      </div>
    </div>
  );
}
