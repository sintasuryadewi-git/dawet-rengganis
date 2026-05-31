// src/lib/affiliate-auth.ts

const STORAGE_KEY = 'rengganis_my_affiliate';

export interface AffiliateProfile {
  id: string;
  code: string;
  name: string;
  phone: string;
  email: string;
  coupon_code: string;
  status: 'active' | 'inactive' | 'pending';
  wallet_balance: number;
  platform?: string;
  username?: string;
  created_at?: string;
}

export type AffiliateAuthStatus =
  | { status: 'authenticated'; profile: AffiliateProfile }
  | { status: 'unauthenticated' }
  | { status: 'loading' };

/**
 * Cek session affiliate. Urutan prioritas:
 * 1. URL param `?code=XXX` — kalau ada, verify ke API, simpan ke localStorage
 * 2. localStorage — kalau ada, verify masih valid ke API
 * 3. None → unauthenticated
 */
export async function resolveAffiliateAuth(
  urlCodeParam?: string | null
): Promise<AffiliateAuthStatus> {
  // SSR safety
  if (typeof window === 'undefined') return { status: 'loading' };

  // 1. URL param takes precedence (cross-device sync)
  if (urlCodeParam) {
    const profile = await fetchAffiliateByCode(urlCodeParam);
    if (profile && profile.status === 'active') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
      return { status: 'authenticated', profile };
    }
    // URL param invalid → fall through to localStorage check
  }

  // 2. localStorage
  const cached = localStorage.getItem(STORAGE_KEY);
  if (cached) {
    try {
      const profile: AffiliateProfile = JSON.parse(cached);
      // Re-verify untuk handle case: profile di-deactivate di server
      const fresh = await fetchAffiliateByCode(profile.code);
      if (fresh && fresh.status === 'active') {
        // Update cache kalau ada perubahan data
        localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
        return { status: 'authenticated', profile: fresh };
      }
      // Cache stale / affiliate deactivated → clear
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Corrupted JSON → clear
      localStorage.removeItem(STORAGE_KEY);
    }
  }

  return { status: 'unauthenticated' };
}

async function fetchAffiliateByCode(code: string): Promise<AffiliateProfile | null> {
  try {
    const res = await fetch(
      `/api/affiliate/manage?action=get_by_code&code=${encodeURIComponent(code)}`,
      { cache: 'no-store' }
    );
    if (!res.ok) return null;
    const data = await res.json();
    return data?.affiliate ?? null;
  } catch {
    return null;
  }
}

export function clearAffiliateSession() {
  localStorage.removeItem(STORAGE_KEY);
}
