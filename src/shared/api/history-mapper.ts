// Conversión única de GET /history/ al tipo de dominio (IMPORTS.md §6).
// Paridad: _sessionFromJson de features/history/data/ppg_history_remote_service.dart.
import { parseUtcDateOrNull } from '@/shared/domain/dates';
import { extractWindowMetrics, parseMetricValue } from '@/shared/domain/metrics';
import { buildDisplaySignal, signalDurationSeconds } from '@/shared/domain/ppg-signal';
import type { RawPpgSample } from '@/shared/domain/ppg-signal';
import type { HistoryEntry } from '@/shared/domain/types';

import type { components } from './generated/ms-crud';

export type HistorySession = components['schemas']['HistorySessionResponse'];

const UNKNOWN_DEVICE = 'Dispositivo sincronizado';

function capturedAt(session: HistorySession): string {
  const date =
    parseUtcDateOrNull(session.created_at) ??
    parseUtcDateOrNull(session.date_time) ??
    new Date(0);
  return date.toISOString();
}

function deviceName(session: HistorySession): string {
  const model = session.wearable?.model;
  const label = [model?.brand, model?.model]
    .map((part) => part?.trim() ?? '')
    .filter(Boolean)
    .join(' ');
  return label || UNKNOWN_DEVICE;
}

function rawSamples(session: HistorySession): RawPpgSample[] {
  return session.samples.map((sample) => ({ ts: sample.ts, green: sample.green }));
}

/**
 * Convierte una sesión de /history/. Si la petición se hizo con `include_samples=false`,
 * `signal` y `durationSeconds` quedan en `null` hasta que se pidan las muestras.
 */
export function toHistoryEntry(session: HistorySession): HistoryEntry {
  const metrics = extractWindowMetrics(
    session.measurements.map((measurement) => ({
      metricTypeId: measurement.id_metric_type,
      name: measurement.metric_name,
      unit: measurement.unit,
      value: parseMetricValue(measurement.value),
    })),
  );
  const samples = rawSamples(session);
  const hasSamples = samples.length > 0;

  return {
    id: session.id_session,
    capturedAt: capturedAt(session),
    wearableId: session.id_wearable ?? null,
    deviceName: deviceName(session),
    durationSeconds: hasSamples ? signalDurationSeconds(samples) : null,
    ...metrics,
    alertCount: session.alerts.length,
    signal: hasSamples ? buildDisplaySignal(samples) : null,
  };
}
