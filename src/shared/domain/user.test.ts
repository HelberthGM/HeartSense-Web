import { describe, expect, it } from 'vitest';

import { ageInYears, formatBirthDate, fullName, initials, memberSince } from './user';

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

describe('memberSince', () => {
  it('muestra el día, el mes y el año de alta (Figma: «Miembro desde el 9 oct 2026»)', () => {
    expect(memberSince('2026-10-09T15:00:00+00:00', 'UTC')).toBe('Miembro desde el 9 oct 2026');
  });

  it('sin zona horaria interpreta la fecha en UTC', () => {
    expect(memberSince('2026-11-01T02:00:00', 'America/Bogota')).toBe('Miembro desde el 31 oct 2026');
  });

  it('devuelve null si la fecha no es válida', () => {
    expect(memberSince('', 'UTC')).toBeNull();
    expect(memberSince('no es fecha', 'UTC')).toBeNull();
  });
});

describe('formatBirthDate y ageInYears', () => {
  it('formatea la fecha de nacimiento sin cambiarla de zona horaria', () => {
    expect(formatBirthDate('2000-01-31')).toBe('31 ene 2000');
    expect(formatBirthDate('')).toBeNull();
  });

  it('cuenta los años cumplidos', () => {
    expect(ageInYears('2000-01-31', new Date(2026, 0, 30))).toBe(25);
    expect(ageInYears('2000-01-31', new Date(2026, 0, 31))).toBe(26);
    expect(ageInYears('mal', new Date())).toBeNull();
  });
});
