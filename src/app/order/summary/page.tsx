'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function OrderSummaryRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/order');
  }, [router]);

  return (
    <main className="min-h-screen bg-ivory flex items-center justify-center">
      <p className="text-gray-400 text-sm">Mengalihkan ke halaman checkout...</p>
    </main>
  );
}
