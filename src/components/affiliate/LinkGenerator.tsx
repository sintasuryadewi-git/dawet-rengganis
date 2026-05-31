import React, { useState, useEffect } from 'react';
import { Share2, Copy, Check } from './ui-exports';

interface LinkGeneratorProps {
  affiliateCode: string;
}

export default function LinkGenerator({ affiliateCode }: LinkGeneratorProps) {
  const [selectedChannel, setSelectedChannel] = useState('whatsapp');
  const [generatedLink, setGeneratedLink] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const domain = typeof window !== 'undefined' ? window.location.origin : 'https://dawet-rengganis.id';
    setGeneratedLink(`${domain}/api/affiliate/track?aff=${affiliateCode}&chan=${selectedChannel}`);
  }, [affiliateCode, selectedChannel]);

  const handleCopy = () => {
    if (typeof navigator !== 'undefined') {
      navigator.clipboard.writeText(generatedLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="bg-gradient-to-br from-[#FFF3D1] via-[#FCE4A6] to-[#F3C477] border border-[#E9C369]/40 shadow-lg p-6 rounded-3xl space-y-5 transition-all duration-300 hover:shadow-xl hover:border-[#E9C369]/60 relative overflow-hidden group">
      <div className="absolute top-0 right-0 w-24 h-24 bg-white/10 rounded-full -mr-8 -mt-8 pointer-events-none" />
      
      <div className="flex items-center gap-2.5 border-b border-[#04342C]/10 pb-4">
        <Share2 className="w-5 h-5 text-[#04342C]" />
        <div className="space-y-0.5">
          <span className="text-[10px] font-bold text-[#04342C] uppercase tracking-wider block">
            Link Pelacak Afiliasi
          </span>
          <h3 className="text-base font-serif font-bold text-[#04342C]">
            Smart Multi-Channel Link Generator
          </h3>
        </div>
      </div>

      {/* PDF Guide Notification/Link Widget */}
      <div className="p-3.5 bg-white/80 border border-[#E9C369]/30 rounded-2xl flex items-center justify-between gap-3 text-xs text-[#04342C] shadow-xs">
        <div className="space-y-0.5">
          <span className="font-bold block text-[#04342C]">📚 Butuh Panduan Penggunaan?</span>
          <span className="text-[10px] text-gray-500 font-light block leading-tight">Pelajari strategi share link & maksimalkan komisi.</span>
        </div>
        <a
          href="/panduan-afiliasi.pdf"
          download="Panduan-Afiliasi-Dawet-Rengganis.pdf"
          className="shrink-0 px-3.5 py-2 bg-[#04342C] hover:bg-[#03251F] text-[#F3C477] text-[10px] font-bold rounded-xl active:scale-95 transition-all flex items-center gap-1 shadow-sm"
        >
          📥 Unduh PDF
        </a>
      </div>

      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex flex-col">
            <label className="text-[10px] font-bold text-[#04342C]/70 uppercase tracking-wider mb-2">
              Pilih Saluran Media Sosial
            </label>
            <select
              value={selectedChannel}
              onChange={(e) => setSelectedChannel(e.target.value)}
              className="px-4 py-3.5 rounded-xl border border-gray-200 text-sm font-semibold bg-white text-[#04342C] focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all shadow-xs"
            >
              <option value="whatsapp">📱 WhatsApp (Status / Japri)</option>
              <option value="instagram">📸 Instagram (Bio / Stories)</option>
              <option value="tiktok">🎵 TikTok (Link Bio / Caption)</option>
              <option value="youtube">🎥 YouTube Shorts (Deskripsi)</option>
              <option value="copy">🔗 Salin Tautan (Umum)</option>
              <option value="other">🌐 Platform / Media Lainnya</option>
            </select>
          </div>

          <div className="flex flex-col justify-end">
            <button
              onClick={handleCopy}
              className={`w-full py-3.5 ${copied ? 'bg-emerald-700 hover:bg-emerald-600 text-white' : 'bg-[#04342C] hover:bg-[#03251F] text-[#F3C477] hover:text-white'} active:scale-[0.98] font-bold text-sm rounded-xl shadow-md transition-all flex items-center justify-center gap-1.5`}
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Link Berhasil Disalin!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>Salin Tautan Referral</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Generated link display box */}
        <div className="bg-white/90 border border-[#E9C369]/30 rounded-xl p-4 font-mono text-xs text-[#04342C] font-semibold overflow-x-auto select-all break-all whitespace-pre-wrap leading-relaxed shadow-inner">
          {generatedLink}
        </div>
      </div>
    </div>
  );
}
