import type { StatusTone } from '@/shared/domain/types';

import './data-display.css';

interface StatusPillProps {
  /** `brand` es el rosa de marca («Captura guardada», «Medición en proceso»). */
  tone: StatusTone | 'brand';
  children: string;
}

export function StatusPill({ tone, children }: StatusPillProps) {
  return <span className={`hs-status hs-status--${tone}`}>{children}</span>;
}
