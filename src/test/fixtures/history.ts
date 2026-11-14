// Respuestas de GET /history/ escritas a mano con la forma del OpenAPI de MS-CRUD.
// No contienen datos reales: las señales son sintéticas (suma de gaussianas).
import type { components } from '@/shared/api/generated/ms-crud';

type HistorySession = components['schemas']['HistorySessionResponse'];
type Measurement = components['schemas']['HistoryMeasurementResponse'];
type Sample = components['schemas']['HistoryPpgSampleResponse'];

/** Muestras de una señal PPG sintética a 25 Hz, con un latido cada 60/bpm s. */
export function syntheticSamples(bpm: number, seconds = 10, startTs = 1_790_000_000_000): Sample[] {
  const rate = 25;
  const beat = 60 / bpm;
  return Array.from({ length: seconds * rate }, (_, index) => {
    const t = index / rate;
    const phase = t % beat;
    const green =
      1000 + 80 * Math.exp(-((phase - 0.15) ** 2) / 0.004) + 30 * Math.exp(-((phase - 0.4) ** 2) / 0.006);
    return { ts: startTs + Math.round(t * 1000), green: Math.round(green), red: null, ir: null };
  });
}

let nextMeasurement = 1;
function measurement(id_metric_type: number, metric_name: string, unit: string, value: string | null, at: string): Measurement {
  nextMeasurement += 1;
  return { id_measurement: nextMeasurement, id_metric_type, metric_name, unit, value, error_message: null, recorded_at: at };
}

const PINETIME = { id_wearable: 9, id_wearable_model: 3, model: { id_wearable_model: 3, brand: 'PineTime', model: 'Dev Kit' } };
const GALAXY = { id_wearable: 7, id_wearable_model: 1, model: { id_wearable_model: 1, brand: 'Samsung', model: 'Galaxy Watch 4' } };

function window(
  id: number,
  createdAt: string,
  wearable: typeof PINETIME | typeof GALAXY | null,
  metrics: { bpm: string; hrv?: string; spo2?: string; af?: string; tachy?: string },
): HistorySession {
  const measurements = [measurement(1, 'Heart Rate', 'bpm', metrics.bpm, createdAt)];
  if (metrics.hrv !== undefined) measurements.push(measurement(3, 'HRV', 'ms', metrics.hrv, createdAt));
  if (metrics.spo2 !== undefined) measurements.push(measurement(2, 'Oxygen Saturation', '%', metrics.spo2, createdAt));
  if (metrics.tachy !== undefined) measurements.push(measurement(4, 'Tachycardia Detected', 'bool', metrics.tachy, createdAt));
  if (metrics.af !== undefined) {
    measurements.push(measurement(5, 'AF Confidence', '%', '0.9000', createdAt));
    measurements.push(measurement(6, 'AF Detected', 'bool', metrics.af, createdAt));
  }
  return {
    id_session: id,
    id_wearable: wearable?.id_wearable ?? null,
    date_time: createdAt.slice(0, 10) + 'T00:00:00',
    created_at: createdAt,
    updated_at: createdAt,
    is_delta_encoded: false,
    compute_status: 'COMPLETED',
    measurements,
    samples: syntheticSamples(Number.parseFloat(metrics.bpm)),
    alerts:
      metrics.af === '1.0000'
        ? [{ id_alert: id, severity_name: 'HIGH', description: 'Fibrilacion auricular detectada', created_at: createdAt }]
        : [],
    wearable,
  };
}

/** Historial completo con muestras, de la sesión más reciente a la más antigua. */
export const historySessionsWithSamples: HistorySession[] = [
  // La primera conserva la forma mínima que usan los tests del cliente (id 101, valor '72.5').
  { ...window(101, '2026-10-20T14:00:12Z', null, { bpm: '72.5' }), id_wearable: 7 },
  window(102, '2026-10-20T14:00:02Z', GALAXY, { bpm: '74.0000', hrv: '42.0000', spo2: '0.9700', af: '0.0000', tachy: '0.0000' }),
  window(103, '2026-10-12T09:30:00', PINETIME, { bpm: '104.0000', hrv: '61.0000', af: '1.0000', tachy: '1.0000' }),
  window(104, '2026-10-05T18:12:00Z', GALAXY, { bpm: '68.0000', hrv: '35.0000', spo2: '98', af: '0.0000', tachy: '0.0000' }),
];

/** Como responde /history/ con include_samples=false: `samples` vacío. */
export const historyFixture: HistorySession[] = historySessionsWithSamples.map((session) => ({
  ...session,
  samples: [],
}));
