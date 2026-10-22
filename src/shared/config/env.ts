// Único lugar que lee import.meta.env (IMPORTS.md §7). Valida las variables VITE_* al arrancar.
import { z } from 'zod';

// Los valores por defecto apuntan al proxy de Vite (vite.config.ts), que se usa en
// desarrollo y en tests. El build de producción toma las URLs de Render de .env.production.
const envSchema = z.object({
  VITE_AUTH_URL: z.string().trim().min(1).default('/api/auth'),
  VITE_CRUD_URL: z.string().trim().min(1).default('/api/crud'),
  VITE_POLL_INTERVAL_MS: z.coerce.number().int().min(5_000).default(15_000),
});

export interface Env {
  /** URL base absoluta de MS-Auth, sin barra final. */
  authUrl: string;
  /** URL base absoluta de MS-CRUD, sin barra final. */
  crudUrl: string;
  /** Intervalo del polling de /history (F2). */
  pollIntervalMs: number;
}

// Una ruta relativa como "/api/auth" se resuelve contra el origen de la página, porque
// fetch() con un Request necesita una URL absoluta (también en Node, durante los tests).
function toBaseUrl(value: string, origin: string | undefined): string {
  const url = new URL(value, origin);
  return url.href.replace(/\/+$/, '');
}

export function parseEnv(raw: Record<string, unknown>, origin = globalThis.location?.origin): Env {
  const result = envSchema.safeParse(raw);
  if (!result.success) {
    const detail = result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Variables de entorno inválidas (${detail}). Revisa .env.example.`);
  }
  const { VITE_AUTH_URL, VITE_CRUD_URL, VITE_POLL_INTERVAL_MS } = result.data;
  return {
    authUrl: toBaseUrl(VITE_AUTH_URL, origin),
    crudUrl: toBaseUrl(VITE_CRUD_URL, origin),
    pollIntervalMs: VITE_POLL_INTERVAL_MS,
  };
}

export const env: Env = parseEnv(import.meta.env);
