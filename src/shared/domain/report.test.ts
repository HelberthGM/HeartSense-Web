import { describe, expect, it } from 'vitest';

import { buildReportSummary, interpretBpm, interpretHrv, isRhythmNormal, minMaxBpm } from './report';
import type { HistoryEntry } from './types';

const base: HistoryEntry = {
  id: 1,
  capturedAt: '2026-10-20T14:00:00Z',
  wearableId: 1,
  deviceName: 'PineTime Dev Kit',
  durationSeconds: 10,
  bpm: 72,
  hrvMs: 35,
  spo2: null,
  afDetected: false,
  tachycardiaDetected: false,
  hasAfInference: true,
  alertCount: 0,
  signal: null,
};

describe('umbrales del reporte (paridad con ppg_report_page.dart)', () => {
  it('BPM: < 60 Baja, > 100 Elevada', () => {
    expect(interpretBpm(59)).toBe('Baja');
    expect(interpretBpm(60)).toBe('Normal');
    expect(interpretBpm(100)).toBe('Normal');
    expect(interpretBpm(101)).toBe('Elevada');
  });

  it('HRV: < 20 Baja, > 50 Elevada', () => {
    expect(interpretHrv(19)).toBe('Baja');
    expect(interpretHrv(50)).toBe('Normal');
    expect(interpretHrv(51)).toBe('Elevada');
  });
});

describe('minMaxBpm', () => {
  it('calcula BPM con el tiempo entre picos consecutivos', () => {
    const signal = { times: [0, 0.5, 1, 1.75, 2.5], values: [0, 1, 0, 1, 1], peakIndexes: [0, 2, 4] };
    // Intervalos de 1 s (60 lpm) y 1,5 s (40 lpm).
    expect(minMaxBpm(signal)).toEqual({ min: 40, max: 60 });
  });

  it('sin dos picos no hay mínimo ni máximo', () => {
    expect(minMaxBpm(null)).toBeNull();
    expect(minMaxBpm({ times: [0], values: [1], peakIndexes: [0] })).toBeNull();
  });
});

describe('buildReportSummary', () => {
  it('con ritmo normal usa los textos de «Anomalía no detectada»', () => {
    const summary = buildReportSummary(base);
    expect(isRhythmNormal(base)).toBe(true);
    expect(summary.rhythmResult).toBe('Anomalía no detectada');
    expect(summary.signalQuality).toBe('calidad adecuada');
    expect(summary.afSummary).toBe('No detectada');
    expect(summary.tachycardia).toBe(false);
  });

  it('con FA marca posible irregularidad', () => {
    const summary = buildReportSummary({ ...base, afDetected: true, bpm: 120 });
    expect(summary.rhythmResult).toBe('Posible irregularidad compatible');
    expect(summary.afSummary).toBe('Posible irregularidad');
    expect(summary.tachycardia).toBe(true);
    expect(summary.bpmLevel).toBe('Elevada');
  });

  it('sin métricas usa 0, como la app', () => {
    const summary = buildReportSummary({ ...base, bpm: null, hrvMs: null });
    expect(summary.bpm).toBe(0);
    expect(summary.hrvMs).toBe(0);
  });
});
