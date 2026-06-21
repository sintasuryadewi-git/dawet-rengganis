import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  const token = process.env.TELEGRAM_BOT_TOKEN?.replace(/['"]/g, '');
  const chatId = process.env.TELEGRAM_CHAT_ID?.replace(/['"]/g, '');

  if (!token || !chatId) {
    console.warn('[Telegram Notification API] Skip sending: Bot credentials not configured in environment.');
    return NextResponse.json({ success: false, error: 'Credentials not configured' }, { status: 500 });
  }

  try {
    const contentType = request.headers.get('content-type') || '';
    
    // Jika request membawa file gambar (multipart/form-data)
    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const photo = formData.get('photo') as File | null;
      const caption = formData.get('caption') as string | null;

      if (!photo) {
        return NextResponse.json({ success: false, error: 'Photo is required' }, { status: 400 });
      }

      const telegramForm = new FormData();
      telegramForm.append('chat_id', chatId);
      telegramForm.append('photo', photo);
      if (caption) {
        telegramForm.append('caption', caption);
        telegramForm.append('parse_mode', 'HTML');
      }

      const url = `https://api.telegram.org/bot${token}/sendPhoto`;
      const response = await fetch(url, {
        method: 'POST',
        body: telegramForm,
      });

      if (!response.ok) {
        const errText = await response.text();
        console.error('[Telegram Notification API] Failed to send photo:', errText);
        return NextResponse.json({ success: false, error: errText }, { status: 400 });
      }

      return NextResponse.json({ success: true }, { status: 200 });
    } 
    // Jika request berupa pesan teks biasa (application/json)
    else {
      const { message } = await request.json();

      if (!message) {
        return NextResponse.json({ success: false, error: 'Message is required' }, { status: 400 });
      }

      const url = `https://api.telegram.org/bot${token}/sendMessage`;
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          chat_id: chatId,
          text: message,
          parse_mode: 'HTML',
          disable_web_page_preview: true,
        }),
      });

      if (!response.ok) {
        const errText = await response.text();
        console.error('[Telegram Notification API] Failed to send message:', errText);
        return NextResponse.json({ success: false, error: errText }, { status: 400 });
      }

      return NextResponse.json({ success: true }, { status: 200 });
    }
  } catch (error: any) {
    console.error('[Telegram Notification API] Error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
