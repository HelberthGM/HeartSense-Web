import { getRhythmStatus } from '@/shared/domain/history-entry';
import type { HistoryEntry } from '@/shared/domain/types';

interface RhythmBadgeProps {
  entry: HistoryEntry;
}

export function RhythmBadge({ entry }: RhythmBadgeProps) {
  const { label, tone } = getRhythmStatus(entry);
  return <span className={`history-badge history-badge--${tone}`}>{label}</span>;
}
