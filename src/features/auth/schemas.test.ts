import { describe, expect, it } from 'vitest';

import { fieldErrors, loginSchema, registerSchema } from './schemas';

describe('esquemas del formulario de auth', () => {
  it('acepta un login válido y normaliza el correo', () => {
    const result = loginSchema.safeParse({ email: '  paciente@example.com ', password: 'secreta' });

    expect(result.success).toBe(true);
    expect(result.data?.email).toBe('paciente@example.com');
  });

  it('rechaza un correo mal formado y una contraseña vacía', () => {
    const result = loginSchema.safeParse({ email: 'no-es-correo', password: '' });

    expect(result.success).toBe(false);
    if (!result.success) {
      const errors = fieldErrors(result.error);
      expect(errors.email).toMatch(/correo válido/i);
      expect(errors.password).toMatch(/contraseña/i);
    }
  });

  it('convierte peso, altura e id de ciudad a números', () => {
    const result = registerSchema.safeParse({
      first_name: 'Ana',
      last_name: 'Pérez',
      birth_date: '1995-01-01',
      weight_kg: '70.5',
      height_cm: '168',
      id_city: '1',
      email: 'ana@example.com',
      password: 'unaClaveSegura',
    });

    expect(result.success).toBe(true);
    expect(result.data).toMatchObject({ weight_kg: 70.5, height_cm: 168, id_city: 1 });
  });

  it('exige ciudad y una fecha de nacimiento que no esté en el futuro', () => {
    const result = registerSchema.safeParse({
      first_name: 'Ana',
      last_name: 'Pérez',
      birth_date: '2999-01-01',
      weight_kg: '70',
      height_cm: '168',
      id_city: '',
      email: 'ana@example.com',
      password: 'unaClaveSegura',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const errors = fieldErrors(result.error);
      expect(errors.birth_date).toMatch(/posterior a hoy/i);
      expect(errors.id_city).toMatch(/ciudad/i);
    }
  });

  it('exige más de 8 caracteres en la contraseña', () => {
    const base = {
      first_name: 'Ana',
      last_name: 'Pérez',
      birth_date: '1995-01-01',
      weight_kg: '70',
      height_cm: '168',
      id_city: '1',
      email: 'ana@example.com',
    };

    expect(registerSchema.safeParse({ ...base, password: '12345678' }).success).toBe(false);
    expect(registerSchema.safeParse({ ...base, password: '123456789' }).success).toBe(true);
  });
});
