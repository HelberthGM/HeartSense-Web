// Datos de ejemplo inventados, sin datos reales. Se eliminan al activar las peticiones.
import type { HistoryEntry, PpgSignal } from '@/shared/domain/types';

const SIGNAL_POINTS = 260;
const SIGNAL_SECONDS = 4;

function gaussian(t: number, center: number, width: number): number {
  return Math.exp(-((t - center) ** 2) / (2 * width ** 2));
}

// `jitter` varía la duración de cada latido para simular un ritmo irregular.
function buildSignal(bpm: number, jitter: number[] = [0]): PpgSignal {
  const beats: number[] = [];
  let time = 0.3;
  while (time < SIGNAL_SECONDS - 0.1) {
    beats.push(time);
    time += (60 / bpm) * (1 + (jitter[beats.length % jitter.length] ?? 0));
  }

  const samples = Array.from({ length: SIGNAL_POINTS }, (_, index) => {
    const t = (index / (SIGNAL_POINTS - 1)) * SIGNAL_SECONDS;
    return beats.reduce(
      (sum, beat) => sum + gaussian(t, beat, 0.055) + 0.42 * gaussian(t, beat + 0.22, 0.06),
      0,
    );
  });
  const peakIndexes = beats.map((beat) =>
    Math.round((beat / SIGNAL_SECONDS) * (SIGNAL_POINTS - 1)),
  );
  return { samples, peakIndexes };
}

export const MOCK_HISTORY_ENTRIES: HistoryEntry[] = [
  {
    id: 106,
    capturedAt: '2026-10-23T22:23:00Z',
    deviceName: 'Galaxy Watch',
    durationSeconds: 10,
    bpm: 73,
    hrvMs: 20,
    spo2: 97,
    afDetected: false,
    tachycardiaDetected: false,
    hasAfInference: true,
    signal: buildSignal(73),
  },
  {
    id: 105,
    capturedAt: '2026-10-23T14:41:00Z',
    deviceName: 'Galaxy Watch',
    durationSeconds: 10,
    bpm: 112,
    hrvMs: 58,
    spo2: 95,
    afDetected: true,
    tachycardiaDetected: true,
    hasAfInference: true,
    signal: buildSignal(112, [0, 0.35, -0.2, 0.15, -0.1]),
  },
  {
    id: 104,
    capturedAt: '2026-10-23T01:05:00Z',
    deviceName: 'PineTime',
    durationSeconds: 10,
    bpm: 104,
    hrvMs: 31,
    spo2: null,
    afDetected: false,
    tachycardiaDetected: true,
    hasAfInference: true,
    signal: buildSignal(104),
  },
  {
    id: 103,
    capturedAt: '2026-10-21T23:12:00Z',
    deviceName: 'PineTime',
    durationSeconds: 10,
    bpm: 70,
    hrvMs: 25,
    spo2: null,
    afDetected: null,
    tachycardiaDetected: false,
    hasAfInference: false,
    signal: buildSignal(70),
  },
  {
    id: 102,
    capturedAt: '2026-10-14T15:30:00Z',
    deviceName: 'Galaxy Watch',
    durationSeconds: 10,
    bpm: 68,
    hrvMs: 42,
    spo2: 98,
    afDetected: false,
    tachycardiaDetected: false,
    hasAfInference: true,
    signal: buildSignal(68),
  },
  {
    id: 101,
    capturedAt: '2026-10-12T13:10:00Z',
    deviceName: 'Galaxy Watch',
    durationSeconds: 10,
    bpm: 76,
    hrvMs: 35,
    spo2: 96,
    afDetected: false,
    tachycardiaDetected: false,
    hasAfInference: true,
    signal: buildSignal(76),
  },
];
