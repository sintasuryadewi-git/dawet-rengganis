import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { memberId, stampsRequested, qrCodeId } = body;

    if (!memberId) {
      return NextResponse.json({ success: false, error: 'ID Member wajib disertakan.' }, { status: 400 });
    }

    const qty = parseInt(stampsRequested) || 1;
    if (qty <= 0) {
      return NextResponse.json({ success: false, error: 'Jumlah pengajuan stempel tidak valid.' }, { status: 400 });
    }

    // Call database create request (which includes rate-limiting checks internally)
    const newRequest = await db.createStampRequest(memberId, qty, qrCodeId);
    return NextResponse.json({ success: true, request: newRequest });
  } catch (err: any) {
    console.error('[Stamp Request API Error]', err);
    return NextResponse.json({ success: false, error: err.message || 'Gagal mengirimkan permohonan stempel.' }, { status: 500 });
  }
}
