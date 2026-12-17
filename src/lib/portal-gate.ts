import { redirect } from 'next/navigation';
import type { HrUser } from './hr-auth';
import { getAdminUserAman } from './admin-guard';

/**
 * Gerbang satu pintu untuk seluruh halaman /portal.
 *
 * Sama persis alasannya dengan jagaDashboard: pembacaan sesi memanggil
 * Supabase, dan panggilan yang gagal akan melempar. Tanpa penjaga, Supabase
 * yang sedang terganggu membuat SELURUH portal karyawan menjawab 500 —
 * bukan meminta login, dan tanpa petunjuk apa pun soal sebabnya. Dashboard
 * sudah diperbaiki begini; portal terlewat waktu itu.
 */
export async function jagaPortal(next: string): Promise<HrUser> {
  const user = await getAdminUserAman();
  if (!user) redirect(`/hr/login?next=${encodeURIComponent(next)}`);
  return user;
}
