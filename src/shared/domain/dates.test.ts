import { describe, expect, it } from 'vitest';

import {
  formatLongDateTime,
  formatShortDate,
  formatTime,
  getWeekGroupLabel,
  parseUtcDate,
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
