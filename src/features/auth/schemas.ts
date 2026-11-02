import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().min(1, 'Escribe tu correo.').email('Escribe un correo válido.'),
  password: z.string().min(1, 'Escribe tu contraseña.'),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

/** Fecha máxima permitida para la fecha de nacimiento: hoy en hora local (YYYY-MM-DD). */
export const MAX_BIRTH_DATE = (() => {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
})();

export const registerSchema = z.object({
  first_name: z.string().trim().min(2, 'Escribe tu nombre.'),
  last_name: z.string().trim().min(2, 'Escribe tus apellidos.'),
  birth_date: z
    .string()
    .min(1, 'Selecciona tu fecha de nacimiento.')
    .refine((value) => !Number.isNaN(Date.parse(value)), 'La fecha no es válida.')
    .refine((value) => value <= MAX_BIRTH_DATE, 'La fecha no puede ser posterior a hoy.'),
  weight_kg: z.coerce
    .number({ message: 'Escribe tu peso en kg.' })
    .positive('El peso debe ser mayor que 0.')
    .max(500, 'El peso no parece válido.'),
  height_cm: z.coerce
    .number({ message: 'Escribe tu altura en cm.' })
    .positive('La altura debe ser mayor que 0.')
    .max(300, 'La altura no parece válida.'),
  id_city: z.coerce.number({ message: 'Selecciona tu ciudad.' }).int().positive('Selecciona tu ciudad.'),
  email: z.string().trim().min(1, 'Escribe tu correo.').email('Escribe un correo válido.'),
  password: z.string().min(9, 'La contraseña debe tener más de 8 caracteres.'),
});

export type RegisterFormValues = z.input<typeof registerSchema>;
export type RegisterPayloadValues = z.output<typeof registerSchema>;

/** Convierte los issues de Zod en `{ campo: mensaje }` para pintarlos bajo cada input. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key === 'string' && !(key in result)) {
      result[key] = issue.message;
    }
  }
  return result;
}
