'use client';

import { track } from './track';

/**
 * Anchor/CTA dengan event tracking. Dipakai agar section server tetap bisa
 * mengirim event analytics tanpa menjadikan seluruh section client component.
 */
export default function CtaLink({
  href, event, children, className, style, params, external,
}: {
  href: string;
  event: string;
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  params?: Record<string, unknown>;
  external?: boolean;
}) {
  return (
    <a
      href={href}
      onClick={() => track(event, params)}
      className={className}
      style={style}
      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
    >
      {children}
    </a>
  );
}
