import { describe, expect, it } from 'vitest';

import { fullName, initials, memberSince, parseUtcDateTime } from './user';

describe('initials', () => {
  it('toma la primera letra del nombre y del apellido en mayúscula', () => {
    expect(initials('maría', 'gómez')).toBe('MG');
  });

  it('ignora espacios y conserva tildes y eñes', () => {
    expect(initials('  Ángela ', ' ñuñez')).toBe('ÁÑ');
  });

  it('con un solo dato devuelve una letra y sin datos una cadena vacía', () => {
    expect(initials('Devin', '')).toBe('D');
    expect(initials(' ', ' ')).toBe('');
  });
});

describe('fullName', () => {
  it('une nombre y apellido sin espacios sobrantes', () => {
    expect(fullName(' María ', ' Gómez ')).toBe('María Gómez');
    expect(fullName('María', '')).toBe('María');
  });
});

describe('parseUtcDateTime', () => {
  it('respeta la zona horaria cuando viene en la cadena', () => {
    expect(parseUtcDateTime('2026-10-04T10:00:00-05:00')?.toISOString()).toBe(
      '2026-10-04T15:00:00.000Z',
    );
    expect(parseUtcDateTime('2026-10-04T15:00:00+0000')?.toISOString()).toBe(
      '2026-10-04T15:00:00.000Z',
    );
  });

  it('interpreta en UTC una fecha sin zona horaria', () => {
    expect(parseUtcDateTime('2026-10-04T15:00:00')?.toISOString()).toBe(
      '2026-10-04T15:00:00.000Z',
    );
  });

  it('devuelve null con una cadena vacía o inválida', () => {
    expect(parseUtcDateTime('')).toBeNull();
    expect(parseUtcDateTime('no es fecha')).toBeNull();
  });
});

describe('memberSince', () => {
  it('muestra el mes y el año de creación de la cuenta', () => {
    expect(memberSince('2026-10-04T15:00:00+00:00', 'UTC')).toBe('Miembro desde octubre de 2026');
  });

  it('usa la zona horaria indicada: el 1-nov a las 02:00 UTC aún es octubre en Bogotá', () => {
    expect(memberSince('2026-11-01T02:00:00Z', 'America/Bogota')).toBe(
      'Miembro desde octubre de 2026',
    );
    expect(memberSince('2026-11-01T02:00:00Z', 'UTC')).toBe('Miembro desde noviembre de 2026');
  });

  it('devuelve null si la fecha no es válida', () => {
    expect(memberSince('', 'UTC')).toBeNull();
  });
});
