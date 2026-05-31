import { NextResponse } from 'next/server';
import { db, supabase } from '@/lib/db';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { code, channel, viewCount, weekStartDate } = body;

    if (!code || !channel || viewCount === undefined || !weekStartDate) {
      return NextResponse.json(
        { success: false, error: 'Parameter code, channel, viewCount, dan weekStartDate wajib diisi.' },
        { status: 400 }
      );
    }

    const countVal = parseInt(viewCount);
    if (isNaN(countVal) || countVal < 0) {
      return NextResponse.json(
        { success: false, error: 'Jumlah view harus berupa angka non-negatif.' },
        { status: 400 }
      );
    }

    const codeUpper = code.toUpperCase();

    if (db.hasSupabase()) {
      // Check if entry already exists to update, else insert (upsert pattern)
      const { data: existing } = await supabase
        .from('affiliate_self_reported_views')
        .select('id')
        .eq('affiliate_code', codeUpper)
        .eq('channel', channel)
        .eq('week_start_date', weekStartDate)
        .maybeSingle();

      if (existing) {
        const { error } = await supabase
          .from('affiliate_self_reported_views')
          .update({ view_count: countVal, reported_at: new Date().toISOString() })
          .eq('id', existing.id);
        
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('affiliate_self_reported_views')
          .insert({
            affiliate_code: codeUpper,
            channel,
            view_count: countVal,
            week_start_date: weekStartDate
          });

        if (error) throw error;
      }

      return NextResponse.json({ success: true });
    } else {
      // Local fallback mock database implementation
      const views = db.getStorage<any[]>('rengganis_aff_self_reported_views', []);
      const index = views.findIndex(
        v => v.affiliate_code === codeUpper && v.channel === channel && v.week_start_date === weekStartDate
      );

      if (index !== -1) {
        views[index].view_count = countVal;
        views[index].reported_at = new Date().toISOString();
      } else {
        views.push({
          id: 'view-' + Math.random().toString(36).substr(2, 9),
          affiliate_code: codeUpper,
          channel,
          view_count: countVal,
          week_start_date: weekStartDate,
          reported_at: new Date().toISOString()
        });
      }

      db.setStorage('rengganis_aff_self_reported_views', views);
      return NextResponse.json({ success: true });
    }
  } catch (err: any) {
    console.error('[Affiliate Views POST API Error]', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
