import { describe, expect, it } from 'vitest';

import {
  formatCaptureMoment,
  formatDayMonthYear,
  formatLongDateTime,
  formatShortDate,
  formatTime,
  getWeekGroupLabel,
  isSameMonth,
  parseUtcDate,
  parseUtcDateOrNull,
} from './dates';

const BOGOTA = 'America/Bogota';

describe('parseUtcDate', () => {
  it('interpreta en UTC una fecha sin zona', () => {
    expect(parseUtcDate('2026-10-23T22:23:00').toISOString()).toBe('2026-10-23T22:23:00.000Z');
  });

  it('respeta la zona si viene indicada', () => {
    expect(parseUtcDate('2026-10-23T17:23:00-05:00').toISOString()).toBe(
      '2026-10-23T22:23:00.000Z',
    );
  });
});

describe('formatos de fecha', () => {
  const value = '2026-10-23T22:23:00Z';

  it('muestra la hora local', () => {
    expect(formatTime(value, BOGOTA)).toBe('17:23');
    expect(formatShortDate(value, BOGOTA)).toBe('23 oct');
    expect(formatLongDateTime(value, BOGOTA)).toBe('23 oct 2026 · 17:23');
  });
});

describe('getWeekGroupLabel', () => {
  const now = new Date(2026, 9, 30, 12);

  it('agrupa por semana, empezando el lunes', () => {
    expect(getWeekGroupLabel(new Date(2026, 9, 26, 12).toISOString(), now)).toBe('Esta semana');
    expect(getWeekGroupLabel(new Date(2026, 9, 25, 12).toISOString(), now)).toBe('Semana pasada');
    expect(getWeekGroupLabel(new Date(2026, 9, 14, 12).toISOString(), now)).toBe('Anteriores');
  });
});

describe('fechas del dashboard y del perfil', () => {
  it('parseUtcDateOrNull devuelve null con cadenas vacías o inválidas', () => {
    expect(parseUtcDateOrNull('')).toBeNull();
    expect(parseUtcDateOrNull('x')).toBeNull();
    expect(parseUtcDateOrNull('2026-10-20T14:00:00')?.toISOString()).toBe('2026-10-20T14:00:00.000Z');
  });

  it('formatCaptureMoment dice «hoy» si la captura es del mismo día', () => {
    const now = new Date('2026-10-20T20:00:00Z');
    expect(formatCaptureMoment('2026-10-20T17:23:00Z', now, 'UTC')).toBe('hoy 17:23');
    expect(formatCaptureMoment('2026-10-19T17:23:00Z', now, 'UTC')).toBe('19 oct 17:23');
  });

  it('isSameMonth compara el mes en la zona horaria indicada', () => {
    const now = new Date('2026-10-15T12:00:00Z');
    expect(isSameMonth('2026-10-01T03:00:00Z', now, 'UTC')).toBe(true);
    // 1-oct 03:00 UTC aún es 30-sep en Bogotá.
    expect(isSameMonth('2026-10-01T03:00:00Z', now, 'America/Bogota')).toBe(false);
  });

  it('formatDayMonthYear', () => {
    expect(formatDayMonthYear('2026-10-09T15:00:00Z', 'UTC')).toBe('9 oct 2026');
  });
});
