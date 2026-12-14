import { redirect } from 'next/navigation';
import { roleAllowed, type HrRole, type HrUser } from './hr-auth';
import { getAdminUserAman } from './admin-guard';

/**
 * Gerbang satu pintu untuk seluruh halaman /dashboard.
 *
 * Sebelumnya ada dua sistem: sesi peramban dengan satu username dan
 * password yang dipakai bersama, dan sesi Supabase Auth berbasis peran.
 * Yang pertama menyimpan passwordnya apa adanya dan tidak meninggalkan
 * jejak siapa melakukan apa, jadi yang tersisa sekarang hanya Supabase.
 *
 * Dipakai dari SERVER COMPONENT. Pemeriksaannya terjadi sebelum halaman
 * dikirim, bukan setelah tampil di layar — halaman yang tidak boleh
 * dibuka tidak pernah sampai ke peramban.
 */

export interface HasilGerbang {
  user: HrUser;
  ditolak: boolean;
}

export async function jagaDashboard(
  next: string,
  izin: HrRole[] = ['owner', 'admin']
): Promise<HasilGerbang> {
  // Dibaca lewat penjaga, bukan getCurrentHrUser langsung: pembacaan
  // sesi memanggil Supabase, dan panggilan yang gagal akan melempar.
  // Tanpa penjaga, Supabase yang sedang terganggu membuat SELURUH
  // dashboard menjawab 500 — bukan meminta login, dan tanpa petunjuk
  // apa pun soal sebabnya.
  const user = await getAdminUserAman();
  if (!user) redirect(`/hr/login?next=${encodeURIComponent(next)}`);
  return { user, ditolak: !roleAllowed(user.role, izin) };
}

/** Halaman penolakan yang sama di mana-mana, supaya pesannya konsisten. */
export function AksesDitolak({ peran, izin }: { peran: string | null; izin: HrRole[] }) {
  return (
    <main className="min-h-screen bg-[#efe2cc] grid place-items-center p-6">
      <div className="max-w-sm text-center bg-[#fffbf3] border border-[#e6d6ba] rounded-2xl p-7">
        <h1 className="text-lg font-bold text-[#d1431f] mb-2">Akses ditolak</h1>
        <p className="text-sm text-[#243528]">
          Halaman ini untuk peran <b>{izin.join(', ')}</b>. Peran akun ini:{' '}
          <b>{peran ?? 'belum diatur'}</b>.
        </p>
        <p className="text-xs text-[#6F6354] mt-3">
          Kalau seharusnya kamu punya akses, minta owner mengubah peranmu di tabel{' '}
          <code>app_users</code>.
        </p>
      </div>
    </main>
  );
}
