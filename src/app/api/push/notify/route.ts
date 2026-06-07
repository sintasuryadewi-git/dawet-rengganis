import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import webpush from 'web-push';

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

    if (!publicKey || !privateKey) {
      return NextResponse.json(
        { status: false, message: 'Push notifications are not configured on server (missing VAPID keys).' },
        { status: 500 }
      );
    }

    if (!action || !orderDetails || !orderDetails.id || !orderDetails.orderNumber) {
      return NextResponse.json(
        { status: false, message: 'Invalid payload. Action and orderDetails are required.' },
        { status: 400 }
      );
    }

    console.log(`[API Notify] Triggering push notifications for action: ${action}, Order: ${orderDetails.orderNumber}`);

    let targetSubscriptions: any[] = [];

    if (action === 'new_order') {
      // 1. Send push to Admins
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

    } else if (action === 'update_status') {
      // 2. Send push to Customer (Member)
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

      if (!memberId) {
        console.log('[API Notify] Skipping push notify: Customer is not a registered member.');
        return NextResponse.json(
          { status: true, message: 'Notification skipped: Customer is not a registered member.' },
          { status: 200 }
        );
      }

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

    return NextResponse.json(
      { status: true, message: 'Push notification requests processed successfully.' },
      { status: 200 }
    );
  } catch (err: any) {
    console.error('[API Notify] Server error:', err);
    return NextResponse.json(
      { status: false, message: 'Server error triggering push notifications.', error: err.message },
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
