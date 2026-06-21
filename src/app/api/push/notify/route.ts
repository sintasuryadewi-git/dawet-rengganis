import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import webpush from 'web-push';
import { sendWhatsAppMessage } from '@/lib/whatsapp';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-key';
const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Initialize VAPID
const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
const privateKey = process.env.VAPID_PRIVATE_KEY;
const subject = process.env.VAPID_SUBJECT || 'mailto:admin@dawetrengganis.com';

if (publicKey && privateKey) {
  webpush.setVapidDetails(subject, publicKey, privateKey);
} else {
  console.warn('[API Notify] VAPID keys are missing. Push notifications cannot be sent.');
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { action, orderDetails } = body;

    if (!action || !orderDetails || !orderDetails.id || !orderDetails.orderNumber) {
      return NextResponse.json(
        { status: false, message: 'Invalid payload. Action and orderDetails are required.' },
        { status: 400 }
      );
    }

    console.log(`[API Notify] Triggering notifications for action: ${action}, Order: ${orderDetails.orderNumber}`);

    if (action === 'new_order') {
      // 1. Send push to Admins if keys are configured
      if (publicKey && privateKey) {
        let targetSubscriptions: any[] = [];
        const { data, error } = await supabase
          .from('push_subscriptions')
          .select('*')
          .eq('is_admin', true);

        if (error) {
          console.error('[API Notify] Error fetching admin subscriptions:', error);
        } else {
          targetSubscriptions = data || [];
        }

        const payload = JSON.stringify({
          title: '🥤 Ada Order Masuk Baru!',
          body: `Pesanan #${orderDetails.orderNumber} oleh ${orderDetails.customerName || 'Pelanggan'} senilai Rp ${(orderDetails.totalAmount || 0).toLocaleString('id-ID')}.`,
          url: '/dashboard/orders',
        });

        console.log(`[API Notify] Sending new order alert to ${targetSubscriptions.length} admin subscriptions.`);
        await sendPushToSubscriptions(targetSubscriptions, payload);
      } else {
        console.log('[API Notify] VAPID keys missing. Skipping admin web push.');
      }

      // 2. Send WhatsApp notification to Admin via Fonnte
      try {
        const { data: ord } = await supabase.from('orders').select('*').eq('id', orderDetails.id).single();
        const { data: itemsData } = await supabase.from('order_items').select('*').eq('order_id', orderDetails.id);
        const { data: storeSettings } = await supabase.from('store_settings').select('*').eq('id', 1).single();

        const adminWa = storeSettings?.delivery_whatsapp_number || '6285231954540';
        const host = request.headers.get('host') || 'dawetrengganis.com';
        const protocol = host.includes('localhost') ? 'http' : 'https';
        const origin = `${protocol}://${host}`;

        if (ord) {
          const itemsList = itemsData ? itemsData.map(i => `- ${i.product_name} x ${i.quantity}`).join('\n') : '';
          const fulfillmentText = ord.fulfillment_type === 'delivery' 
            ? `🛵 Delivery\nAlamat: ${ord.delivery_address || ''} (${ord.delivery_city || ''}, ${ord.delivery_district || ''}, ${ord.delivery_village || ''})\nJarak: ${ord.delivery_distance_km ? ord.delivery_distance_km + ' km' : '-'}\nOngkir: Rp ${(ord.shipping_cost || 0).toLocaleString('id-ID')}`
            : `🏪 Ambil Sendiri (Pickup)\nWaktu: ${ord.pickup_datetime || '-'}`;

          const message = `🥤 *ADA PESANAN BARU!* 🥤\n\n` +
            `*Nomor Order:* #${ord.order_number}\n` +
            `*Nama:* ${ord.customer_name}\n` +
            `*HP:* ${ord.customer_phone}\n` +
            `*Metode Pembayaran:* ${ord.payment_method || ord.payment_status || '-'}\n` +
            `*Total Tagihan:* Rp ${(ord.total_amount || 0).toLocaleString('id-ID')}\n\n` +
            `*Fulfillment:* \n${fulfillmentText}\n\n` +
            `*Item Pesanan:*\n${itemsList}\n\n` +
            `*Catatan:* ${ord.notes || '-'}\n\n` +
            `Silakan cek dashboard admin untuk proses lebih lanjut:\n` +
            `${origin}/dashboard/orders`;

          await sendWhatsAppMessage(adminWa, message);
        }
      } catch (waErr) {
        console.error('[API Notify] Error sending Admin WhatsApp notification:', waErr);
      }

    } else if (action === 'update_status') {
      // 1. Send WhatsApp notification to Customer via Fonnte
      try {
        const { data: ord } = await supabase.from('orders').select('*').eq('id', orderDetails.id).single();
        const host = request.headers.get('host') || 'dawetrengganis.com';
        const protocol = host.includes('localhost') ? 'http' : 'https';
        const origin = `${protocol}://${host}`;

        if (ord) {
          const status = orderDetails.orderStatus || ord.order_status;
          let statusTitle = '';
          let statusMsg = '';

          if (status === 'diproses') {
            statusTitle = '🥤 *PESANAN ANDA SEDANG DIPROSES* 🥤';
            statusMsg = 'Pesanan Anda saat ini sedang disiapkan oleh outlet Dawet Rengganis. Mohon ditunggu ya.';
          } else if (status === 'siap') {
            statusTitle = '🏪 *PESANAN ANDA SUDAH SIAP!* 🏪';
            statusMsg = 'Pesanan Anda sudah selesai disiapkan dan siap untuk diambil di outlet. Silakan tunjukkan nomor order Anda saat pengambilan.';
          } else if (status === 'dikirim') {
            statusTitle = '🛵 *PESANAN SEDANG DIKIRIM!* 🛵';
            statusMsg = 'Pesanan Anda sedang dalam perjalanan diantarkan oleh kurir kami ke alamat Anda. Mohon bersiap menerima ya.';
          } else if (status === 'selesai') {
            statusTitle = '💚 *PESANAN SELESAI* 💚';
            statusMsg = 'Terima kasih banyak telah berbelanja! Pesanan Anda telah diterima. Jika Anda berkenan, silakan berikan ulasan atau hubungi kami kembali.';
          } else if (status === 'dibatalkan') {
            statusTitle = '❌ *PESANAN DIBATALKAN* ❌';
            statusMsg = 'Maaf, pesanan Anda telah dibatalkan. Hubungi admin via WhatsApp jika ada pertanyaan.';
          } else {
            statusTitle = '🔔 *UPDATE STATUS PESANAN* 🔔';
            statusMsg = `Pesanan Anda kini berstatus: *${status}*.`;
          }

          const message = `${statusTitle}\n\n` +
            `Halo *${ord.customer_name}*,\n` +
            `${statusMsg}\n\n` +
            `*Detail Pesanan:*\n` +
            `- Nomor Order: #${ord.order_number}\n` +
            `- Total Tagihan: Rp ${(ord.total_amount || 0).toLocaleString('id-ID')}\n\n` +
            `Anda dapat memantau status pesanan & mengunggah bukti bayar secara langsung di tautan berikut:\n` +
            `${origin}/order/sukses/${ord.id}`;

          await sendWhatsAppMessage(ord.customer_phone, message);
        }
      } catch (waErr) {
        console.error('[API Notify] Error sending Customer WhatsApp notification:', waErr);
      }

      // 2. Send Web Push to Customer (Member) if supported and keys are configured
      if (publicKey && privateKey) {
        let memberId = orderDetails.memberId;

        // Fallback: Resolve memberId using customerPhone if missing
        if (!memberId && orderDetails.customerPhone) {
          try {
            const { data: mData } = await supabase
              .from('members')
              .select('id')
              .eq('phone', orderDetails.customerPhone)
              .single();
            if (mData) {
              memberId = mData.id;
            }
          } catch (err) {
            console.error('[API Notify] Fallback member lookup failed:', err);
          }
        }

        if (memberId) {
          let targetSubscriptions: any[] = [];
          const { data, error } = await supabase
            .from('push_subscriptions')
            .select('*')
            .eq('member_id', memberId);

          if (error) {
            console.error('[API Notify] Error fetching customer subscriptions:', error);
          } else {
            targetSubscriptions = data || [];
          }

          const status = orderDetails.orderStatus;
          let title = '🔔 Update Pesanan Rengganis';
          let bodyText = `Pesanan #${orderDetails.orderNumber} Anda sekarang berstatus: ${status}.`;

          if (status === 'diproses') {
            title = '🥤 Pesanan Diproses';
            bodyText = `Pesanan #${orderDetails.orderNumber} Anda sedang disiapkan oleh outlet Rengganis.`;
          } else if (status === 'siap') {
            title = '🏪 Pesanan Siap Diambil!';
            bodyText = `Pesanan #${orderDetails.orderNumber} Anda sudah selesai disiapkan. Klik di sini untuk mengonfirmasi pengambilan.`;
          } else if (status === 'dikirim') {
            title = '🛵 Pesanan Sedang Dikirim!';
            bodyText = `Pesanan #${orderDetails.orderNumber} Anda sedang diantarkan oleh kurir kami. Mohon ditunggu ya!`;
          } else if (status === 'selesai') {
            title = '💚 Pesanan Selesai';
            bodyText = `Terima kasih! Pesanan #${orderDetails.orderNumber} telah selesai. Selamat menikmati Dawet Rengganis.`;
          } else if (status === 'dibatalkan') {
            title = '❌ Pesanan Dibatalkan';
            bodyText = `Maaf, pesanan #${orderDetails.orderNumber} Anda telah dibatalkan. Hubungi admin untuk detailnya.`;
          }

          const payload = JSON.stringify({
            title,
            body: bodyText,
            url: `/order/sukses/${orderDetails.id}`,
          });

          console.log(`[API Notify] Sending order status update push to ${targetSubscriptions.length} customer subscriptions.`);
          await sendPushToSubscriptions(targetSubscriptions, payload);
        }
      }
    }

    return NextResponse.json(
      { status: true, message: 'Notification requests processed successfully.' },
      { status: 200 }
    );
  } catch (err: any) {
    console.error('[API Notify] Server error:', err);
    return NextResponse.json(
      { status: false, message: 'Server error triggering notifications.', error: err.message },
      { status: 500 }
    );
  }
}

/**
 * Send push notification to a list of subscriptions
 */
async function sendPushToSubscriptions(subscriptions: any[], payload: string) {
  const promises = subscriptions.map(async (sub) => {
    // Reconstruct PushSubscription object required by web-push library
    const pushSub = {
      endpoint: sub.endpoint,
      keys: {
        p256dh: sub.p256dh,
        auth: sub.auth,
      },
    };

    try {
      await webpush.sendNotification(pushSub, payload);
      console.log('[API Notify] Push sent successfully to:', sub.endpoint.substring(0, 45) + '...');
    } catch (err: any) {
      console.warn('[API Notify] Fail to send push notification. Error code:', err.statusCode);
      // Clean up dead/expired subscriptions (410 Gone / 404 Not Found)
      if (err.statusCode === 410 || err.statusCode === 404) {
        console.log('[API Notify] Deleting expired push subscription from DB:', sub.endpoint.substring(0, 45) + '...');
        await supabase
          .from('push_subscriptions')
          .delete()
          .eq('endpoint', sub.endpoint);
      }
    }
  });

  await Promise.all(promises);
}
