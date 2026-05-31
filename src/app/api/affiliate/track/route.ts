import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import crypto from 'crypto';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const aff = searchParams.get('aff');
  const chan = searchParams.get('chan') || 'other';

  if (!aff) {
    return NextResponse.json({ success: false, error: 'Affiliate referral code is missing' }, { status: 400 });
  }

  try {
    // 1. Get client IP address and compute SHA256 hash for privacy
    const ip = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || '127.0.0.1';
    const ipHash = crypto.createHash('sha256').update(ip.split(',')[0].trim()).digest('hex');

    // 2. Extract User-Agent and Referrer headers
    const userAgent = request.headers.get('user-agent') || '';
    const referrer = request.headers.get('referer') || '';

    // 3. Session management cookies logic
    const cookies = request.headers.get('cookie') || '';
    let sessionId = '';
    const match = cookies.match(/rengganis_aff_session=([^;]+)/);
    if (match) {
      sessionId = match[1];
    } else {
      sessionId = crypto.randomUUID();
    }

    // 4. Track click with full analytics tracking details on database
    await db.trackAffiliateClick(aff, chan, ipHash, userAgent, referrer, sessionId);
    
    // Create redirection response to the main homepage catalog menu
    const targetUrl = new URL('/', request.url);
    targetUrl.searchParams.set('aff_code', aff);
    targetUrl.searchParams.set('aff_chan', chan);
    
    const response = NextResponse.redirect(targetUrl);

    // We return cookies mapping to remember this affiliate lock for 30 days
    const cookieOptions = { maxAge: 60 * 60 * 24 * 30, path: '/', httpOnly: false, sameSite: 'lax' as const };
    response.cookies.set('rengganis_aff_code', aff, cookieOptions);
    response.cookies.set('rengganis_aff_chan', chan, cookieOptions);
    response.cookies.set('rengganis_aff_session', sessionId, { ...cookieOptions, httpOnly: true });
    
    return response;
  } catch (err: any) {
    console.error('[Affiliate Track API Error]', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
