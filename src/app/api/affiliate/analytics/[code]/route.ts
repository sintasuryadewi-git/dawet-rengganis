import { NextResponse } from 'next/server';
import { db, supabase } from '@/lib/db';

export const dynamic = 'force-dynamic';

const COMMISSION_PER_CUP = 1500;
const BASELINE_CR_FOR_NEW = 0.20;
const MIN_CLICKS_FOR_RELIABLE_CR = 30;
const SETTLEMENT_WINDOW_DAYS = 7;

export async function GET(
  request: Request,
  { params }: { params: { code: string } }
) {
  const code = params.code?.toUpperCase();
  if (!code) {
    return NextResponse.json({ success: false, error: 'Kode referral affiliate dibutuhkan.' }, { status: 400 });
  }

  try {
    // 1. Get the affiliate profile details
    const affiliate = await db.getAffiliateByCode(code);
    if (!affiliate) {
      return NextResponse.json({ success: false, error: 'Affiliate tidak ditemukan atau dinonaktifkan.' }, { status: 404 });
    }

    const now = new Date();
    const periodLabel = "30 hari terakhir";
    const startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    const endDate = now.toISOString();

    // Initialize values
    let totalClicks = 0;
    let totalDeals = 0;
    let totalCommission = 0;
    let pendingSettlement = 0;
    let availableWithdrawal = Number(affiliate.wallet_balance) || 0;

    let targetAmount = 0;
    let selfReportedViews: any[] = [];
    let withdrawalsList: any[] = [];
    let commissionsList: any[] = [];
    const channelClicksMap: Record<string, number> = {
      whatsapp: 0,
      instagram: 0,
      tiktok: 0,
      youtube: 0,
      copy: 0,
      other: 0
    };
    const channelDealsMap: Record<string, number> = {
      whatsapp: 0,
      instagram: 0,
      tiktok: 0,
      youtube: 0,
      copy: 0,
      other: 0
    };
    const channelCommissionMap: Record<string, number> = {
      whatsapp: 0,
      instagram: 0,
      tiktok: 0,
      youtube: 0,
      copy: 0,
      other: 0
    };

    if (db.hasSupabase()) {
      // 2. Fetch clicks from Supabase affiliate_clicks
      const { data: clicksData } = await supabase
        .from('affiliate_clicks')
        .select('channel')
        .eq('affiliate_code', code)
        .gte('clicked_at', startDate);

      if (clicksData) {
        totalClicks = clicksData.length;
        clicksData.forEach(c => {
          const chan = c.channel?.toLowerCase() || 'other';
          const resolvedChan = channelClicksMap[chan] !== undefined ? chan : 'other';
          channelClicksMap[resolvedChan]++;
        });
      }

      // 3. Fetch orders from Supabase order attribution
      const { data: ordersData } = await supabase
        .from('orders')
        .select('id, payment_status, total_amount, created_at, affiliate_channel, order_items(quantity)')
        .eq('affiliate_code', code)
        .eq('payment_status', 'paid')
        .gte('created_at', startDate);

      if (ordersData) {
        ordersData.forEach(o => {
          const chan = o.affiliate_channel?.toLowerCase() || 'other';
          const resolvedChan = channelClicksMap[chan] !== undefined ? chan : 'other';
          
          // Sum total cups for commission calculation
          let cups = 0;
          if (Array.isArray(o.order_items)) {
            cups = o.order_items.reduce((sum: number, it: any) => sum + (Number(it.quantity) || 0), 0);
          }
          const orderCommission = cups * COMMISSION_PER_CUP;

          totalDeals++;
          totalCommission += orderCommission;
          channelDealsMap[resolvedChan]++;
          channelCommissionMap[resolvedChan] += orderCommission;

          // Check if order falls in settlement penahanan window (7 days)
          const orderDate = new Date(o.created_at);
          const daysDiff = (now.getTime() - orderDate.getTime()) / (1000 * 30 * 24 * 60); // minutes/hours/days
          const daysCount = (now.getTime() - orderDate.getTime()) / (1000 * 60 * 60 * 24);
          if (daysCount < SETTLEMENT_WINDOW_DAYS) {
            pendingSettlement += orderCommission;
          }
        });
      }

      // 4. Fetch goal for current month from affiliate_goals
      const currentYear = now.getFullYear();
      const currentMonth = now.getMonth() + 1;
      const { data: goalData } = await supabase
        .from('affiliate_goals')
        .select('target_amount')
        .eq('affiliate_code', code)
        .eq('period_year', currentYear)
        .eq('period_month', currentMonth)
        .maybeSingle();

      if (goalData) {
        targetAmount = goalData.target_amount;
      }

      // 5. Fetch self reported views
      const { data: viewsData } = await supabase
        .from('affiliate_self_reported_views')
        .select('channel, view_count, week_start_date')
        .eq('affiliate_code', code)
        .order('week_start_date', { ascending: false });

      if (viewsData) {
        selfReportedViews = viewsData.map(v => ({
          channel: v.channel,
          viewCount: v.view_count,
          weekStartDate: v.week_start_date
        }));
      }

      // 6. Fetch affiliate withdrawals history
      const { data: withdrawalsData } = await supabase
        .from('affiliate_withdrawals')
        .select('*')
        .eq('affiliate_id', affiliate.id)
        .order('created_at', { ascending: false });
      if (withdrawalsData) {
        withdrawalsList = withdrawalsData;
      }

      // 7. Fetch affiliate commissions history from Supabase with order details
      const { data: commsData } = await supabase
        .from('affiliate_commissions')
        .select('*, orders(order_number)')
        .eq('affiliate_id', affiliate.id)
        .order('created_at', { ascending: false });
      
      if (commsData) {
        commissionsList = commsData.map((c: any) => ({
          id: c.id,
          order_id: c.order_id,
          orderNumber: c.orders?.order_number || `Order ID: ${c.order_id.slice(0, 8)}`,
          amount: Number(c.amount || 0),
          status: c.status,
          created_at: c.created_at
        }));
      }
    } else {
      // Local fallback mock calculation
      const clicksList = db.getStorage<any[]>('rengganis_affiliate_clicks', []);
      const affClicks = clicksList.filter(c => c.affiliate_code === code && c.clicked_at >= startDate);
      totalClicks = affClicks.length;
      affClicks.forEach(c => {
        const chan = c.channel?.toLowerCase() || 'other';
        const resolvedChan = channelClicksMap[chan] !== undefined ? chan : 'other';
        channelClicksMap[resolvedChan]++;
      });

      // Fetch fallback mock commissions
      const commissionList = db.getStorage<any[]>('rengganis_affiliate_commissions', []).filter(c => c.affiliate_id === affiliate.id);
      const ordersList = db.getStorage<any[]>('rengganis_orders', []);
      
      commissionList.forEach(c => {
        totalDeals++;
        totalCommission += Number(c.amount);
        const resolvedChan = 'other';
        channelDealsMap[resolvedChan]++;
        channelCommissionMap[resolvedChan] += Number(c.amount);
      });

      // Map orderNumber for fallback commissions
      commissionsList = commissionList.map(c => {
        const matchedOrder = ordersList.find(o => o.id === c.order_id);
        return {
          id: c.id,
          order_id: c.order_id,
          orderNumber: matchedOrder ? matchedOrder.orderNumber : `Order ID: ${c.order_id.slice(0, 8)}`,
          amount: Number(c.amount || 0),
          status: c.status,
          created_at: c.created_at
        };
      });
      commissionsList.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

      // Fetch fallback mock withdrawals
      withdrawalsList = db.getStorage<any[]>('rengganis_affiliate_withdrawals', []).filter(w => w.affiliate_id === affiliate.id);
    }

    // Formulas & Business Logic Calculations
    const clickToDealRate = totalClicks > 0 ? totalDeals / totalClicks : 0;
    const avgCommissionPerDeal = totalDeals > 0 ? totalCommission / totalDeals : COMMISSION_PER_CUP;

    // Goal tracking paces
    const remaining = Math.max(0, targetAmount - totalCommission);
    const dealsNeeded = Math.ceil(remaining / COMMISSION_PER_CUP);
    const effectiveCR = totalClicks >= MIN_CLICKS_FOR_RELIABLE_CR ? clickToDealRate : BASELINE_CR_FOR_NEW;
    const clicksNeeded = Math.ceil(dealsNeeded / effectiveCR);
    const progressPercent = targetAmount > 0 ? Math.min(100, Math.round((totalCommission / targetAmount) * 100)) : 0;

    const currentDay = now.getDate();
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const expectedProgress = (currentDay / daysInMonth) * 100;
    const isOnTrack = targetAmount > 0 ? (progressPercent >= expectedProgress - 10) : false;

    // Channel stats mapping
    const channelsList: any[] = Object.keys(channelClicksMap).map(key => {
      const clicks = channelClicksMap[key];
      const deals = channelDealsMap[key];
      const commission = channelCommissionMap[key];
      const crPercent = clicks > 0 ? Number(((deals / clicks) * 100).toFixed(1)) : 0;
      
      let label = key === 'whatsapp' ? 'WhatsApp' : key === 'instagram' ? 'Instagram' : key === 'tiktok' ? 'TikTok' : key === 'youtube' ? 'Youtube Shorts' : key === 'copy' ? 'Salin Tautan' : 'Platform Lain';

      return {
        channel: key,
        label,
        clicks,
        deals,
        commission,
        crPercent,
        rank: 99
      };
    });

    // Sort by CR and compute ranking
    channelsList.sort((a, b) => b.crPercent - a.crPercent);
    channelsList.forEach((chan, index) => {
      chan.rank = index + 1;
      
      // Dynamic badges assignment
      if (chan.clicks >= 30 && index === 0 && chan.crPercent > 0) {
        chan.badge = 'top';
      } else if (chan.clicks >= 30 && chan.crPercent < 2) {
        chan.badge = 'needs_evaluation';
      } else if (chan.clicks > 50 && chan.crPercent < 5) {
        chan.badge = 'high_volume';
      } else {
        chan.badge = null;
      }
    });

    // Recommendations generator
    const recommendations: any[] = [];
    const bestChannel = channelsList.find(c => c.clicks >= MIN_CLICKS_FOR_RELIABLE_CR);
    if (bestChannel && bestChannel.crPercent > 4) {
      recommendations.push({
        type: 'tip',
        message: `Channel ${bestChannel.label} kamu CR-nya sangat tinggi (${bestChannel.crPercent}%). Share tautan promo lebih sering di sana untuk melipatgandakan penghasilan!`
      });
    } else if (totalClicks > 0 && totalDeals === 0) {
      recommendations.push({
        type: 'warning',
        message: 'Tautanmu sudah banyak diklik tapi belum ada pembelian. Coba sematkan caption kupon DAWET RENGGANIS agar audiens lebih tertarik membeli!'
      });
    } else if (progressPercent >= 100) {
      recommendations.push({
        type: 'celebrate',
        message: '🎉 Selamat! Target komisi bulanan Anda telah tercapai penuh. Teruskan semangat juangnya!'
      });
    } else {
      recommendations.push({
        type: 'tip',
        message: 'Bagikan caption Outreach Kit harian Anda di status WA & bio Instagram secara teratur untuk memancing deal awal.'
      });
    }

    return NextResponse.json({
      success: true,
      affiliate: {
        code: affiliate.code,
        name: affiliate.name,
        activeSince: affiliate.created_at || now.toISOString()
      },
      period: {
        label: periodLabel,
        startDate,
        endDate
      },
      funnel: {
        totalClicks,
        totalDeals,
        totalCommission,
        clickToDealRate,
        avgCommissionPerDeal
      },
      goal: {
        isSet: targetAmount > 0,
        targetAmount,
        currentAmount: totalCommission,
        progressPercent,
        dealsNeeded,
        clicksNeeded,
        isOnTrack
      },
      balance: {
        totalEarned: Number(affiliate.wallet_balance) + pendingSettlement, // estimated total
        pendingSettlement,
        availableWithdrawal
      },
      channels: channelsList,
      selfReportedViews,
      withdrawals: withdrawalsList,
      commissions: commissionsList,
      recommendations
    });
  } catch (err: any) {
    console.error('[Affiliate Analytics API Route Error]', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
