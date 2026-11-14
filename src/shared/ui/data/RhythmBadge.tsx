import { getRhythmStatus } from '@/shared/domain/history-entry';
import type { HistoryEntry } from '@/shared/domain/types';

import './data-display.css';

interface RhythmBadgeProps {
  entry: Pick<HistoryEntry, 'afDetected' | 'tachycardiaDetected' | 'hasAfInference'>;
}

export function RhythmBadge({ entry }: RhythmBadgeProps) {
  const { label, tone } = getRhythmStatus(entry);
  return <span className={`hs-status hs-status--${tone}`}>{label}</span>;
}
