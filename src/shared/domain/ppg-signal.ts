// Paridad: HeartSense-Frontend/lib/features/history/domain/ppg_signal_utils.dart
// y _signalFromSamples / _durationSeconds de ppg_history_remote_service.dart.
import type { PpgSignal } from './types';

export interface SignalPoint {
  /** Segundos desde el inicio. */
  x: number;
  y: number;
}

/** Muestra cruda de MS-CRUD: marca de tiempo en ms y canal verde. */
export interface RawPpgSample {
  ts: number;
  green: number;
}

/** Duración de una ventana sin muestras (MsPpgService.windowSeconds). */
export const DEFAULT_WINDOW_SECONDS = 10;
export const MAX_SIGNAL_POINTS = 260;

export function samplesToPoints(samples: RawPpgSample[]): SignalPoint[] {
  const first = samples[0];
  if (!first) return [];
  return samples
    .filter((sample) => Number.isFinite(sample.green))
    .map((sample) => ({ x: (sample.ts - first.ts) / 1000, y: sample.green }));
}

export function signalDurationSeconds(samples: RawPpgSample[]): number {
  const first = samples[0];
  const last = samples[samples.length - 1];
  if (!first || !last || samples.length < 2) return DEFAULT_WINDOW_SECONDS;
  const duration = Math.abs(last.ts - first.ts) / 1000;
  return duration <= 0 ? DEFAULT_WINDOW_SECONDS : duration;
}

export function downsampleSpots(input: SignalPoint[], maxPoints = 240): SignalPoint[] {
  if (input.length <= maxPoints) return [...input];
  const step = input.length / maxPoints;
  const output: SignalPoint[] = [];
  for (let index = 0; output.length < maxPoints && index < input.length; index += step) {
    const point = input[Math.floor(index)];
    if (point) output.push(point);
  }
  const last = input[input.length - 1];
  if (last && output[output.length - 1]?.x !== last.x) output.push(last);
  return output;
}

function percentile(sortedValues: number[], fraction: number): number {
  if (sortedValues.length === 0) return 0;
  const position = (sortedValues.length - 1) * fraction;
  const lower = sortedValues[Math.floor(position)] ?? 0;
  const upper = sortedValues[Math.ceil(position)] ?? lower;
  const weight = position - Math.floor(position);
  return lower * (1 - weight) + upper * weight;
}

export function detrendPpgSignalForDisplay(
  input: SignalPoint[],
  { maxPoints = MAX_SIGNAL_POINTS, baselineWindowSeconds = 1.6, targetAmplitude = 3.8 } = {},
): SignalPoint[] {
  if (input.length === 0) return [];
  const sorted = [...input].sort((a, b) => a.x - b.x);
  const sampled = downsampleSpots(sorted, maxPoints);
  const firstX = sampled[0]?.x ?? 0;
  if (sampled.length < 3) return sampled.map((point) => ({ x: point.x - firstX, y: 0 }));

  const duration = Math.abs((sampled[sampled.length - 1]?.x ?? firstX) - firstX);
  const samplesPerSecond = duration <= 0 ? 0 : (sampled.length - 1) / duration;
  const baselineRadius =
    samplesPerSecond <= 0 ? 6 : Math.round((samplesPerSecond * baselineWindowSeconds) / 2);
  const radius = Math.min(Math.max(baselineRadius, 3), Math.max(3, Math.floor(sampled.length / 4)));

  const detrended = sampled.map((point, index) => {
    const start = Math.max(0, index - radius);
    const end = Math.min(sampled.length - 1, index + radius);
    let sum = 0;
    for (let cursor = start; cursor <= end; cursor += 1) sum += sampled[cursor]?.y ?? 0;
    const baseline = sum / (end - start + 1);
    return { x: point.x - firstX, y: point.y - baseline };
  });

  const absValues = detrended
    .map((point) => Math.abs(point.y))
    .filter(Number.isFinite)
    .sort((a, b) => a - b);
  const robustAmplitude = percentile(absValues, 0.95);
  if (robustAmplitude <= 0.0001) return detrended.map((point) => ({ x: point.x, y: 0 }));
  return detrended.map((point) => ({ x: point.x, y: (point.y / robustAmplitude) * targetAmplitude }));
}

function localMin(points: SignalPoint[], start: number, end: number): number {
  let min = Infinity;
  for (let index = start; index <= end; index += 1) {
    const y = points[index]?.y;
    if (y !== undefined && y < min) min = y;
  }
  return min === Infinity ? 0 : min;
}

export function detectSystolicPeaks(
  points: SignalPoint[],
  { minSeparation = 6, minProminence = 0.35 } = {},
): number[] {
  if (points.length < 3) return [];
  const indexes: number[] = [];
  let lastAccepted = -minSeparation;

  for (let index = 1; index < points.length - 1; index += 1) {
    const prev = points[index - 1]?.y ?? 0;
    const current = points[index]?.y ?? 0;
    const next = points[index + 1]?.y ?? 0;
    if (!(current > prev && current >= next)) continue;

    const leftMin = localMin(points, Math.max(0, index - 10), index);
    const rightMin = localMin(points, index, Math.min(points.length - 1, index + 10));
    if (current - Math.max(leftMin, rightMin) < minProminence) continue;

    if (index - lastAccepted < minSeparation) {
      // Si está muy cerca, se queda el más alto.
      const lastIndex = indexes[indexes.length - 1];
      if (lastIndex !== undefined && current > (points[lastIndex]?.y ?? 0)) {
        indexes[indexes.length - 1] = index;
        lastAccepted = index;
      }
      continue;
    }
    indexes.push(index);
    lastAccepted = index;
  }
  return indexes;
}

/** Muestras crudas → señal para la gráfica (detrend a 260 puntos y picos sistólicos). */
export function buildDisplaySignal(samples: RawPpgSample[]): PpgSignal {
  const points = detrendPpgSignalForDisplay(samplesToPoints(samples));
  return {
    times: points.map((point) => point.x),
    values: points.map((point) => point.y),
    peakIndexes: detectSystolicPeaks(points),
  };
}
