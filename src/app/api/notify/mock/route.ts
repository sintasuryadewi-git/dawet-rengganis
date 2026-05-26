import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { phone, message } = body;
    
    console.log(`[Mock Fonnte Send WhatsApp API Called] Target: ${phone}`);
    console.log(`[Message Content]: ${message}`);

    return NextResponse.json({
      status: true,
      message: 'WhatsApp simulated notification sent via Fonnte successfully',
      target: phone,
      timestamp: new Date().toISOString()
    }, { status: 200 });
  } catch (error) {
    return NextResponse.json({
      status: false,
      message: 'Failed to trigger simulated notification'
    }, { status: 400 });
  }
}
