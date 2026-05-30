import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { action, session, sessionId, eventType, eventData } = body;

    // 1. CREATE SESSION
    if (action === 'create_session' && session) {
      const newSession = await db.createAnalyticsSession(session);
      return NextResponse.json({ success: true, session: newSession });
    }

    // 2. LOG EVENT
    if (action === 'log_event' && sessionId && eventType) {
      const newEvent = await db.logAnalyticsEvent(sessionId, eventType, eventData || {});
      return NextResponse.json({ success: true, event: newEvent });
    }

    return NextResponse.json({ success: false, error: 'Aksi analitik tidak valid.' }, { status: 400 });
  } catch (err: any) {
    console.error('[Analytics API Track Error]', err);
    return NextResponse.json({ success: false, error: err.message || 'Gagal merekam data analitik.' }, { status: 500 });
  }
}
