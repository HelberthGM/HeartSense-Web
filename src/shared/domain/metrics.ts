// Paridad: _metricsByName, _metricValue, _metricValueById y _metricBool de
// features/history/data/ppg_history_remote_service.dart, y
// MsPpgService.normalizeSpo2Percentage (features/ppg_capture/api/ms_ppg_service.dart).

/** Una medición de una sesión, ya con el valor convertido a número. */
export interface MetricReading {
  metricTypeId: number;
  name: string;
  unit: string;
  value: number | null;
}

export interface WindowMetrics {
  bpm: number | null;
  hrvMs: number | null;
  spo2: number | null;
  afDetected: boolean | null;
  tachycardiaDetected: boolean;
  hasAfInference: boolean;
}

// Alias del catálogo /metric-types (SPEC §9 regla 4). Se busca por nombre, nunca por texto fijo.
const BPM_ALIASES = ['heart rate', 'bpm'];
const SPO2_ALIASES = ['oxygen saturation', 'spo2', 'sp02'];
const HRV_ALIASES = [
  'hrv',
  'heart rate variability',
  'heart rate variability (hrv)',
  'variabilidad de la frecuencia cardiaca',
  'variabilidad de frecuencia cardiaca',
];
const HRV_METRIC_TYPE_ID = 3;
const AF_DETECTED = 'af detected';
const AF_CONFIDENCE = 'af confidence';
const TACHYCARDIA_DETECTED = 'tachycardia detected';

/**
 * Unidades de HRV que se convierten de segundos a milisegundos (SPEC §9 regla 4).
 * DIVERGENCIA con la app: la app multiplica siempre por 1000 (supone segundos). La web respeta
 * el `unit` que manda MS-CRUD: con "ms" el valor se muestra tal cual, sin inferir nada.
 */
const SECONDS_UNITS = new Set(['s', 'sec', 'seg', 'second', 'seconds', 'segundo', 'segundos']);

/** `measurement.value` llega como texto (`"71.3000"`) o null. */
export function parseMetricValue(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  const parsed = typeof value === 'number' ? value : Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function normalizeMetricName(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeSpo2Percentage(value: number | null): number | null {
  if (value === null || !Number.isFinite(value) || value < 0) return null;
  const percentage = value <= 1 ? value * 100 : value;
  return percentage < 50 || percentage > 100 ? null : percentage;
}

/** Convierte a ms solo si `unit` dice segundos; con "ms" (o sin unidad) deja el valor igual. */
export function hrvToMilliseconds(value: number | null, unit: string): number | null {
  if (value === null) return null;
  return SECONDS_UNITS.has(normalizeMetricName(unit)) ? value * 1000 : value;
}

function metricBool(value: number | null | undefined): boolean | null {
  if (value === null || value === undefined) return null;
  return value >= 0.5;
}

export function extractWindowMetrics(readings: MetricReading[]): WindowMetrics {
  // Igual que la app: si una métrica se repite, gana la última con valor.
  const byName = new Map<string, number>();
  for (const reading of readings) {
    const name = normalizeMetricName(reading.name);
    if (name && reading.value !== null) byName.set(name, reading.value);
  }
  const find = (aliases: string[]): number | null => {
    for (const alias of aliases) {
      const value = byName.get(normalizeMetricName(alias));
      if (value !== undefined) return value;
    }
    return null;
  };

  // HRV: primero por id 3 y luego por alias, conservando la unidad de esa misma medición.
  const hrvAliases = new Set(HRV_ALIASES.map(normalizeMetricName));
  const hrvReading =
    readings.find((reading) => reading.metricTypeId === HRV_METRIC_TYPE_ID && reading.value !== null) ??
    [...readings]
      .reverse()
      .find((reading) => hrvAliases.has(normalizeMetricName(reading.name)) && reading.value !== null);
  const afDetected = metricBool(byName.get(AF_DETECTED));

  return {
    bpm: find(BPM_ALIASES),
    hrvMs: hrvReading ? hrvToMilliseconds(hrvReading.value, hrvReading.unit) : null,
    spo2: normalizeSpo2Percentage(find(SPO2_ALIASES)),
    afDetected,
    tachycardiaDetected: metricBool(byName.get(TACHYCARDIA_DETECTED)) === true,
    hasAfInference: afDetected !== null || byName.has(AF_CONFIDENCE),
  };
}
