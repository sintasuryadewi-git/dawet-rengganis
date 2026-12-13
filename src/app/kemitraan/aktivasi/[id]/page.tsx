'use client';

import { useCallback, useEffect, useState } from 'react';
import { db, BrandingSettings } from '@/lib/db';
import { sendTelegramPhoto } from '@/lib/telegram';
import { track } from '../../_components/track';

const WA_NUMBER = '6285231954540';
const BIAYA_AKTIVASI = 80000;

const C = {
  forest: '#173F32', green: '#496B4E', ivory: '#F7F3E9',
  cream: '#FFFDF7', gold: '#C5A66B', brown: '#382E25', taupe: '#B5A58F',
};

type Lead = { nama: string; no_hp: string; status: string };

export default function AktivasiPage({ params }: { params: { id: string } }) {
  const [lead, setLead] = useState<Lead | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [branding, setBranding] = useState<BrandingSettings | null>(null);
  const [tab, setTab] = useState<'qris' | 'transfer'>('qris');
  const [bankIdx, setBankIdx] = useState(0);
  const [proof, setProof] = useState<File | null>(null);
  const [proofUrl, setProofUrl] = useState<string>('');
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setBranding(db.getBranding());
  }, []);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/kemitraan/${params.id}`);
      const json = await res.json();
      if (!json.success) { setNotFound(true); return; }
      setLead({ nama: json.nama, no_hp: json.no_hp, status: json.status });
      if (json.status === 'diproses' || json.status === 'aktif') setDone(true);
    } catch {
      setNotFound(true);
    }
  }, [params.id]);

  useEffect(() => { load(); }, [load]);

  function pickProof(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setProof(f);
    setProofUrl(URL.createObjectURL(f));
  }

  function copyRek(no: string) {
    navigator.clipboard?.writeText(no).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }).catch(() => {});
  }

  async function konfirmasi() {
    if (!lead) return;
    setSending(true);
    setErr('');
    try {
      let withProof = false;
      if (proof) {
        const caption =
          '💳 <b>Bukti bayar aktivasi mitra</b>\n\n' +
          `👤 <b>Nama:</b> ${lead.nama}\n` +
          `📱 <b>WhatsApp:</b> ${lead.no_hp}\n` +
          `💰 <b>Nominal:</b> Rp80.000 (jadi saldo belanja)\n` +
          `💳 <b>Metode:</b> ${tab === 'qris' ? 'QRIS' : 'Transfer bank'}\n\n` +
          'Mohon cek mutasi. Bila sudah masuk, aktifkan mitra & undang ke Grup Mitra.';
        withProof = await sendTelegramPhoto(proof, caption);
      }

      const res = await fetch(`/api/kemitraan/${params.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ withProof }),
      });
      const json = await res.json();
      if (!json.success) { setErr(json.error || 'Gagal mengirim konfirmasi.'); return; }

      track('partnership_payment_confirmed', { method: tab, with_proof: withProof });
      setDone(true);
    } catch {
      setErr('Gagal terhubung. Coba lagi atau hubungi admin via WhatsApp.');
    } finally {
      setSending(false);
    }
  }

  const waAdmin = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
    `Halo admin Dawet Rengganis, saya ${lead?.nama || ''} sudah melakukan pembayaran aktivasi mitra Rp80.000. Mohon dicek & diundang ke Grup Mitra.`
  )}`;

  if (notFound) {
    return (
      <main className="min-h-screen grid place-items-center p-6" style={{ background: C.ivory }}>
        <div className="max-w-sm text-center rounded-3xl p-8" style={{ background: C.cream, border: `1px solid ${C.taupe}55` }}>
          <h1 className="font-serif text-2xl mb-2" style={{ color: C.forest }}>Data tidak ditemukan</h1>
          <p className="text-sm mb-5" style={{ color: C.brown }}>
            Tautan aktivasi tidak valid atau sudah kedaluwarsa. Silakan daftar ulang.
          </p>
          <a href="/kemitraan" className="inline-block rounded-full px-6 py-3 text-sm font-bold text-white" style={{ background: C.forest }}>
            Kembali ke halaman kemitraan
          </a>
        </div>
      </main>
    );
  }

  if (done) {
    return (
      <main className="min-h-screen grid place-items-center p-6" style={{ background: C.ivory }}>
        <div className="max-w-md text-center rounded-3xl p-8 sm:p-10" style={{ background: C.forest }}>
          <div className="text-5xl mb-4">🎉</div>
          <h1 className="font-serif text-2xl sm:text-3xl mb-3" style={{ color: C.ivory }}>
            Konfirmasi diterima
          </h1>
          <p className="text-sm leading-relaxed mb-6" style={{ color: '#F7F3E9CC' }}>
            Terima kasih{lead?.nama ? `, ${lead.nama}` : ''}. Pembayaranmu sedang kami cek. Setelah
            terverifikasi, kamu akan <b style={{ color: C.gold }}>diundang ke Grup Mitra</b> dan
            menerima katalog serta konten siap posting. Saldo Rp80.000 otomatis menjadi
            saldo belanja pertamamu.
          </p>
          <a
            href={waAdmin} target="_blank" rel="noopener noreferrer"
            onClick={() => track('partnership_whatsapp_click', { from: 'aktivasi_success' })}
            className="inline-block rounded-full px-7 py-3.5 text-sm font-bold text-white"
            style={{ background: '#25D366' }}
          >
            Hubungi Admin di WhatsApp →
          </a>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen px-5 py-10" style={{ background: C.ivory }}>
      <div className="max-w-lg mx-auto">
        <div className="text-center mb-7">
          <p className="text-[11px] tracking-[0.25em] uppercase mb-2" style={{ color: C.gold }}>Langkah terakhir</p>
          <h1 className="font-serif text-3xl mb-2" style={{ color: C.forest }}>Aktivasi Kemitraan</h1>
          <p className="text-sm" style={{ color: C.brown }}>
            {lead ? <>Halo <b>{lead.nama}</b> — selesaikan aktivasi untuk bergabung.</> : 'Memuat data…'}
          </p>
        </div>

        {/* Ringkasan biaya */}
        <div className="rounded-3xl p-6 mb-5" style={{ background: C.cream, border: `1px solid ${C.taupe}55` }}>
          <h2 className="text-xs font-bold uppercase tracking-wider mb-4" style={{ color: C.taupe }}>Ringkasan</h2>
          <div className="flex justify-between items-start mb-2">
            <div>
              <p className="font-semibold text-sm" style={{ color: C.brown }}>Biaya aktivasi mitra</p>
              <p className="text-xs mt-0.5" style={{ color: C.taupe }}>Dikonversi penuh jadi saldo belanja pertamamu</p>
            </div>
            <p className="font-serif text-xl font-bold shrink-0" style={{ color: C.forest }}>Rp80.000</p>
          </div>
          <div className="border-t mt-4 pt-3 flex justify-between items-center" style={{ borderColor: `${C.taupe}44` }}>
            <span className="font-bold text-sm" style={{ color: C.brown }}>Total bayar</span>
            <span className="font-serif text-2xl font-bold" style={{ color: C.forest }}>
              Rp{BIAYA_AKTIVASI.toLocaleString('id-ID')}
            </span>
          </div>
        </div>

        {/* Metode bayar */}
        <div className="rounded-3xl p-6 mb-5" style={{ background: C.cream, border: `1px solid ${C.taupe}55` }}>
          <div className="grid grid-cols-2 gap-3 mb-5">
            {(['qris', 'transfer'] as const).map((m) => (
              <button
                key={m} type="button" onClick={() => setTab(m)}
                className="py-3 rounded-xl border text-xs font-bold transition-all"
                style={tab === m
                  ? { background: C.forest, color: C.ivory, borderColor: C.forest }
                  : { background: '#fff', color: C.brown, borderColor: `${C.taupe}66` }}
              >
                {m === 'qris' ? '📸 Scan QRIS' : '🏦 Transfer Bank'}
              </button>
            ))}
          </div>

          {tab === 'qris' ? (
            <div className="text-center">
              {branding?.qrisImageUrl ? (
                <div className="w-52 h-52 bg-white mx-auto flex items-center justify-center rounded-2xl p-3 mb-3" style={{ border: `1px solid ${C.taupe}55` }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={branding.qrisImageUrl} alt="QRIS Dawet Rengganis" className="w-full h-full object-contain" />
                </div>
              ) : (
                <div className="w-52 h-52 bg-white mx-auto grid place-items-center rounded-2xl mb-3 text-xs px-4" style={{ border: `1px solid ${C.taupe}55`, color: C.taupe }}>
                  QRIS belum tersedia. Silakan pakai Transfer Bank atau hubungi admin.
                </div>
              )}
              <p className="text-xs" style={{ color: C.brown }}>
                Scan dengan e-wallet / mobile banking, lalu bayar <b>Rp80.000</b>.
              </p>
            </div>
          ) : (
            <div>
              {branding?.bankAccounts && branding.bankAccounts.length > 1 && (
                <div className="flex gap-2 mb-3 flex-wrap">
                  {branding.bankAccounts.map((acc, i) => (
                    <button key={i} type="button" onClick={() => setBankIdx(i)}
                      className="text-[11px] px-3 py-1.5 rounded-full border font-semibold"
                      style={bankIdx === i
                        ? { background: C.forest, color: C.ivory, borderColor: C.forest }
                        : { background: '#fff', color: C.brown, borderColor: `${C.taupe}66` }}>
                      {acc.bankName}
                    </button>
                  ))}
                </div>
              )}
              {branding?.bankAccounts && branding.bankAccounts.length > 0 ? (
                <div className="rounded-2xl p-4" style={{ background: '#fff', border: `1px solid ${C.taupe}44` }}>
                  <p className="text-xs mb-1" style={{ color: C.taupe }}>{branding.bankAccounts[bankIdx]?.bankName}</p>
                  <p className="font-mono font-bold text-lg mb-1" style={{ color: C.forest }}>
                    {branding.bankAccounts[bankIdx]?.accountNumber}
                  </p>
                  <p className="text-xs mb-3" style={{ color: C.brown }}>
                    a.n. {branding.bankAccounts[bankIdx]?.accountHolder}
                  </p>
                  <button type="button" onClick={() => copyRek(branding.bankAccounts?.[bankIdx]?.accountNumber || '')}
                    className="text-xs font-bold px-4 py-2 rounded-full" style={{ background: C.ivory, color: C.forest }}>
                    {copied ? '✓ Tersalin' : 'Salin nomor rekening'}
                  </button>
                </div>
              ) : (
                <p className="text-xs" style={{ color: C.taupe }}>
                  Rekening belum tersedia. Silakan pakai QRIS atau hubungi admin via WhatsApp.
                </p>
              )}
            </div>
          )}
        </div>

        {/* Upload bukti */}
        <div className="rounded-3xl p-6 mb-5" style={{ background: C.cream, border: `1px solid ${C.taupe}55` }}>
          <h2 className="text-sm font-bold mb-1" style={{ color: C.forest }}>Unggah bukti pembayaran</h2>
          <p className="text-xs mb-4" style={{ color: C.taupe }}>
            Opsional tapi sangat membantu — verifikasi jadi jauh lebih cepat.
          </p>
          <input
            type="file" accept="image/*" onChange={pickProof}
            className="block w-full text-xs mb-3 file:mr-3 file:rounded-lg file:border-0 file:px-4 file:py-2.5 file:text-xs file:font-bold"
            style={{ color: C.brown }}
          />
          {proofUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={proofUrl} alt="Pratinjau bukti bayar" className="w-full max-h-56 object-contain rounded-xl mb-3" style={{ border: `1px solid ${C.taupe}44` }} />
          )}
          {err && <p className="text-xs mb-3" style={{ color: '#C0392B' }}>{err}</p>}
          <button
            onClick={konfirmasi} disabled={sending || !lead}
            className="w-full rounded-full py-3.5 text-sm font-bold text-white disabled:opacity-60"
            style={{ background: C.gold }}
          >
            {sending ? 'Mengirim…' : 'Saya Sudah Bayar — Kirim Konfirmasi'}
          </button>
          <p className="text-[11px] text-center mt-3" style={{ color: C.taupe }}>
            Admin akan memverifikasi mutasi, lalu mengundangmu ke Grup Mitra.
          </p>
        </div>

        <p className="text-center text-xs" style={{ color: C.taupe }}>
          Ada kendala?{' '}
          <a href={waAdmin} target="_blank" rel="noopener noreferrer" className="underline font-semibold" style={{ color: C.forest }}>
            Hubungi admin via WhatsApp
          </a>
        </p>
      </div>
    </main>
  );
}
