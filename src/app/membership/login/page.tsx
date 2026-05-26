'use client';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { db } from '@/lib/db';
import Link from 'next/link';

export default function LoginPage() {
  const router = useRouter();
  const [phoneOrEmail, setPhoneOrEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [demoMembers, setDemoMembers] = useState<any[]>([]);

  // Double Auth (Email OTP) states
  const [twoFactorCheckbox, setTwoFactorCheckbox] = useState(false);
  const [showOtpPanel, setShowOtpPanel] = useState(false);
  const [otpInput, setOtpInput] = useState('');
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [otpMessage, setOtpMessage] = useState('');
  const [authenticatedMember, setAuthenticatedMember] = useState<any>(null);

  // Google Auth Simulation State
  const [showGoogleModal, setShowGoogleModal] = useState(false);
  const [googleStep, setGoogleStep] = useState<'account' | 'whatsapp'>('account');
  const [selectedGoogleAcc, setSelectedGoogleAcc] = useState<{ name: string; email: string } | null>(null);
  const [googleWA, setGoogleWA] = useState('');

  useEffect(() => {
    const loadData = async () => {
      setDemoMembers(await db.getMembers());
    };
    loadData();
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!phoneOrEmail || !password) {
      setError('Harap isi semua kolom.');
      return;
    }

    const members = await db.getMembers();
    const found = members.find(m => m.phone === phoneOrEmail || m.email === phoneOrEmail);

    if (!found) {
      setError('Member tidak ditemukan. Silakan periksa kembali data Anda atau daftar baru.');
      return;
    }

    // Verify Password
    if (found.password && found.password !== password) {
      setError('Kata sandi yang Anda masukkan salah. Silakan coba lagi.');
      return;
    }

    // Check if Email Double Auth is enabled/checked
    if (twoFactorCheckbox) {
      const code = await db.sendEmailOTP(found.email);
      setGeneratedOtp(code);
      setAuthenticatedMember(found);
      setOtpMessage(`Kode OTP simulasi telah dikirim ke email ${found.email}. Kode Anda: ${code}`);
      setShowOtpPanel(true);
      return;
    }

    // Instant Direct Login
    db.setCurrentMember(found);
    setSuccess(true);

    setTimeout(() => {
      router.push('/');
    }, 1500);
  };

  const handleVerifyOTP = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!otpInput) {
      setError('Harap masukkan kode OTP.');
      return;
    }

    const verified = db.verifyEmailOTP(authenticatedMember.email, otpInput);
    if (!verified) {
      setError('Kode OTP salah atau tidak cocok. Silakan periksa kembali email Anda.');
      return;
    }

    // Authenticate successfully
    db.setCurrentMember(authenticatedMember);
    setSuccess(true);
    setShowOtpPanel(false);

    setTimeout(() => {
      router.push('/');
    }, 1500);
  };

  const handleSelectGoogleAccount = async (acc: { name: string; email: string }) => {
    setSelectedGoogleAcc(acc);
    
    // Check if account already exists
    const members = await db.getMembers();
    const found = members.find(m => m.email === acc.email);
    if (found) {
      db.setCurrentMember(found);
      setSuccess(true);
      setShowGoogleModal(false);
      setTimeout(() => {
        router.push('/');
      }, 1500);
    } else {
      setGoogleStep('whatsapp');
    }
  };

  const handleGoogleWASubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!googleWA || !selectedGoogleAcc) return;

    // Check if WA already registered
    const members = await db.getMembers();
    const existing = members.find(m => m.phone === googleWA);
    if (existing) {
      db.setCurrentMember(existing);
      setSuccess(true);
      setShowGoogleModal(false);
      setTimeout(() => {
        router.push('/');
      }, 1500);
      return;
    }

    // Register new member via Google
    const newMember = await db.addMember({
      name: selectedGoogleAcc.name,
      phone: googleWA,
      email: selectedGoogleAcc.email
    });

    db.setCurrentMember(newMember);
    setSuccess(true);
    setShowGoogleModal(false);
    
    setTimeout(() => {
      router.push('/');
    }, 1500);
  };

  const handleQuickDemoLogin = async (phone: string) => {
    const members = await db.getMembers();
    const found = members.find(m => m.phone === phone);
    if (found) {
      db.setCurrentMember(found);
      setSuccess(true);
      setTimeout(() => {
        router.push('/');
      }, 1000);
    }
  };

  return (
    <main className="min-h-screen bg-ivory flex items-center justify-center p-6 relative">
      <div className="absolute inset-0 opacity-5 bg-[url('https://www.transparenttextures.com/patterns/batik-subtle.png')] pointer-events-none"></div>
      
      <div className="max-w-md w-full bg-white rounded-3xl shadow-xl p-8 border border-gray-100 relative overflow-hidden">
        {/* Decorative top accent */}
        <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-primary via-gold to-primary"></div>
        
        <div className="text-center mb-8">
          <span className="font-serif italic text-gold text-lg">Sugeng Rawuh</span>
          <h1 className="text-3xl font-serif font-bold text-primaryHover mt-1">Masuk Membership</h1>
          <p className="text-sm text-gray-500 font-light mt-2">Masuk ke dalam dashboard untuk melacak pesanan dan memantau poin belanja.</p>
        </div>

        {error && (
          <div className="bg-red-50 text-red-700 text-sm p-4 rounded-xl mb-6 border border-red-100">
            ⚠️ {error}
          </div>
        )}

        {success && (
          <div className="bg-green-50 text-green-700 text-sm p-4 rounded-xl mb-6 border border-green-100 text-center animate-pulse">
            🎉 Berhasil Masuk! Mengalihkan ke Beranda...
          </div>
        )}

        {/* Premium Google Auth Quick Sign-In Button */}
        <div className="mb-6">
          <button
            type="button"
            onClick={() => {
              setGoogleStep('account');
              setShowGoogleModal(true);
            }}
            className="w-full py-3 border border-gray-200 rounded-xl hover:bg-gray-50 flex items-center justify-center gap-3 transition-colors shadow-sm font-semibold text-gray-700 text-sm bg-white"
          >
            <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            Masuk Cepat dengan Google
          </button>
          <div className="relative my-6 flex items-center justify-center">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-150"></div>
            </div>
            <span className="relative bg-white px-4 text-xs font-semibold text-gray-400 uppercase tracking-widest">Atau Manual</span>
          </div>
        </div>

        {/* Visual Simulated OTP notification for testing */}
        {otpMessage && (
          <div className="bg-amber-50 border border-gold/30 rounded-xl p-3.5 text-xs text-amber-900 mb-6 font-semibold animate-pulse leading-relaxed">
            🔔 {otpMessage}
          </div>
        )}

        {showOtpPanel ? (
          <form onSubmit={handleVerifyOTP} className="space-y-4 animate-in slide-in-from-bottom-2 duration-200">
            <p className="text-xs text-gray-500 font-light text-center mb-2">
              Keamanan Akun Ganda Aktif! Silakan masukkan 6 digit kode OTP yang baru saja dikirimkan ke email Anda.
            </p>
            <Input 
              label="Kode Verifikasi OTP" 
              placeholder="Masukkan 6 digit angka OTP" 
              required 
              type="text"
              value={otpInput} 
              onChange={(e) => setOtpInput(e.target.value)} 
            />
            <div className="pt-2">
              <Button fullWidth variant="primary" type="submit" disabled={success}>
                Verifikasi & Masuk
              </Button>
            </div>
            <button
              type="button"
              onClick={() => {
                setShowOtpPanel(false);
                setOtpMessage('');
                setOtpInput('');
              }}
              className="text-xs text-primary font-bold hover:underline block mx-auto mt-2"
            >
              Kembali ke Login Password
            </button>
          </form>
        ) : (
          <form onSubmit={handleLogin} className="space-y-4">
            <Input 
              label="Nomor WhatsApp atau Email" 
              placeholder="Contoh: 081234567890 / budi@mail.com" 
              required 
              value={phoneOrEmail} 
              onChange={(e) => setPhoneOrEmail(e.target.value)} 
            />
            <Input 
              label="Kata Sandi (Password)" 
              placeholder="Masukkan password Anda" 
              required 
              type="password"
              value={password} 
              onChange={(e) => setPassword(e.target.value)} 
            />

            {/* Double Auth Toggle Checkbox Option */}
            <div className="flex items-center gap-2.5 py-1 px-0.5">
              <input
                type="checkbox"
                id="twoFactorCheckbox"
                checked={twoFactorCheckbox}
                onChange={(e) => setTwoFactorCheckbox(e.target.checked)}
                className="w-4 h-4 text-primary bg-gray-100 border-gray-300 rounded focus:ring-primary focus:ring-2"
              />
              <label htmlFor="twoFactorCheckbox" className="text-xs font-semibold text-gray-600 cursor-pointer select-none">
                Aktifkan Autentikasi Ganda (Double Auth via Email OTP)
              </label>
            </div>

            <div className="pt-2">
              <Button fullWidth variant="primary" type="submit" disabled={success}>
                Masuk
              </Button>
            </div>
          </form>
        )}

        {/* Google Auth Dialog Modal Simulation */}
        {showGoogleModal && (
          <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white rounded-[2rem] max-w-sm w-full p-8 shadow-2xl border border-gray-100 animate-in zoom-in-95 duration-200 text-center">
              
              {googleStep === 'account' ? (
                <>
                  <svg className="w-8 h-8 mx-auto mb-4" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                  </svg>
                  <h3 className="text-lg font-bold text-gray-800">Masuk dengan Google</h3>
                  <p className="text-xs text-gray-500 mt-1">Pilih akun Google Anda untuk melanjutkan ke Rengganis</p>
                  
                  <div className="mt-6 space-y-3">
                    <button
                      type="button"
                      onClick={() => handleSelectGoogleAccount({ name: 'Budi Mitax', email: 'bmitax@gmail.com' })}
                      className="w-full p-3 border border-gray-150 rounded-2xl bg-white hover:bg-gray-50 text-left flex items-center gap-3 transition-colors"
                    >
                      <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white font-bold text-xs">
                        BM
                      </div>
                      <div>
                        <p className="text-xs font-bold text-gray-700">Budi Mitax</p>
                        <p className="text-[10px] text-gray-400">bmitax@gmail.com</p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSelectGoogleAccount({ name: 'Roro Ayu', email: 'roro.ayu@gmail.com' })}
                      className="w-full p-3 border border-gray-150 rounded-2xl bg-white hover:bg-gray-50 text-left flex items-center gap-3 transition-colors"
                    >
                      <div className="w-8 h-8 rounded-full bg-gold flex items-center justify-center text-primary font-bold text-xs">
                        RA
                      </div>
                      <div>
                        <p className="text-xs font-bold text-gray-700">Roro Ayu</p>
                        <p className="text-[10px] text-gray-400">roro.ayu@gmail.com</p>
                      </div>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowGoogleModal(false)}
                    className="mt-6 text-xs text-gray-400 hover:text-gray-600 font-semibold"
                  >
                    Batal
                  </button>
                </>
              ) : (
                <form onSubmit={handleGoogleWASubmit}>
                  <span className="text-2xl mb-2 inline-block">📱</span>
                  <h3 className="text-lg font-bold text-gray-800">Verifikasi WhatsApp</h3>
                  <p className="text-xs text-gray-500 mt-1 max-w-[240px] mx-auto">
                    Untuk mendaftarkan akun <strong className="font-semibold">{selectedGoogleAcc?.email}</strong>, harap masukkan nomor WhatsApp aktif Anda.
                  </p>

                  <div className="mt-6">
                    <Input
                      label="Nomor WhatsApp"
                      placeholder="Contoh: 081234567890"
                      required
                      type="tel"
                      value={googleWA}
                      onChange={(e) => setGoogleWA(e.target.value)}
                    />
                  </div>

                  <div className="flex gap-3 mt-6 pt-4 border-t border-gray-100">
                    <button
                      type="button"
                      onClick={() => setGoogleStep('account')}
                      className="flex-1 py-2.5 border border-gray-200 text-xs font-bold text-gray-600 rounded-xl hover:bg-gray-50"
                    >
                      Kembali
                    </button>
                    <button
                      type="submit"
                      className="flex-1 py-2.5 bg-primary text-white text-xs font-bold rounded-xl hover:bg-primaryHover"
                    >
                      Selesaikan & Masuk
                    </button>
                  </div>
                </form>
              )}

            </div>
          </div>
        )}

        {/* Demo Credentials Box */}
        {demoMembers.length > 0 && (
          <div className="mt-8 bg-gold/5 border border-gold/20 rounded-2xl p-4">
            <h3 className="text-xs font-semibold text-goldHover uppercase tracking-wider mb-2">Akun Demo (Klik untuk Masuk Cepat):</h3>
            <div className="space-y-2">
              {demoMembers.slice(0, 2).map((m) => (
                <button
                  key={m.id}
                  onClick={() => handleQuickDemoLogin(m.phone)}
                  type="button"
                  className="w-full text-left bg-white p-2.5 rounded-xl border border-gold/20 text-xs flex justify-between hover:bg-gold/10 transition-colors"
                >
                  <span className="font-semibold text-primary">{m.name}</span>
                  <span className="text-gray-500">{m.phone}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="text-center mt-6 text-sm text-gray-600">
          Belum terdaftar sebagai member?{' '}
          <Link href="/membership/daftar">
            <span className="text-primary font-semibold hover:underline cursor-pointer">Daftar sekarang</span>
          </Link>
        </div>
        
        <div className="text-center mt-4">
          <Link href="/">
            <span className="text-xs text-gray-400 hover:text-primary transition-colors cursor-pointer">&larr; Kembali ke Beranda</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
