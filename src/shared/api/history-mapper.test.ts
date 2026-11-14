import { describe, expect, it } from 'vitest';

import { historyFixture, historySessionsWithSamples } from '@/test/fixtures/history';

import { toHistoryEntry } from './history-mapper';

const byId = (id: number) => {
  const session = historySessionsWithSamples.find((candidate) => candidate.id_session === id);
  if (!session) throw new Error(`falta la sesión ${id}`);
  return session;
};

describe('toHistoryEntry', () => {
  it('convierte las métricas, el reloj y la fecha (paridad con _sessionFromJson)', () => {
    const entry = toHistoryEntry(byId(102));
    expect(entry).toMatchObject({
      id: 102,
      capturedAt: '2026-10-20T14:00:02.000Z',
      wearableId: 7,
      deviceName: 'Samsung Galaxy Watch 4',
      bpm: 74,
      spo2: 97,
      afDetected: false,
      tachycardiaDetected: false,
      hasAfInference: true,
      alertCount: 0,
    });
    expect(entry.hrvMs).toBeCloseTo(42);
  });

  it('interpreta en UTC un created_at sin zona y cuenta las alertas', () => {
    const entry = toHistoryEntry(byId(103));
    expect(entry.capturedAt).toBe('2026-10-12T09:30:00.000Z');
    expect(entry.alertCount).toBe(1);
    expect(entry.afDetected).toBe(true);
    expect(entry.hrvMs).toBe(61);
  });

  it('sin reloj usa el nombre genérico de la app', () => {
    expect(toHistoryEntry(byId(101)).deviceName).toBe('Dispositivo sincronizado');
  });

  it('con include_samples=false deja la señal y la duración pendientes', () => {
    const entry = toHistoryEntry(historyFixture[0]!);
    expect(entry.signal).toBeNull();
    expect(entry.durationSeconds).toBeNull();
  });

  it('con muestras arma la señal y la duración', () => {
    const entry = toHistoryEntry(byId(104));
    expect(entry.durationSeconds).toBeCloseTo(9.96);
    expect(entry.signal?.values.length).toBeGreaterThan(100);
    expect(entry.signal?.peakIndexes.length).toBeGreaterThan(5);
  });

  it('sin created_at usa date_time', () => {
    const entry = toHistoryEntry({ ...byId(104), created_at: '', date_time: '2026-10-05T00:00:00' });
    expect(entry.capturedAt).toBe('2026-10-05T00:00:00.000Z');
  });
});
