import { Link } from 'react-router-dom';

import { aggregateCapture, isCaptureInProgress } from '@/shared/domain/captures';
import { formatCaptureMoment } from '@/shared/domain/dates';
import { supportsSpo2 } from '@/shared/domain/history-entry';
import type { Capture } from '@/shared/domain/types';
import { MetricChips } from '@/shared/ui/data/MetricChips';
import { RhythmBadge } from '@/shared/ui/data/RhythmBadge';
import { SignalChart } from '@/shared/ui/data/SignalChart';
import { StatusPill } from '@/shared/ui/data/StatusPill';
import { formatAf, formatHrv, formatNumber } from '@/shared/ui/data/format';
import { ActivityIcon } from '@/shared/ui/icons';

const NO_ANALYSIS = { afDetected: null, tachycardiaDetected: false, hasAfInference: false };

interface LastCaptureCardProps {
  /** `null` si la cuenta aún no tiene capturas: la tarjeta se muestra en cero. */
  capture: Capture | null;
  signalStatus: 'idle' | 'loading' | 'ready' | 'error';
  now: Date;
}

/** Figma `Card / Última captura`. La gráfica es la ventana más reciente de la captura. */
export function LastCaptureCard({ capture, signalStatus, now }: LastCaptureCardProps) {
  const summary = capture ? aggregateCapture(capture) : null;
  const showSpo2 = capture ? supportsSpo2(capture.deviceName) : true;
  const windows = capture?.windows.length ?? 0;
  const inProgress = capture ? isCaptureInProgress(capture, now) : false;

  return (
    <section className="hs-card dashboard-card dashboard-capture" aria-labelledby="last-capture-title">
      <header className="dashboard-capture__header">
        <span className="dashboard-bubble">
          <ActivityIcon size={22} />
        </span>
        <div className="dashboard-capture__title">
          <h2 id="last-capture-title">Última captura</h2>
          <p className="dashboard-meta">
            {capture
              ? `${capture.deviceName} · ${formatCaptureMoment(capture.latest.capturedAt, now)} · ${windows} ${
                  windows === 1 ? 'ventana recibida' : 'ventanas recibidas'
                }`
              : 'Sin capturas todavía · 0 ventanas recibidas'}
          </p>
        </div>
        {capture && (
          <StatusPill tone="brand">{inProgress ? 'Medición en proceso' : 'Captura guardada'}</StatusPill>
        )}
      </header>

      <SignalChart
        size="md"
        signal={capture?.latest.signal ?? null}
        loading={signalStatus === 'loading'}
        emptyMessage={
          signalStatus === 'error'
            ? 'No fue posible cargar la señal de la última captura.'
            : 'Aún no se han ingresado capturas. Haz una medición con la app y aparecerá aquí.'
        }
      />

      <MetricChips
        metrics={[
          { label: 'BPM', value: formatNumber(summary?.bpm ?? null) },
          { label: 'HRV', value: formatHrv(summary?.hrvMs ?? null) },
          ...(showSpo2 ? [{ label: 'SpO2', value: formatNumber(summary?.spo2 ?? null, ' %') }] : []),
          { label: 'AF', value: formatAf(summary?.afDetected ?? null) },
        ]}
      />

      <div className="dashboard-capture__footer">
        <RhythmBadge entry={summary ?? NO_ANALYSIS} />
        <Link className="dashboard-button dashboard-button--outline" to="/history">
          Ver en el historial
        </Link>
      </div>

      {!showSpo2 && (
        <p className="dashboard-footnote">SpO2 no se muestra en capturas de PineTime.</p>
      )}
    </section>
  );
}
