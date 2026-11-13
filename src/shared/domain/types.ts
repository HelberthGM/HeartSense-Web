/** Señal lista para dibujar: tiempos en segundos desde el inicio, valores sin tendencia y picos. */
export interface PpgSignal {
  times: number[];
  values: number[];
  peakIndexes: number[];
}

// Una entrada del historial: una monitoring_session, igual que en la app.
export interface HistoryEntry {
  id: number;
  /** ISO en UTC (created_at, o date_time si falta). */
  capturedAt: string;
  wearableId: number | null;
  deviceName: string;
  /** Segundos de señal. `null` hasta que se cargan las muestras (include_samples=true). */
  durationSeconds: number | null;
  bpm: number | null;
  hrvMs: number | null;
  spo2: number | null;
  afDetected: boolean | null;
  tachycardiaDetected: boolean;
  hasAfInference: boolean;
  /** Alertas que MS-PPG guardó para la sesión (solo se crean con FA positiva). */
  alertCount: number;
  /** `null` mientras no se hayan pedido las muestras de la sesión. */
  signal: PpgSignal | null;
}

/** Varias ventanas seguidas del mismo reloj (mejora nueva de la web, SPEC §9 regla 2). */
export interface Capture {
  /** Ventanas de la más reciente a la más antigua. */
  windows: HistoryEntry[];
  latest: HistoryEntry;
  startedAt: string;
  deviceName: string;
}

export type StatusTone = 'success' | 'warning' | 'error' | 'info';

export interface RhythmStatus {
  label: string;
  tone: StatusTone;
}

export interface Wearable {
  id: number;
  brand: string;
  model: string;
}

export interface HealthMeasures {
  weightKg: number | null;
  heightCm: number | null;
}
