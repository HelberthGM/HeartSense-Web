const LOCALE = 'es';
const DAY_MS = 24 * 60 * 60 * 1000;

const HAS_TIME_ZONE = /(z|[+-]\d{2}:?\d{2})$/i;

// El backend envía fechas en UTC, a veces sin zona (paridad: _parseBackendUtcDate).
export function parseUtcDate(value: string): Date {
  const text = value.trim();
  return new Date(HAS_TIME_ZONE.test(text) ? text : `${text}Z`);
}

/** Como `parseUtcDate`, pero devuelve `null` si la cadena está vacía o no es una fecha. */
export function parseUtcDateOrNull(value: string | null | undefined): Date | null {
  if (!value?.trim()) return null;
  const date = parseUtcDate(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function dayKey(date: Date, timeZone?: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
}

/** «9 oct 2026». */
export function formatDayMonthYear(value: string, timeZone?: string): string {
  return format(value, { day: 'numeric', month: 'short', year: 'numeric' }, timeZone);
}

/** «hoy 17:23» o «9 oct 17:23». */
export function formatCaptureMoment(value: string, now: Date = new Date(), timeZone?: string): string {
  const time = formatTime(value, timeZone);
  if (dayKey(parseUtcDate(value), timeZone) === dayKey(now, timeZone)) return `hoy ${time}`;
  return `${formatShortDate(value, timeZone)} ${time}`;
}

/** ¿La fecha cae en el mismo mes local que `now`? */
export function isSameMonth(value: string, now: Date = new Date(), timeZone?: string): boolean {
  return dayKey(parseUtcDate(value), timeZone).slice(0, 7) === dayKey(now, timeZone).slice(0, 7);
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
