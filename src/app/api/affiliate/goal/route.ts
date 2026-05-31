import { NextResponse } from 'next/server';
import { db, supabase } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get('code')?.toUpperCase();
    const yearStr = searchParams.get('year');
    const monthStr = searchParams.get('month');

    if (!code) {
      return NextResponse.json({ success: false, error: 'Kode referral affiliate dibutuhkan.' }, { status: 400 });
    }

    const now = new Date();
    const year = yearStr ? parseInt(yearStr) : now.getFullYear();
    const month = monthStr ? parseInt(monthStr) : now.getMonth() + 1;

    if (db.hasSupabase()) {
      const { data, error } = await supabase
        .from('affiliate_goals')
        .select('*')
        .eq('affiliate_code', code)
        .eq('period_year', year)
        .eq('period_month', month)
        .maybeSingle();

      return NextResponse.json({ success: true, goal: data || null });
    } else {
      const goals = db.getStorage<any[]>('rengganis_affiliate_goals', []);
      const goal = goals.find(g => g.affiliate_code === code && g.period_year === year && g.period_month === month) || null;
      return NextResponse.json({ success: true, goal });
    }
  } catch (err: any) {
    console.error('[Affiliate Goal GET API Error]', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { code, targetAmount, year, month } = body;

    if (!code || !targetAmount) {
      return NextResponse.json({ success: false, error: 'Parameter code dan targetAmount wajib diisi.' }, { status: 400 });
    }

    const now = new Date();
    const goalYear = year || now.getFullYear();
    const goalMonth = month || now.getMonth() + 1;
    const amountVal = parseInt(targetAmount);

    if (isNaN(amountVal) || amountVal <= 0) {
      return NextResponse.json({ success: false, error: 'Jumlah target harus berupa angka positif.' }, { status: 400 });
    }

    if (db.hasSupabase()) {
      // Check if target already exists to update, else insert (upsert)
      const { data: existing } = await supabase
        .from('affiliate_goals')
        .select('id')
        .eq('affiliate_code', code.toUpperCase())
        .eq('period_year', goalYear)
        .eq('period_month', goalMonth)
        .maybeSingle();

      if (existing) {
        const { error } = await supabase
          .from('affiliate_goals')
          .update({ target_amount: amountVal })
          .eq('id', existing.id);
        
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('affiliate_goals')
          .insert({
            affiliate_code: code.toUpperCase(),
            target_amount: amountVal,
            period_year: goalYear,
            period_month: goalMonth
          });

        if (error) throw error;
      }
      
      return NextResponse.json({ success: true });
    } else {
      const goals = db.getStorage<any[]>('rengganis_affiliate_goals', []);
      const index = goals.findIndex(g => g.affiliate_code === code.toUpperCase() && g.period_year === goalYear && g.period_month === goalMonth);
      if (index !== -1) {
        goals[index].target_amount = amountVal;
      } else {
        goals.push({
          id: 'goal-' + Math.random().toString(36).substr(2, 9),
          affiliate_code: code.toUpperCase(),
          target_amount: amountVal,
          period_year: goalYear,
          period_month: goalMonth,
          created_at: new Date().toISOString()
        });
      }
      db.setStorage('rengganis_affiliate_goals', goals);
      return NextResponse.json({ success: true });
    }
  } catch (err: any) {
    console.error('[Affiliate Goal POST API Error]', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
