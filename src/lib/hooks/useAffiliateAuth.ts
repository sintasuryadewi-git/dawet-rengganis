'use client';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { resolveAffiliateAuth, AffiliateAuthStatus } from '@/lib/affiliate-auth';

export function useAffiliateAuth(): AffiliateAuthStatus {
  const [state, setState] = useState<AffiliateAuthStatus>({ status: 'loading' });
  const searchParams = useSearchParams();
  const codeParam = searchParams ? searchParams.get('code') : null;

  useEffect(() => {
    let cancelled = false;
    resolveAffiliateAuth(codeParam).then((result) => {
      if (!cancelled) setState(result);
    });
    return () => {
      cancelled = true;
    };
  }, [codeParam]);

  return state;
}
