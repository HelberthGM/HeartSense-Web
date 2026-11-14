import { Link } from 'react-router-dom';

import { formatLongDateTime } from '@/shared/domain/dates';
import { supportsSpo2 } from '@/shared/domain/history-entry';
import type { HistoryEntry } from '@/shared/domain/types';
import { MetricChips } from '@/shared/ui/data/MetricChips';
import { RhythmBadge } from '@/shared/ui/data/RhythmBadge';
import { SignalChart } from '@/shared/ui/data/SignalChart';
import { StatusPill } from '@/shared/ui/data/StatusPill';
import { formatAf, formatHrv, formatNumber } from '@/shared/ui/data/format';

// Sin capturas no hay inferencia de FA: la etiqueta sale de getRhythmStatus como en la app.
const NO_ANALYSIS = { afDetected: null, tachycardiaDetected: false, hasAfInference: false };

interface HistoryEntryDetailProps {
  /** `null` cuando la cuenta aún no tiene capturas: se muestra la tarjeta en cero. */
  entry: HistoryEntry | null;
  signalStatus: 'idle' | 'loading' | 'ready' | 'error';
  deleting: boolean;
  onDelete: (id: number) => void;
}

function DownloadIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 3v12m-5-5 5 5 5-5M4 21h16" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 7h16M9 7V4h6v3m3 0-1 14H7L6 7m4 4v6m4-6v6" />
    </svg>
  );
}

export function HistoryEntryDetail({ entry, signalStatus, deleting, onDelete }: HistoryEntryDetailProps) {
  const reportUrl = entry ? `/reports/${entry.id}` : null;
  const showSpo2 = entry ? supportsSpo2(entry.deviceName) : true;
  const duration = entry?.durationSeconds;

  return (
    <section className="history-card history-detail" aria-label="Detalle de la captura">
      <header className="history-detail__header">
        <StatusPill tone="brand">{entry ? 'Captura guardada' : 'Sin capturas'}</StatusPill>
        <div className="history-detail__title">
          <h2>{entry ? formatLongDateTime(entry.capturedAt) : 'Aún no hay capturas'}</h2>
          <p className="history-meta">
            {entry
              ? `${entry.deviceName} · ${duration === null || duration === undefined ? '—' : `${Math.round(duration)} s`}`
              : 'Las capturas que hagas con la app aparecerán aquí.'}
          </p>
        </div>
        <div className="history-detail__icons">
          {reportUrl ? (
            <Link className="history-icon-button" to={`${reportUrl}?imprimir=1`} aria-label="Descargar captura">
              <DownloadIcon />
            </Link>
          ) : (
            <button type="button" className="history-icon-button" aria-label="Descargar captura" disabled>
              <DownloadIcon />
            </button>
          )}
          <button
            type="button"
            className="history-icon-button"
            aria-label="Eliminar captura"
            disabled={!entry || deleting}
            onClick={() => entry && onDelete(entry.id)}
          >
            <TrashIcon />
          </button>
        </div>
      </header>

      <SignalChart
        signal={entry?.signal ?? null}
        loading={signalStatus === 'loading'}
        emptyMessage={
          signalStatus === 'error'
            ? 'No fue posible cargar la señal de esta captura.'
            : 'Aún no se han ingresado capturas.'
        }
      />

      <MetricChips
        metrics={[
          { label: 'BPM', value: formatNumber(entry?.bpm ?? null) },
          { label: 'HRV', value: formatHrv(entry?.hrvMs ?? null) },
          ...(showSpo2 ? [{ label: 'SpO2', value: formatNumber(entry?.spo2 ?? null, ' %') }] : []),
          { label: 'AF', value: formatAf(entry?.afDetected ?? null) },
        ]}
      />

      <div>
        <RhythmBadge entry={entry ?? NO_ANALYSIS} />
      </div>

      <div className="history-detail__actions">
        {reportUrl ? (
          <>
            <Link className="history-button history-button--outline" to={reportUrl}>
              Abrir reporte
            </Link>
            <Link className="history-button history-button--primary" to={`${reportUrl}?imprimir=1`}>
              Descargar reporte
            </Link>
          </>
        ) : (
          <>
            <button type="button" className="history-button history-button--outline" disabled>
              Abrir reporte
            </button>
            <button type="button" className="history-button history-button--primary" disabled>
              Descargar reporte
            </button>
          </>
        )}
      </div>
    </section>
  );
}
