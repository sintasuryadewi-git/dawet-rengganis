/**
 * Convert VAPID Public Key base64 to Uint8Array for browser push manager subscription
 */
function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');

  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

/**
 * Check if Web Push and service worker are supported by the browser
 */
export function isPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window
  );
}

/**
 * Get current notification permission state
 */
export function getNotificationPermissionState(): NotificationPermission {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'default';
  }
  return Notification.permission;
}

interface SubscribeOptions {
  memberId?: string;
  isAdmin?: boolean;
}

/**
 * Subscribe user to push notifications
 */
export async function subscribeUserToPush(options: SubscribeOptions = {}): Promise<boolean> {
  if (!isPushSupported()) {
    console.warn('Push notifications are not supported in this browser.');
    return false;
  }

  try {
    // 1. Request permission
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      console.warn('Notification permission denied.');
      return false;
    }

    // 2. Get service worker registration
    const registration = await navigator.serviceWorker.ready;
    if (!registration) {
      console.error('Service worker is not ready.');
      return false;
    }

    // 3. Get VAPID public key
    const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    if (!vapidPublicKey) {
      console.error('VAPID public key is missing in environment variables.');
      return false;
    }

    const applicationServerKey = urlBase64ToUint8Array(vapidPublicKey);

    // 4. Subscribe the user
    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey,
    });

    console.log('[Push SDK] Successfully obtained push subscription:', subscription);

    // 5. Send subscription to server
    const response = await fetch('/api/push/subscribe', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        subscription,
        memberId: options.memberId || null,
        isAdmin: options.isAdmin || false,
      }),
    });

    if (!response.ok) {
      const errData = await response.json();
      throw new Error(errData.message || 'Failed to save push subscription on backend.');
    }

    if (typeof window !== 'undefined') {
      localStorage.setItem('rengganis_push_subscribed', 'true');
    }

    return true;
  } catch (error) {
    console.error('[Push SDK] Error subscribing to push notifications:', error);
    return false;
  }
}

/**
 * Unsubscribe user from push notifications
 */
export async function unsubscribeUserFromPush(): Promise<boolean> {
  if (!isPushSupported()) return false;

  try {
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.getSubscription();
    
    if (subscription) {
      // 1. Delete subscription on server
      await fetch('/api/push/subscribe', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          endpoint: subscription.endpoint,
        }),
      });

      // 2. Unsubscribe locally
      const unsubscribed = await subscription.unsubscribe();
      console.log('[Push SDK] Local push unsubscribe result:', unsubscribed);
    }

    if (typeof window !== 'undefined') {
      localStorage.removeItem('rengganis_push_subscribed');
    }

    return true;
  } catch (error) {
    console.error('[Push SDK] Error unsubscribing from push notifications:', error);
    return false;
  }
}
