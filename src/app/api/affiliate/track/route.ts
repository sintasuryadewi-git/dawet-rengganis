import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const aff = searchParams.get('aff');
  const chan = searchParams.get('chan') || 'other';

  if (!aff) {
    return NextResponse.json({ success: false, error: 'Affiliate referral code is missing' }, { status: 400 });
  }

  try {
    // Track click on database and browser local caching seamlessly
    await db.trackAffiliateClick(aff, chan);
    
    // Create redirection response to the main homepage catalog menu or a specified path
    const targetUrl = new URL('/', request.url);
    targetUrl.searchParams.set('aff_code', aff);
    targetUrl.searchParams.set('aff_chan', chan);
    
    // We return a cookie mapping to remember this affiliate lock for 30 days
    const response = NextResponse.redirect(targetUrl);
    response.cookies.set('rengganis_aff_code', aff, { maxAge: 60 * 60 * 24 * 30, path: '/' });
    response.cookies.set('rengganis_aff_chan', chan, { maxAge: 60 * 60 * 24 * 30, path: '/' });
    
    return response;
  } catch (err: any) {
    console.error('[Affiliate Track API Error]', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
