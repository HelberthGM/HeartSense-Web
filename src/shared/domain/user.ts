// Lógica pura sobre los datos del usuario: sin React, sin red y sin navegador (IMPORTS.md §2).
import { formatDayMonthYear, parseUtcDateOrNull } from './dates';

/**
 * Iniciales para el avatar: primera letra del nombre y del apellido, en mayúscula.
 * Con un solo dato usa ese; sin datos devuelve una cadena vacía.
 */
export function initials(firstName: string, lastName: string): string {
  const first = Array.from(firstName.trim())[0] ?? '';
  const last = Array.from(lastName.trim())[0] ?? '';
  return `${first}${last}`.toLocaleUpperCase('es');
}

/** Nombre completo sin espacios sobrantes. */
export function fullName(firstName: string, lastName: string): string {
  return [firstName, lastName]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(' ');
}

/**
 * Texto «Miembro desde el 9 oct 2026» (Figma `PaginaPerfil`) a partir de `created_at`.
 * Se muestra en la zona horaria local, salvo que se indique otra (los tests usan UTC).
 * Devuelve `null` si la fecha no es válida, para que la interfaz no muestre la línea.
 */
export function memberSince(createdAt: string, timeZone?: string): string | null {
  if (!parseUtcDateOrNull(createdAt)) return null;
  return `Miembro desde el ${formatDayMonthYear(createdAt, timeZone)}`;
}

interface CalendarDate {
  year: number;
  month: number;
  day: number;
}

// birth_date es una fecha sin hora ("2000-01-20"): no se convierte de zona horaria.
function parseCalendarDate(value: string): CalendarDate | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value.trim());
  if (!match) return null;
  const [, year, month, day] = match;
  return { year: Number(year), month: Number(month), day: Number(day) };
}

/** «20 ene 2000». */
export function formatBirthDate(birthDate: string): string | null {
  const date = parseCalendarDate(birthDate);
  if (!date) return null;
  const utc = new Date(Date.UTC(date.year, date.month - 1, date.day));
  return new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
    .format(utc)
    .replace('.', '');
}

/** Años cumplidos en `now` (fecha local). */
export function ageInYears(birthDate: string, now: Date = new Date()): number | null {
  const date = parseCalendarDate(birthDate);
  if (!date) return null;
  let age = now.getFullYear() - date.year;
  const month = now.getMonth() + 1;
  if (month < date.month || (month === date.month && now.getDate() < date.day)) age -= 1;
  return age >= 0 ? age : null;
}
