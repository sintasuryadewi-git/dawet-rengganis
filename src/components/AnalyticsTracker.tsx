'use client';
import { useEffect, Suspense } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

function TrackerCore() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    // 1. Core Browser Parsing Methods
    const getDeviceCategory = (): string => {
      const ua = navigator.userAgent;
      if (/tablet|ipad|playbook|silk/i.test(ua)) return 'tablet';
      if (/Mobile|Android|iP(hone|od)|IEMobile|BlackBerry|Kindle|Silk-Accelerated/i.test(ua)) return 'mobile';
      return 'desktop';
    };

    const getOS = (): string => {
      const ua = navigator.userAgent;
      if (/iphone|ipad|ipod/i.test(ua)) return 'iOS';
      if (/android/i.test(ua)) return 'Android';
      if (/macintosh|mac os x/i.test(ua)) return 'macOS';
      if (/windows/i.test(ua)) return 'Windows';
      if (/linux/i.test(ua)) return 'Linux';
      return 'Other';
    };

    const getBrowser = (): string => {
      const ua = navigator.userAgent;
      if (/chrome|crios/i.test(ua) && !/edge|opr/i.test(ua)) return 'Chrome';
      if (/safari/i.test(ua) && !/chrome|crios|opr|edge/i.test(ua)) return 'Safari';
      if (/firefox|fxios/i.test(ua)) return 'Firefox';
      if (/opr\//i.test(ua)) return 'Opera';
      if (/edg/i.test(ua)) return 'Edge';
      return 'Other';
    };

    const getTrafficSource = (ref: string, search: URLSearchParams): string => {
      // Check affiliate parameter first
      if (search.get('ref')) return 'Affiliate';
      
      // Check campaign UTM parameters
      if (search.get('utm_source')) {
        const utmSrc = search.get('utm_source')?.toLowerCase();
        if (utmSrc?.includes('instagram')) return 'Instagram';
        if (utmSrc?.includes('wa') || utmSrc?.includes('whatsapp')) return 'WhatsApp';
        if (utmSrc?.includes('tiktok')) return 'TikTok';
        return `Campaign: ${search.get('utm_source')}`;
      }

      if (!ref) return 'Direct';

      const lowerRef = ref.toLowerCase();
      if (lowerRef.includes('wa.me') || lowerRef.includes('whatsapp')) return 'WhatsApp';
      if (lowerRef.includes('instagram')) return 'Instagram';
      if (lowerRef.includes('tiktok')) return 'TikTok';
      if (lowerRef.includes('google')) return 'Google Search';
      return 'Referral';
    };

    // Google Analytics (gtag.js) Integration
    const gaMeasurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
    if (gaMeasurementId && typeof window !== 'undefined') {
      if (!(window as any).gtag) {
        const scriptId = 'google-analytics-gtag';
        if (!document.getElementById(scriptId)) {
          const script = document.createElement('script');
          script.id = scriptId;
          script.async = true;
          script.src = `https://www.googletagmanager.com/gtag/js?id=${gaMeasurementId}`;
          document.head.appendChild(script);

          const inlineScript = document.createElement('script');
          inlineScript.innerHTML = `
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            window.gtag = gtag;
            gtag('js', new Date());
            gtag('config', '${gaMeasurementId}', {
              page_path: window.location.pathname,
            });
          `;
          document.head.appendChild(inlineScript);
        }
      } else {
        (window as any).gtag('config', gaMeasurementId, {
          page_path: pathname + (searchParams.toString() ? '?' + searchParams.toString() : ''),
        });
      }
    }

    // Helper: Initialize tracking session
    const initializeTracking = async () => {
      try {
        // Read or write anonymous Visitor ID
        let visitorId = localStorage.getItem('rengganis_visitor_id');
        if (!visitorId) {
          visitorId = 'vis-' + Math.random().toString(36).substr(2, 9) + Date.now().toString(36);
          localStorage.setItem('rengganis_visitor_id', visitorId);
        }

        // Read active Session ID
        let sessionId = sessionStorage.getItem('rengganis_session_id');
        
        // If no active session, create a new session
        if (!sessionId) {
          const deviceCategory = getDeviceCategory();
          const os = getOS();
          const browser = getBrowser();
          const ref = document.referrer;
          const trafficSource = getTrafficSource(ref, searchParams);
          const timezoneRegion = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Jakarta';

          const sessionPayload = {
            visitorId,
            deviceCategory,
            os,
            browser,
            referrer: ref,
            trafficSource,
            affiliateCode: searchParams.get('ref') || null,
            utmSource: searchParams.get('utm_source') || null,
            utmMedium: searchParams.get('utm_medium') || null,
            utmCampaign: searchParams.get('utm_campaign') || null,
            timezoneRegion
          };

          const res = await fetch('/api/analytics/track', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'create_session',
              session: sessionPayload
            })
          });

          const data = await res.json();
          if (data.success && data.session) {
            sessionId = data.session.id;
            sessionStorage.setItem('rengganis_session_id', sessionId!);
          }
        }

        // Once session is registered, log the page view event
        if (sessionId) {
          await fetch('/api/analytics/track', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'log_event',
              sessionId,
              eventType: 'page_view',
              eventData: { path: pathname + (searchParams.toString() ? '?' + searchParams.toString() : '') }
            })
          });
        }
      } catch (err) {
        console.error('[Analytics tracker error]', err);
      }
    };

    initializeTracking();
  }, [pathname, searchParams]);

  // Global window listener to allow manual tracking of cart/checkout events
  useEffect(() => {
    const handleLogConversionEvent = async (e: Event) => {
      const customEvent = e as CustomEvent;
      const { eventType, eventData } = customEvent.detail || {};
      const sessionId = sessionStorage.getItem('rengganis_session_id');
      
      if (sessionId && eventType) {
        try {
          // Log to official Google Analytics gtag.js if enabled
          const gaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
          if (gaId && typeof window !== 'undefined' && (window as any).gtag) {
            (window as any).gtag('event', eventType, {
              value: eventData?.amount || 0,
              currency: 'IDR',
              ...eventData
            });
          }

          await fetch('/api/analytics/track', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'log_event',
              sessionId,
              eventType,
              eventData: eventData || {}
            })
          });
        } catch (err) {
          console.error('[Analytics log conversion event error]', err);
        }
      }
    };

    window.addEventListener('rengganis_track_conversion', handleLogConversionEvent);
    return () => {
      window.removeEventListener('rengganis_track_conversion', handleLogConversionEvent);
    };
  }, []);

  return null;
}

export function AnalyticsTracker() {
  return (
    <Suspense fallback={null}>
      <TrackerCore />
    </Suspense>
  );
}

// Global Custom Event Dispatcher Utility
export function trackAnalyticsConversion(eventType: 'add_to_cart' | 'checkout_init' | 'order_success', eventData: any = {}) {
  if (typeof window !== 'undefined') {
    const event = new CustomEvent('rengganis_track_conversion', {
      detail: { eventType, eventData }
    });
    window.dispatchEvent(event);
  }
}
