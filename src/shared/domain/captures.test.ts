import { describe, expect, it } from 'vitest';

import { aggregateCapture, groupIntoCaptures, isCaptureInProgress, summarizeMonth } from './captures';
import type { HistoryEntry } from './types';

function entry(id: number, capturedAt: string, patch: Partial<HistoryEntry> = {}): HistoryEntry {
  return {
    id,
    capturedAt,
    wearableId: 1,
    deviceName: 'Samsung Galaxy Watch 4',
    durationSeconds: 10,
    bpm: 70,
    hrvMs: 40,
    spo2: 97,
    afDetected: false,
    tachycardiaDetected: false,
    hasAfInference: true,
    alertCount: 0,
    signal: null,
    ...patch,
  };
}

describe('groupIntoCaptures', () => {
  it('une ventanas del mismo reloj con 15 s o menos entre ellas', () => {
    const captures = groupIntoCaptures([
      entry(1, '2026-10-20T14:00:00Z'),
      entry(2, '2026-10-20T14:00:10Z'),
      entry(3, '2026-10-20T14:00:25Z'),
      entry(4, '2026-10-20T14:00:41Z'), // 16 s después: otra captura
      entry(5, '2026-10-20T14:00:50Z', { wearableId: 2 }), // otro reloj
    ]);
    expect(captures.map((capture) => capture.windows.map((window) => window.id))).toEqual([[5], [4], [3, 2, 1]]);
    expect(captures[2]?.startedAt).toBe('2026-10-20T14:00:00Z');
  });

  it('sin entradas no hay capturas', () => {
    expect(groupIntoCaptures([])).toEqual([]);
  });
});

describe('aggregateCapture', () => {
  it('promedia BPM, HRV y SpO2 y marca FA si alguna ventana la tiene', () => {
    const [capture] = groupIntoCaptures([
      entry(1, '2026-10-20T14:00:00Z', { bpm: 70, hrvMs: 30, spo2: null }),
      entry(2, '2026-10-20T14:00:10Z', { bpm: 80, hrvMs: 50, spo2: 96, afDetected: true, alertCount: 1 }),
    ]);
    if (!capture) throw new Error('falta la captura');
    const summary = aggregateCapture(capture);
    expect(summary.bpm).toBe(75);
    expect(summary.hrvMs).toBe(40);
    expect(summary.spo2).toBe(96);
    expect(summary.afDetected).toBe(true);
    expect(summary.alertCount).toBe(1);
    expect(summary.durationSeconds).toBe(20);
  });
});

describe('isCaptureInProgress', () => {
  it('está en proceso si la última ventana llegó hace menos de 30 s', () => {
    const [capture] = groupIntoCaptures([entry(1, '2026-10-20T14:00:00Z')]);
    if (!capture) throw new Error('falta la captura');
    expect(isCaptureInProgress(capture, new Date('2026-10-20T14:00:20Z'))).toBe(true);
    expect(isCaptureInProgress(capture, new Date('2026-10-20T14:01:00Z'))).toBe(false);
  });
});

describe('summarizeMonth', () => {
  const now = new Date('2026-10-25T12:00:00Z');

  it('cuenta capturas, BPM medio y alertas de FA del mes en curso', () => {
    const summary = summarizeMonth(
      [
        entry(1, '2026-10-20T14:00:00Z', { bpm: 70 }),
        entry(2, '2026-10-20T14:00:10Z', { bpm: 80 }),
        entry(3, '2026-10-02T09:00:00Z', { bpm: 90, afDetected: true, alertCount: 1 }),
        entry(4, '2026-09-30T09:00:00Z', { bpm: 200 }), // mes anterior
      ],
      now,
      'UTC',
    );
    expect(summary).toEqual({ captures: 2, averageBpm: 80, afAlerts: 1 });
  });

  it('sin capturas devuelve ceros', () => {
    expect(summarizeMonth([], now, 'UTC')).toEqual({ captures: 0, averageBpm: 0, afAlerts: 0 });
  });
});
