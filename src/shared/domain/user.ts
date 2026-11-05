// Lógica pura sobre los datos del usuario: sin React, sin red y sin navegador (IMPORTS.md §2).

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

/** Sufijo de zona horaria: `Z` o `±HH:MM` / `±HHMM` al final de la cadena. */
const HAS_TIME_ZONE = /(Z|[+-]\d{2}:?\d{2})$/i;

/**
 * Convierte una fecha y hora del backend en `Date`.
 * Si la cadena no trae zona horaria, se interpreta en UTC (SPEC.md §9, regla 7).
 * Devuelve `null` si la cadena no es una fecha válida.
 */
export function parseUtcDateTime(value: string): Date | null {
  const text = value.trim();
  if (!text) return null;
  const date = new Date(HAS_TIME_ZONE.test(text) ? text : `${text}Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Texto «Miembro desde octubre de 2026» a partir de `created_at`.
 * Se muestra en la zona horaria local, salvo que se indique otra (los tests usan UTC).
 * Devuelve `null` si la fecha no es válida, para que la interfaz no muestre la línea.
 */
export function memberSince(createdAt: string, timeZone?: string): string | null {
  const date = parseUtcDateTime(createdAt);
  if (!date) return null;
  const monthYear = new Intl.DateTimeFormat('es-CO', {
    month: 'long',
    year: 'numeric',
    timeZone,
  }).format(date);
  return `Miembro desde ${monthYear}`;
}
