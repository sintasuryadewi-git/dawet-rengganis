import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const leadId = searchParams.get('leadId');

    const logs = await db.getCanvassingLogs();
    
    if (leadId) {
      const filtered = logs.filter(l => l.leadId === leadId);
      return NextResponse.json({ success: true, data: filtered });
    }
    
    return NextResponse.json({ success: true, data: logs });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch canvassing logs' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { leadId, messageSent, channel, sentBy } = body;

    if (!leadId || !messageSent || !channel) {
      return NextResponse.json(
        { success: false, error: 'Lead ID, message, and channel are required fields' },
        { status: 400 }
      );
    }

    const newLog = await db.addCanvassingLog({
      leadId,
      messageSent,
      channel,
      sentBy: sentBy || 'admin'
    });

    return NextResponse.json({ success: true, data: newLog });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to create canvassing log' },
      { status: 500 }
    );
  }
}
