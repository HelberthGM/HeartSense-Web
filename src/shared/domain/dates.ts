const LOCALE = 'es';
const DAY_MS = 24 * 60 * 60 * 1000;

// El backend envía fechas en UTC, a veces sin zona (paridad: _parseBackendUtcDate).
export function parseUtcDate(value: string): Date {
  const hasZone = /(z|[+-]\d{2}:?\d{2})$/i.test(value);
  return new Date(hasZone ? value : `${value}Z`);
}

function format(value: string, options: Intl.DateTimeFormatOptions, timeZone?: string): string {
  return new Intl.DateTimeFormat(LOCALE, { ...options, timeZone })
    .format(parseUtcDate(value))
    .replace('.', '');
}

export function formatShortDate(value: string, timeZone?: string): string {
  return format(value, { day: 'numeric', month: 'short' }, timeZone);
}

export function formatTime(value: string, timeZone?: string): string {
  return format(value, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }, timeZone);
}

export function formatLongDateTime(value: string, timeZone?: string): string {
  const date = format(value, { day: 'numeric', month: 'short', year: 'numeric' }, timeZone);
  return `${date} · ${formatTime(value, timeZone)}`;
}

function startOfWeek(date: Date): number {
  const daysSinceMonday = (date.getDay() + 6) % 7;
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() - daysSinceMonday).getTime();
}

export function getWeekGroupLabel(value: string, now: Date = new Date()): string {
  const weeksAgo = Math.round(
    (startOfWeek(now) - startOfWeek(parseUtcDate(value))) / (7 * DAY_MS),
  );
  if (weeksAgo <= 0) return 'Esta semana';
  if (weeksAgo === 1) return 'Semana pasada';
  return 'Anteriores';
}
