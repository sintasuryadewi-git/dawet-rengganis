/**
 * Helper to send WhatsApp messages.
 * Supports:
 * 1. Custom WA Gateway (Baileys + BullMQ boilerplate) via POST /send-raw (if WA_GATEWAY_URL and WA_GATEWAY_KEY are set).
 * 2. Fonnte API Gateway (if FONNTE_TOKEN is set).
 * 3. Safe Mock Logging fallback for local development.
 */
export async function sendWhatsAppMessage(target: string, message: string): Promise<{ success: boolean; message: string }> {
  // Normalize phone number (remove +, spaces, dashes, leading 0 to 62)
  let cleanPhone = target.replace(/[^0-9]/g, '');
  if (cleanPhone.startsWith('0')) {
    cleanPhone = '62' + cleanPhone.slice(1);
  }

  const waGatewayUrl = process.env.WA_GATEWAY_URL || process.env.NEXT_PUBLIC_WA_GATEWAY_URL;
  const waGatewayKey = process.env.WA_GATEWAY_KEY || process.env.NEXT_PUBLIC_WA_GATEWAY_KEY || process.env.API_SECRET;
  const fonnteToken = process.env.FONNTE_TOKEN || process.env.NEXT_PUBLIC_FONNTE_TOKEN;

  // 1. Check if Custom WA Gateway is configured
  if (waGatewayUrl && waGatewayKey) {
    try {
      // Normalize URL (ensure no trailing slash)
      const baseUrl = waGatewayUrl.endsWith('/') ? waGatewayUrl.slice(0, -1) : waGatewayUrl;
      console.log(`[WhatsApp SDK] Sending real WhatsApp to ${cleanPhone} via Custom WA Gateway...`);
      
      const response = await fetch(`${baseUrl}/send-raw`, {
        method: 'POST',
        headers: {
          'x-api-key': waGatewayKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          to: cleanPhone,
          message: message,
        }),
      });

      const data = await response.json();
      console.log('[WhatsApp SDK] Custom WA Gateway Response:', data);

      if (response.ok || data.queued === true) {
        return { success: true, message: 'WhatsApp message queued successfully via Custom WA Gateway.' };
      } else {
        return { success: false, message: data.error || 'Failed to send WhatsApp via Custom WA Gateway.' };
      }
    } catch (error: any) {
      console.error('[WhatsApp SDK] Error sending WhatsApp via Custom WA Gateway:', error);
      return { success: false, message: error.message || 'Error sending WhatsApp via Custom WA Gateway.' };
    }
  }

  // 2. Check if Fonnte API Gateway is configured
  if (fonnteToken) {
    try {
      console.log(`[WhatsApp SDK] Sending real WhatsApp to ${cleanPhone} via Fonnte...`);
      const response = await fetch('https://api.fonnte.com/send', {
        method: 'POST',
        headers: {
          'Authorization': fonnteToken,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          target: cleanPhone,
          message: message,
        }),
      });

      const data = await response.json();
      console.log('[WhatsApp SDK] Fonnte Response:', data);

      if (data.status === true || data.status === 'true' || response.ok) {
        return { success: true, message: 'WhatsApp message sent successfully via Fonnte.' };
      } else {
        return { success: false, message: data.reason || 'Failed to send WhatsApp via Fonnte.' };
      }
    } catch (error: any) {
      console.error('[WhatsApp SDK] Error sending WhatsApp via Fonnte:', error);
      return { success: false, message: error.message || 'Error sending WhatsApp via Fonnte.' };
    }
  }

  // 3. Fallback to mock logging (Development)
  const mockMsg = `[Mock WA Gateway API] To: ${cleanPhone} | Message: \n${message}\n----------------------------------------`;
  console.log(mockMsg);
  return {
    success: true,
    message: `Simulated WhatsApp message sent: ${mockMsg}`,
  };
}
