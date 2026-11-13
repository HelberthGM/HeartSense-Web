export interface PpgSignal {
  samples: number[];
  peakIndexes: number[];
}

// Una entrada del historial: una monitoring_session, igual que en la app.
export interface HistoryEntry {
  id: number;
  capturedAt: string;
  deviceName: string;
  durationSeconds: number;
  bpm: number | null;
  hrvMs: number | null;
  spo2: number | null;
  afDetected: boolean | null;
  tachycardiaDetected: boolean;
  hasAfInference: boolean;
  signal: PpgSignal;
}

export type StatusTone = 'success' | 'warning' | 'error' | 'info';

export interface RhythmStatus {
  label: string;
  tone: StatusTone;
}
