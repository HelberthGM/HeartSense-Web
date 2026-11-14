import { formatShortDate, formatTime } from '@/shared/domain/dates';
import type { HistoryEntry } from '@/shared/domain/types';
import { RhythmBadge } from '@/shared/ui/data/RhythmBadge';
import { formatHrv, formatNumber } from '@/shared/ui/data/format';

interface HistoryEntryRowProps {
  entry: HistoryEntry;
  selected: boolean;
  onSelect: (id: number) => void;
}

export function HistoryEntryRow({ entry, selected, onSelect }: HistoryEntryRowProps) {
  const duration = entry.durationSeconds === null ? '' : ` · ${Math.round(entry.durationSeconds)} s`;
  return (
    <li className={selected ? 'history-row-item history-row-item--selected' : 'history-row-item'}>
      <button
        type="button"
        className="history-row"
        aria-current={selected ? 'true' : undefined}
        onClick={() => onSelect(entry.id)}
      >
        <span className="history-row__date">
          <span>{formatShortDate(entry.capturedAt)}</span>
          <span className="history-row__time">{formatTime(entry.capturedAt)}</span>
        </span>
        <span className="history-row__body">
          <span className="history-row__metrics">
            {formatNumber(entry.bpm)} BPM · HRV {formatHrv(entry.hrvMs)}
          </span>
          <span className="history-meta">
            {entry.deviceName}
            {duration}
          </span>
          <RhythmBadge entry={entry} />
        </span>
      </button>
    </li>
  );
}
