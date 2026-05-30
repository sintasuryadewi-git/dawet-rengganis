import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getGA4DashboardData } from '@/lib/googleAnalytics';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action');
    const memberId = searchParams.get('memberId');

    // 1. GET PENDING STAMP REQUESTS FOR CASHIER
    if (action === 'pending') {
      const list = await db.getPendingStampRequests();
      return NextResponse.json({ success: true, requests: list });
    }

    // 2. GET CURRENT MEMBER STAMP CARD STATUS
    if (action === 'member_card' && memberId) {
      const card = await db.getMemberStamps(memberId);
      const config = await db.getLoyaltyConfig();
      return NextResponse.json({ success: true, card, config });
    }

    // 3. GET LOYALTY SETTINGS CONFIG
    if (action === 'config') {
      const config = await db.getLoyaltyConfig();
      return NextResponse.json({ success: true, config });
    }

    // 4. ADMIN: SEARCH MEMBER BY PHONE FOR MANUAL REDEMPTION
    if (action === 'search_member') {
      const phone = searchParams.get('phone');
      if (!phone) {
        return NextResponse.json({ success: false, error: 'Nomor telepon dibutuhkan.' }, { status: 400 });
      }
      
      const allMembers = await db.getMembers();
      const cleanInput = phone.replace(/[^0-9]/g, '');
      const found = allMembers.find(m => m.phone.replace(/[^0-9]/g, '') === cleanInput);
      
      if (!found) {
        return NextResponse.json({ success: false, error: 'Member tidak ditemukan.' }, { status: 404 });
      }
      
      const card = await db.getMemberStamps(found.id);
      const config = await db.getLoyaltyConfig();
      return NextResponse.json({ success: true, member: found, card, config });
    }

    // 5. ADMIN: GET VISITOR ANALYTICS DASHBOARD DATA
    if (action === 'analytics') {
      const days = Number(searchParams.get('days') || '7');
      const localData = await db.getAnalyticsDashboardData(days);
      
      try {
        const ga4Data = await getGA4DashboardData(days);
        if (ga4Data) {
          const mergedData = {
            ...ga4Data,
            conversionFunnel: localData.conversionFunnel,
            overview: {
              ...ga4Data.overview,
              conversionRate: localData.overview.conversionRate
            }
          };
          return NextResponse.json({ success: true, analytics: mergedData, source: 'google_analytics' });
        }
      } catch (gaError) {
        console.error('[GA4 API route fallback]', gaError);
      }
      
      return NextResponse.json({ success: true, analytics: localData, source: 'local_database' });
    }

    return NextResponse.json({ success: false, error: 'Aksi GET tidak valid.' }, { status: 400 });
  } catch (err: any) {
    console.error('[Stamp Manage GET Error]', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { action, requestId, memberId } = body;

    // 1. APPROVE PENDING STAMP REQUEST
    if (action === 'approve') {
      if (!requestId) {
        return NextResponse.json({ success: false, error: 'ID Request wajib disertakan.' }, { status: 400 });
      }
      await db.approveStampRequest(requestId);
      return NextResponse.json({ success: true });
    }

    // 2. REJECT PENDING STAMP REQUEST
    if (action === 'reject') {
      if (!requestId) {
        return NextResponse.json({ success: false, error: 'ID Request wajib disertakan.' }, { status: 400 });
      }
      await db.rejectStampRequest(requestId);
      return NextResponse.json({ success: true });
    }

    // 3. REDEEM ACCUMULATED REWARD
    if (action === 'redeem') {
      if (!memberId) {
        return NextResponse.json({ success: false, error: 'ID Member wajib disertakan.' }, { status: 400 });
      }
      const updatedCard = await db.redeemStampReward(memberId);
      return NextResponse.json({ success: true, card: updatedCard });
    }

    // 4. RESET ANALYTICS
    if (action === 'reset_analytics') {
      await db.clearAnalyticsData();
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ success: false, error: 'Aksi POST tidak dikenal.' }, { status: 400 });
  } catch (err: any) {
    console.error('[Stamp Manage POST Error]', err);
    return NextResponse.json({ success: false, error: err.message || 'Gagal memproses tindakan.' }, { status: 500 });
  }
}
