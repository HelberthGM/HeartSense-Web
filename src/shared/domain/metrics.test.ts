import { describe, expect, it } from 'vitest';

import {
  extractWindowMetrics,
  hrvToMilliseconds,
  normalizeMetricName,
  normalizeSpo2Percentage,
  parseMetricValue,
  type MetricReading,
} from './metrics';

const reading = (metricTypeId: number, name: string, value: number | null, unit = ''): MetricReading => ({
  metricTypeId,
  name,
  unit,
  value,
});

describe('parseMetricValue', () => {
  it('convierte el texto de MS-CRUD a número', () => {
    expect(parseMetricValue('71.3000')).toBe(71.3);
    expect(parseMetricValue(null)).toBeNull();
    expect(parseMetricValue('no es número')).toBeNull();
  });
});

describe('normalizeMetricName', () => {
  it('ignora mayúsculas, signos y espacios como la app', () => {
    expect(normalizeMetricName('  Heart Rate Variability (HRV) ')).toBe('heart rate variability hrv');
    expect(normalizeMetricName('AF-Detected')).toBe('af detected');
  });
});

describe('normalizeSpo2Percentage (paridad con MsPpgService)', () => {
  it('pasa fracciones a porcentaje y descarta valores fuera de 50–100', () => {
    expect(normalizeSpo2Percentage(0.97)).toBeCloseTo(97);
    expect(normalizeSpo2Percentage(98)).toBe(98);
    expect(normalizeSpo2Percentage(40)).toBeNull();
    expect(normalizeSpo2Percentage(-1)).toBeNull();
    expect(normalizeSpo2Percentage(null)).toBeNull();
  });
});

describe('hrvToMilliseconds', () => {
  it('respeta el unit del backend: con "ms" no convierte, aunque el valor sea pequeño', () => {
    expect(hrvToMilliseconds(0.1889, 'ms')).toBe(0.1889);
    expect(hrvToMilliseconds(743.27, 'ms')).toBe(743.27);
  });

  it('convierte de segundos a ms solo si el unit dice segundos', () => {
    expect(hrvToMilliseconds(0.042, 's')).toBeCloseTo(42);
    expect(hrvToMilliseconds(0.042, 'Seconds')).toBeCloseTo(42);
  });

  it('sin valor devuelve null', () => {
    expect(hrvToMilliseconds(null, 'ms')).toBeNull();
  });
});

describe('extractWindowMetrics', () => {
  it('busca las métricas por alias del catálogo y HRV por id 3', () => {
    const metrics = extractWindowMetrics([
      reading(1, 'Heart Rate', 71.3, 'bpm'),
      reading(3, 'HRV', 0.05, 's'),
      reading(2, 'SpO2', 0.96, '%'),
      reading(4, 'Tachycardia Detected', 0),
      reading(5, 'AF Confidence', 0.95),
      reading(6, 'AF Detected', 1),
    ]);
    expect(metrics).toEqual({
      bpm: 71.3,
      hrvMs: 50,
      spo2: 96,
      afDetected: true,
      tachycardiaDetected: false,
      hasAfInference: true,
    });
  });

  it('sin inferencia de FA deja afDetected en null', () => {
    const metrics = extractWindowMetrics([reading(1, 'bpm', 80)]);
    expect(metrics.afDetected).toBeNull();
    expect(metrics.hasAfInference).toBe(false);
    expect(metrics.hrvMs).toBeNull();
  });

  it('si HRV por id no tiene valor, usa el alias', () => {
    const metrics = extractWindowMetrics([
      reading(3, 'HRV', null, 'ms'),
      reading(9, 'Heart Rate Variability', 0.03, 's'),
    ]);
    expect(metrics.hrvMs).toBeCloseTo(30);
  });

  it('con unit "ms" muestra el HRV tal como llega', () => {
    expect(extractWindowMetrics([reading(3, 'HRV', 0.1889, 'ms')]).hrvMs).toBe(0.1889);
  });
});
