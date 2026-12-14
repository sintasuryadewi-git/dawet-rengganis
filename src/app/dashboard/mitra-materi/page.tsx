import { redirect } from 'next/navigation';
import { getCurrentHrUser, roleAllowed } from '@/lib/hr-auth';
import MitraMateriAdminClient from './MitraMateriAdminClient';

/**
 * Materi & Event Mitra — SERVER COMPONENT ber-gerbang.
 * Mengelola materi dan pengajuan acara boleh owner/admin/manager;
 * membayar cashback menambah saldo mitra, jadi dikunci owner di API.
 */
export const dynamic = 'force-dynamic';

export default async function MitraMateriPage() {
  const user = await getCurrentHrUser();
  if (!user) redirect('/hr/login?next=/dashboard/mitra-materi');

  if (!roleAllowed(user.role, ['owner', 'admin', 'manager'])) {
    return (
      <main className="min-h-screen bg-[#efe2cc] grid place-items-center p-6">
        <div className="max-w-sm text-center bg-[#fffbf3] border border-[#e6d6ba] rounded-2xl p-7">
          <h1 className="text-lg font-bold text-[#d1431f] mb-2">Akses ditolak</h1>
          <p className="text-sm text-[#243528]">
            Halaman ini untuk <b>owner</b>, <b>admin</b>, atau <b>manager</b>. Peran akun ini:{' '}
            <b>{user.role ?? 'belum diatur'}</b>.
          </p>
        </div>
      </main>
    );
  }

  return <MitraMateriAdminClient peran={user.role ?? ''} />;
}
