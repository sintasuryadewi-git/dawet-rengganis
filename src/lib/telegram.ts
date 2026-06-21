// src/lib/telegram.ts
// Utilitas untuk mengirimkan notifikasi ke Telegram Admin Bot
// Berjalan secara hibrida (Server-side & Client-side)

export async function sendTelegramNotification(message: string): Promise<boolean> {
  // Jika berjalan di sisi server (Server-side)
  if (typeof window === 'undefined') {
    const token = process.env.TELEGRAM_BOT_TOKEN?.replace(/['"]/g, '');
    const chatId = process.env.TELEGRAM_CHAT_ID?.replace(/['"]/g, '');

    if (!token || !chatId) {
      console.warn('[Telegram Notification Server] Skip sending: Bot credentials not configured in environment.');
      return false;
    }

    try {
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
        console.error('[Telegram Notification Server] Failed to send message:', errText);
        return false;
      }

      console.log('[Telegram Notification Server] Message sent directly to Telegram API');
      return true;
    } catch (error) {
      console.error('[Telegram Notification Server] Error sending message:', error);
      return false;
    }
  } 
  // Jika berjalan di sisi browser (Client-side)
  else {
    try {
      const response = await fetch('/api/notify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ message }),
      });

      if (!response.ok) {
        const errText = await response.text();
        console.error('[Telegram Notification Client] Failed to trigger API:', errText);
        return false;
      }

      console.log('[Telegram Notification Client] Message request sent to secure local API');
      return true;
    } catch (error) {
      console.error('[Telegram Notification Client] Error sending message via API:', error);
      return false;
    }
  }
}

export async function sendTelegramPhoto(photo: File, caption: string): Promise<boolean> {
  // Jika berjalan di sisi server (Server-side)
  if (typeof window === 'undefined') {
    const token = process.env.TELEGRAM_BOT_TOKEN?.replace(/['"]/g, '');
    const chatId = process.env.TELEGRAM_CHAT_ID?.replace(/['"]/g, '');

    if (!token || !chatId) {
      console.warn('[Telegram Photo Server] Skip sending: Bot credentials not configured.');
      return false;
    }

    try {
      const telegramForm = new FormData();
      telegramForm.append('chat_id', chatId);
      telegramForm.append('photo', photo);
      telegramForm.append('caption', caption);
      telegramForm.append('parse_mode', 'HTML');

      const url = `https://api.telegram.org/bot${token}/sendPhoto`;
      const response = await fetch(url, {
        method: 'POST',
        body: telegramForm,
      });

      if (!response.ok) {
        const errText = await response.text();
        console.error('[Telegram Photo Server] Failed to send photo:', errText);
        return false;
      }

      console.log('[Telegram Photo Server] Photo sent directly to Telegram API');
      return true;
    } catch (error) {
      console.error('[Telegram Photo Server] Error sending photo:', error);
      return false;
    }
  }
  // Jika berjalan di sisi browser (Client-side)
  else {
    try {
      const formData = new FormData();
      formData.append('photo', photo);
      formData.append('caption', caption);

      const response = await fetch('/api/notify', {
        method: 'POST',
        body: formData, // browser sets content-type & boundary automatically
      });

      if (!response.ok) {
        const errText = await response.text();
        console.error('[Telegram Photo Client] Failed to trigger API:', errText);
        return false;
      }

      console.log('[Telegram Photo Client] Photo request sent to secure local API');
      return true;
    } catch (error) {
      console.error('[Telegram Photo Client] Error sending photo via API:', error);
      return false;
    }
  }
}
