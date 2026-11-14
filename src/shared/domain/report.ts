// Paridad: features/history/ui/ppg_report_page.dart (_deriveMinMaxBpm, _interpretBpm,
// _interpretHrv y los textos que dependen de rhythmNormal). Los textos se copian de la app.
import type { HistoryEntry, PpgSignal } from './types';

export type Level = 'Baja' | 'Normal' | 'Elevada';

export const TACHYCARDIA_THRESHOLD_BPM = 100;

export function interpretBpm(bpm: number): Level {
  if (bpm < 60) return 'Baja';
  if (bpm > TACHYCARDIA_THRESHOLD_BPM) return 'Elevada';
  return 'Normal';
}

export function interpretHrv(hrvMs: number): Level {
  if (hrvMs < 20) return 'Baja';
  if (hrvMs > 50) return 'Elevada';
  return 'Normal';
}

/** BPM mínimo y máximo a partir de los intervalos entre picos consecutivos. */
export function minMaxBpm(signal: PpgSignal | null): { min: number; max: number } | null {
  if (!signal || signal.peakIndexes.length < 2) return null;
  const bpms: number[] = [];
  for (let index = 1; index < signal.peakIndexes.length; index += 1) {
    const a = signal.times[signal.peakIndexes[index - 1] ?? -1];
    const b = signal.times[signal.peakIndexes[index] ?? -1];
    if (a === undefined || b === undefined) continue;
    const seconds = Math.abs(b - a);
    if (seconds > 0.0001) bpms.push(60 / seconds);
  }
  if (bpms.length === 0) return null;
  return { min: Math.min(...bpms), max: Math.max(...bpms) };
}

/** En la app: ritmo normal = hubo inferencia de FA, FA negativa y sin taquicardia. */
export function isRhythmNormal(
  entry: Pick<HistoryEntry, 'afDetected' | 'tachycardiaDetected' | 'hasAfInference'>,
): boolean {
  return entry.hasAfInference && entry.afDetected === false && !entry.tachycardiaDetected;
}

export interface ReportSummary {
  bpm: number;
  hrvMs: number;
  bpmLevel: Level;
  hrvLevel: Level;
  minMax: { min: number; max: number } | null;
  rhythmNormal: boolean;
  /** Igual que la app: taquicardia si el BPM supera 100. */
  tachycardia: boolean;
  signalQuality: 'calidad adecuada' | 'calidad moderada';
  rhythmResult: string;
  rhythmExplanation: string;
  afSummary: string;
  /** La app la deja fija en «ALTA». */
  confidence: 'ALTA';
}

export function buildReportSummary(entry: HistoryEntry): ReportSummary {
  // La app usa 0 cuando falta la métrica (bpm ?? 0, hrv ?? 0).
  const bpm = entry.bpm ?? 0;
  const hrvMs = entry.hrvMs ?? 0;
  const rhythmNormal = isRhythmNormal(entry);
  return {
    bpm,
    hrvMs,
    bpmLevel: interpretBpm(bpm),
    hrvLevel: interpretHrv(hrvMs),
    minMax: minMaxBpm(entry.signal),
    rhythmNormal,
    tachycardia: bpm > TACHYCARDIA_THRESHOLD_BPM,
    signalQuality: rhythmNormal ? 'calidad adecuada' : 'calidad moderada',
    rhythmResult: rhythmNormal ? 'Anomalía no detectada' : 'Posible irregularidad compatible',
    rhythmExplanation: rhythmNormal
      ? 'El análisis del patrón de los intervalos entre pulsos muestra un patrón regular, compatible con un ritmo cardíaco estable.'
      : 'El análisis del patrón de los intervalos entre pulsos muestra una irregularidad significativa, compatible con alteraciones del ritmo cardíaco.',
    afSummary: rhythmNormal ? 'No detectada' : 'Posible irregularidad',
    confidence: 'ALTA',
  };
}
