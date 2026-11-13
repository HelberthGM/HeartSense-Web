// Se ejecuta antes de cada archivo de test (vite.config.ts → test.setupFiles).
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, beforeAll } from 'vitest';

import { resetHistoryStore } from '@/shared/api/history-store';

import { server } from './msw/server';

// Una petición sin handler hace fallar el test: ningún test debe salir a la red real.
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  server.resetHandlers();
  cleanup();
  sessionStorage.clear();
  // La caché de /history/ vive en el módulo: cada test empieza sin datos.
  resetHistoryStore();
});
afterAll(() => server.close());
