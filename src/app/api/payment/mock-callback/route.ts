import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    console.log('[Mock Xendit Callback Received]:', body);
    
    return NextResponse.json({
      status: 'success',
      message: 'Mock callback processed successfully',
      receivedData: body
    }, { status: 200 });
  } catch (error) {
    return NextResponse.json({
      status: 'error',
      message: 'Failed to process callback'
    }, { status: 400 });
  }
}
