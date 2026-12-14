import { NextResponse } from 'next/server';
import { getCurrentMitra } from '@/lib/mitra-auth';
import { getSaldo } from '@/lib/mitra-order';

/** Buku saldo mitra yang sedang login. mitra_id diambil dari sesi. */
export const dynamic = 'force-dynamic';

export async function GET() {
  const mitra = await getCurrentMitra();
  if (!mitra) return NextResponse.json({ success: false, error: 'Harus login sebagai mitra.' }, { status: 401 });
  const { saldo, tertahan, mutasi } = await getSaldo(mitra.mitraId);
  return NextResponse.json({ success: true, saldo, tertahan, mutasi });
}
