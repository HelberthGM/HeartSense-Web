import { describe, expect, it } from 'vitest';

import {
  DEFAULT_WINDOW_SECONDS,
  buildDisplaySignal,
  detectSystolicPeaks,
  downsampleSpots,
  signalDurationSeconds,
} from './ppg-signal';

// Señal sintética: un pico cada `beat` segundos a 25 Hz.
function samples(seconds: number, beat: number) {
  return Array.from({ length: seconds * 25 }, (_, index) => {
    const t = index / 25;
    return { ts: 1_000_000 + Math.round(t * 1000), green: 500 + 100 * Math.exp(-(((t % beat) - 0.2) ** 2) / 0.003) };
  });
}

describe('signalDurationSeconds', () => {
  it('usa la diferencia entre la primera y la última marca de tiempo', () => {
    expect(signalDurationSeconds([{ ts: 0, green: 1 }, { ts: 9_960, green: 1 }])).toBeCloseTo(9.96);
  });

  it('sin muestras suficientes vuelve a la ventana de 10 s, como la app', () => {
    expect(signalDurationSeconds([])).toBe(DEFAULT_WINDOW_SECONDS);
    expect(signalDurationSeconds([{ ts: 5, green: 1 }])).toBe(DEFAULT_WINDOW_SECONDS);
  });
});

describe('downsampleSpots', () => {
  it('reduce a maxPoints conservando el último punto', () => {
    const points = Array.from({ length: 1000 }, (_, x) => ({ x, y: x }));
    const result = downsampleSpots(points, 260);
    expect(result.length).toBeLessThanOrEqual(261);
    expect(result[result.length - 1]?.x).toBe(999);
  });
});

describe('buildDisplaySignal', () => {
  it('deja como máximo 260 puntos y encuentra un pico por latido', () => {
    const signal = buildDisplaySignal(samples(10, 1));
    expect(signal.values.length).toBeLessThanOrEqual(261);
    expect(signal.times[0]).toBe(0);
    expect(signal.peakIndexes.length).toBeGreaterThanOrEqual(9);
    expect(signal.peakIndexes.length).toBeLessThanOrEqual(10);
  });

  it('una señal plana no tiene picos', () => {
    const flat = Array.from({ length: 100 }, (_, index) => ({ ts: index * 40, green: 7 }));
    expect(buildDisplaySignal(flat).peakIndexes).toEqual([]);
  });

  it('sin muestras devuelve una señal vacía', () => {
    expect(buildDisplaySignal([])).toEqual({ times: [], values: [], peakIndexes: [] });
  });
});

describe('detectSystolicPeaks', () => {
  it('de dos picos muy cercanos se queda con el más alto', () => {
    const ys = [0, 1, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    const points = ys.map((y, x) => ({ x, y }));
    expect(detectSystolicPeaks(points)).toEqual([3]);
  });
});
