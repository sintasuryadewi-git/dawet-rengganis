/**
 * Event tracking ringan untuk funnel kemitraan.
 * Memakai gtag yang sudah ada bila tersedia; tidak pernah mengirim data pribadi.
 */
type GtagWindow = Window & {
  gtag?: (command: string, eventName: string, params?: Record<string, unknown>) => void;
};

export function track(event: string, params: Record<string, unknown> = {}): void {
  if (typeof window === 'undefined') return;
  const g = (window as GtagWindow).gtag;
  if (typeof g !== 'function') return;
  try {
    g('event', event, params);
  } catch {
    /* analytics tidak boleh mengganggu UX */
  }
}
