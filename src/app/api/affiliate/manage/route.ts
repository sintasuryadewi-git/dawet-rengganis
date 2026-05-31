import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { action, name, phone, email, memberId, affiliateId, amount, method, details, withdrawalId, status } = body;

    // 1. REGISTER NEW AFFILIATE
    if (action === 'register') {
      if (!name || !phone || !email) {
        return NextResponse.json({ success: false, error: 'Nama, WhatsApp, dan Email wajib diisi.' }, { status: 400 });
      }
      const newAff = await db.registerAffiliate(name, phone, email, memberId, body.platform, body.username);
      return NextResponse.json({ success: true, affiliate: newAff });
    }

    // 2. REQUEST COMMISSION WITHDRAWAL
    if (action === 'withdraw') {
      if (!affiliateId || !amount || !method || !details) {
        return NextResponse.json({ success: false, error: 'Data pengajuan penarikan dana belum lengkap.' }, { status: 400 });
      }
      const amountNum = parseFloat(amount);
      if (isNaN(amountNum) || amountNum <= 0) {
        return NextResponse.json({ success: false, error: 'Jumlah penarikan harus berupa angka positif.' }, { status: 400 });
      }
      
      const newWdr = await db.requestAffiliateWithdrawal(affiliateId, amountNum, method, details);
      return NextResponse.json({ success: true, withdrawal: newWdr });
    }

    // 3. ADMIN: UPDATE WITHDRAWAL STATUS
    if (action === 'update_withdrawal_status') {
      if (!withdrawalId || !status) {
        return NextResponse.json({ success: false, error: 'ID withdraw dan Status dibutuhkan.' }, { status: 400 });
      }
      await db.updateWithdrawalStatus(withdrawalId, status);
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ success: false, error: 'Aksi tidak dikenal' }, { status: 400 });
  } catch (err: any) {
    console.error('[Affiliate Manage API Error]', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action');
    const affiliateId = searchParams.get('affiliateId');
    const code = searchParams.get('code');

    // 1. GET AFFILIATE BY REFERRAL CODE
    if (action === 'get_by_code' && code) {
      const aff = await db.getAffiliateByCode(code);
      return NextResponse.json({ success: true, affiliate: aff });
    }

    // 2. GET PERFORMANCE ANALYTICS
    if (action === 'analytics' && affiliateId) {
      const analytics = await db.getAffiliateAnalytics(affiliateId);
      const withdrawals = await db.getAffiliateWithdrawals(affiliateId);
      return NextResponse.json({ success: true, analytics, withdrawals });
    }

    // 3. ADMIN: GET ALL WITHDRAWAL REQUESTS
    if (action === 'get_all_withdrawals') {
      const list = await db.getAllWithdrawals();
      return NextResponse.json({ success: true, withdrawals: list });
    }

    // 4. ADMIN: GET ALL AFFILIATES LISTING
    if (action === 'get_all_affiliates') {
      const list = await db.getAllAffiliates();
      return NextResponse.json({ success: true, affiliates: list });
    }

    return NextResponse.json({ success: false, error: 'Aksi GET tidak valid' }, { status: 400 });
  } catch (err: any) {
    console.error('[Affiliate Manage GET Error]', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
