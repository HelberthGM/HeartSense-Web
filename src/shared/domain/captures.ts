// Agrupación de ventanas en capturas. MEJORA NUEVA de la web, no es paridad (SPEC §9 regla 2):
// la app muestra cada ventana por separado.
import { isSameMonth, parseUtcDate } from './dates';
import type { Capture, HistoryEntry } from './types';

/** Máximo de segundos entre ventanas consecutivas de una misma captura. */
export const MAX_GAP_SECONDS = 15;
/** Si la última ventana llegó hace menos de esto, la captura sigue en proceso. */
export const IN_PROGRESS_SECONDS = 30;

const timeOf = (entry: HistoryEntry) => parseUtcDate(entry.capturedAt).getTime();

/** Agrupa ventanas (en cualquier orden) en capturas, de la más reciente a la más antigua. */
export function groupIntoCaptures(entries: HistoryEntry[]): Capture[] {
  const sorted = [...entries].sort((a, b) => timeOf(b) - timeOf(a));
  const groups: HistoryEntry[][] = [];

  for (const entry of sorted) {
    const current = groups[groups.length - 1];
    const previous = current?.[current.length - 1];
    const sameCapture =
      previous !== undefined &&
      previous.wearableId === entry.wearableId &&
      (timeOf(previous) - timeOf(entry)) / 1000 <= MAX_GAP_SECONDS;
    if (current && sameCapture) current.push(entry);
    else groups.push([entry]);
  }

  return groups.flatMap((windows) => {
    const latest = windows[0];
    const oldest = windows[windows.length - 1];
    if (!latest || !oldest) return [];
    return [{ windows, latest, startedAt: oldest.capturedAt, deviceName: latest.deviceName }];
  });
}

function average(values: (number | null)[]): number | null {
  const present = values.filter((value): value is number => value !== null);
  if (present.length === 0) return null;
  return present.reduce((sum, value) => sum + value, 0) / present.length;
}

/**
 * Agregación de una captura (SPEC §9 regla 3): BPM, HRV y SpO2 promediados;
 * FA si alguna ventana tiene FA; taquicardia si alguna la tiene.
 */
export function aggregateCapture(capture: Capture): Omit<HistoryEntry, 'signal'> {
  const { windows, latest } = capture;
  const afValues = windows.map((window) => window.afDetected);
  return {
    ...latest,
    capturedAt: capture.startedAt,
    durationSeconds: windows.every((window) => window.durationSeconds !== null)
      ? windows.reduce((sum, window) => sum + (window.durationSeconds ?? 0), 0)
      : null,
    bpm: average(windows.map((window) => window.bpm)),
    hrvMs: average(windows.map((window) => window.hrvMs)),
    spo2: average(windows.map((window) => window.spo2)),
    afDetected: afValues.includes(true) ? true : afValues.includes(false) ? false : null,
    tachycardiaDetected: windows.some((window) => window.tachycardiaDetected),
    hasAfInference: windows.some((window) => window.hasAfInference),
    alertCount: windows.reduce((sum, window) => sum + window.alertCount, 0),
  };
}

export function isCaptureInProgress(capture: Capture, now: Date = new Date()): boolean {
  return (now.getTime() - timeOf(capture.latest)) / 1000 < IN_PROGRESS_SECONDS;
}

export interface MonthSummary {
  captures: number;
  /** 0 si no hay mediciones de BPM en el mes. */
  averageBpm: number;
  afAlerts: number;
}

/** «Resumen del mes» del dashboard: capturas del mes local, BPM medio y alertas de FA. */
export function summarizeMonth(entries: HistoryEntry[], now: Date = new Date(), timeZone?: string): MonthSummary {
  const inMonth = entries.filter((entry) => isSameMonth(entry.capturedAt, now, timeZone));
  return {
    captures: groupIntoCaptures(inMonth).length,
    averageBpm: Math.round(average(inMonth.map((entry) => entry.bpm)) ?? 0),
    afAlerts: inMonth.filter((entry) => entry.alertCount > 0 || entry.afDetected === true).length,
  };
}
