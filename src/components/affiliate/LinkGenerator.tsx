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
    <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-5 transition-all duration-300 hover:shadow-md">
      <div className="flex items-center gap-2.5 border-b pb-4">
        <Share2 className="w-5 h-5 text-primary" />
        <div className="space-y-0.5">
          <span className="text-[10px] font-bold text-primary uppercase tracking-wider block">
            Link Pelacak Afiliasi
          </span>
          <h3 className="text-base font-serif font-bold text-[#04342C]">
            Smart Multi-Channel Link Generator
          </h3>
        </div>
      </div>

      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex flex-col">
            <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">
              Pilih Saluran Media Sosial
            </label>
            <select
              value={selectedChannel}
              onChange={(e) => setSelectedChannel(e.target.value)}
              className="px-4 py-3.5 rounded-xl border border-gray-200 text-sm font-semibold bg-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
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
              className={`w-full py-3.5 ${copied ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-[#04342C] hover:bg-[#03251F]'} active:scale-[0.98] text-white font-bold text-sm rounded-xl shadow-md transition-all flex items-center justify-center gap-1.5`}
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
        <div className="bg-gray-50 border border-gray-150 rounded-xl p-4 font-mono text-xs text-gray-500 overflow-x-auto select-all break-all whitespace-pre-wrap leading-relaxed">
          {generatedLink}
        </div>
      </div>
    </div>
  );
}
