import { formatLongDateTime } from '@/shared/domain/dates';
import { supportsSpo2 } from '@/shared/domain/history-entry';
import type { HistoryEntry } from '@/shared/domain/types';

import { RhythmBadge } from './RhythmBadge';
import { SignalChart } from './SignalChart';

interface HistoryEntryDetailProps {
  entry: HistoryEntry;
  onDelete: (id: number) => void;
}

function formatMetric(value: number | null, unit = ''): string {
  return value === null ? '--' : `${Math.round(value)}${unit}`;
}

function formatAf(value: boolean | null): string {
  if (value === null) return '--';
  return value ? 'Sí' : 'No';
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <li className="history-metric">
      <strong>{label}:</strong> {value}
    </li>
  );
}

export function HistoryEntryDetail({ entry, onDelete }: HistoryEntryDetailProps) {
  return (
    <section className="history-card history-detail" aria-label="Detalle de la captura">
      <header className="history-detail__header">
        <span className="history-badge history-badge--saved">Captura guardada</span>
        <div className="history-detail__title">
          <h2>{formatLongDateTime(entry.capturedAt)}</h2>
          <p className="history-meta">
            {entry.deviceName} · {entry.durationSeconds} s
          </p>
        </div>
        <div className="history-detail__icons">
          {/* Pendiente: el PDF llega con la feature de reportes (F2). */}
          <button type="button" className="history-icon-button" aria-label="Descargar captura">
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 3v12m-5-5 5 5 5-5M4 21h16" />
            </svg>
          </button>
          <button
            type="button"
            className="history-icon-button"
            aria-label="Eliminar captura"
            onClick={() => onDelete(entry.id)}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 7h16M9 7V4h6v3m3 0-1 14H7L6 7m4 4v6m4-6v6" />
            </svg>
          </button>
        </div>
      </header>

      <SignalChart signal={entry.signal} />

      <ul className="history-metrics">
        <Metric label="BPM" value={formatMetric(entry.bpm)} />
        <Metric label="HRV" value={formatMetric(entry.hrvMs, ' ms')} />
        {supportsSpo2(entry.deviceName) && (
          <Metric label="SpO2" value={formatMetric(entry.spo2, ' %')} />
        )}
        <Metric label="AF" value={formatAf(entry.afDetected)} />
      </ul>

      <div>
        <RhythmBadge entry={entry} />
      </div>

      {/* Pendiente: "Abrir" navegará a /reports/:id y "Descargar" generará el PDF (F2). */}
      <div className="history-detail__actions">
        <button type="button" className="history-button history-button--outline">
          Abrir reporte
        </button>
        <button type="button" className="history-button history-button--primary">
          Descargar reporte
        </button>
      </div>
    </section>
  );
}
