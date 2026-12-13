import { redirect } from 'next/navigation';
import { getCurrentHrUser, roleAllowed } from '@/lib/hr-auth';
import MitraAdminClient from './MitraAdminClient';

/**
 * Pendaftar Mitra — SERVER COMPONENT ber-gerbang owner/admin.
 * Verifikasi pembayaran aktivasi, ubah status, dan buat akun login mitra.
 */
export const dynamic = 'force-dynamic';

export default async function MitraAdminPage() {
  const user = await getCurrentHrUser();
  if (!user) redirect('/hr/login?next=/dashboard/mitra');

  if (!roleAllowed(user.role, ['owner', 'admin'])) {
    return (
      <main className="min-h-screen bg-[#efe2cc] grid place-items-center p-6">
        <div className="max-w-sm text-center bg-[#fffbf3] border border-[#e6d6ba] rounded-2xl p-7">
          <h1 className="text-lg font-bold text-[#d1431f] mb-2">Akses ditolak</h1>
          <p className="text-sm text-[#243528]">
            Halaman ini hanya untuk <b>owner</b> atau <b>admin</b>. Peran akun ini:{' '}
            <b>{user.role ?? 'belum diatur'}</b>.
          </p>
        </div>
      </main>
    );
  }

  return <MitraAdminClient />;
}
