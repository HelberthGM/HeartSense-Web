import { describe, expect, it } from 'vitest';

import { parseEnv } from './env';

const ORIGIN = 'http://localhost:5173';

describe('parseEnv', () => {
  it('usa el proxy de Vite por defecto y lo vuelve absoluto', () => {
    expect(parseEnv({}, ORIGIN)).toEqual({
      authUrl: 'http://localhost:5173/api/auth',
      crudUrl: 'http://localhost:5173/api/crud',
      pollIntervalMs: 15_000,
    });
  });

  it('acepta las URLs de producción y quita la barra final', () => {
    const env = parseEnv(
      {
        VITE_AUTH_URL: 'https://heartsense-authentication.onrender.com/',
        VITE_CRUD_URL: 'https://ppg-monitoring-api-j9dr.onrender.com',
        VITE_POLL_INTERVAL_MS: '20000',
      },
      ORIGIN,
    );
    expect(env.authUrl).toBe('https://heartsense-authentication.onrender.com');
    expect(env.crudUrl).toBe('https://ppg-monitoring-api-j9dr.onrender.com');
    expect(env.pollIntervalMs).toBe(20_000);
  });

  it('rechaza un polling demasiado agresivo sobre /history', () => {
    expect(() => parseEnv({ VITE_POLL_INTERVAL_MS: '1000' }, ORIGIN)).toThrow(
      /VITE_POLL_INTERVAL_MS/,
    );
  });

  it('rechaza una URL vacía', () => {
    expect(() => parseEnv({ VITE_CRUD_URL: '  ' }, ORIGIN)).toThrow(/VITE_CRUD_URL/);
  });
});
