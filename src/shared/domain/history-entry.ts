import type { HistoryEntry, RhythmStatus } from './types';

// Paridad: features/history/data/ppg_history_remote_service.dart (rhythmLabel).
export function getRhythmStatus(
  entry: Pick<HistoryEntry, 'afDetected' | 'tachycardiaDetected' | 'hasAfInference'>,
): RhythmStatus {
  if (entry.afDetected === true) {
    return { label: 'Fibrilacion auricular detectada', tone: 'error' };
  }
  if (entry.tachycardiaDetected) {
    return { label: 'Taquicardia detectada', tone: 'warning' };
  }
  if (entry.hasAfInference) {
    return { label: 'Ritmo sinusal normal', tone: 'success' };
  }
  return { label: 'Analisis AF no disponible', tone: 'info' };
}

// Paridad: features/history/ui/ppg_report_page.dart (_supportsSpo2).
export function supportsSpo2(deviceName: string): boolean {
  return !deviceName.toLowerCase().includes('pinetime');
}
