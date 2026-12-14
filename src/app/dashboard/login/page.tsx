import { redirect } from 'next/navigation';

/**
 * Alamat login lama. Dipertahankan sebagai pengalih, bukan dihapus,
 * supaya tautan dan bookmark lama tidak berakhir di halaman 404.
 */
export const dynamic = 'force-dynamic';

export default function LoginLama() {
  redirect('/hr/login?next=/dashboard');
}
