import { delay, http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';

import { setTokens } from '@/shared/auth/token-store';
import { env } from '@/shared/config/env';
import { historySessionsWithSamples } from '@/test/fixtures/history';
import { TEST_ACCESS_TOKEN, TEST_REFRESH_TOKEN, historyHandler } from '@/test/msw/handlers';
import { server } from '@/test/msw/server';

import {
  deleteHistoryEntry,
  getHistoryState,
  loadEntrySignal,
  loadHistory,
  loadHistorySince,
  loadMoreHistory,
  refreshLatestHistory,
  resetHistoryStore,
} from './history-store';

const requests: URL[] = [];

/** `count` sesiones de octubre de 2026, de la más reciente a la más antigua (ids 1000…). */
function octoberSessions(count: number) {
  const [base] = historySessionsWithSamples;
  if (!base) throw new Error('fixture vacía');
  return Array.from({ length: count }, (_, index) => {
    const createdAt = new Date(Date.UTC(2026, 9, 31, 12) - index * 3_600_000).toISOString();
    return { ...base, id_session: 1000 + index, created_at: createdAt, updated_at: createdAt };
  });
}

beforeEach(() => {
  setTokens({ accessToken: TEST_ACCESS_TOKEN, refreshToken: TEST_REFRESH_TOKEN });
  requests.length = 0;
  server.events.removeAllListeners();
  server.events.on('request:start', ({ request }) => {
    const url = new URL(request.url);
    if (url.pathname.endsWith('/history/')) requests.push(url);
  });
});

describe('history-store', () => {
  it('carga la primera página sin muestras y no la repite', async () => {
    await loadHistory();
    await loadHistory();

    const state = getHistoryState();
    expect(state.status).toBe('ready');
    expect(state.entries.map((entry) => entry.id)).toEqual([101, 102, 103, 104]);
    expect(state.entries.every((entry) => entry.signal === null)).toBe(true);
    expect(requests).toHaveLength(1);
    expect(requests[0]?.searchParams.get('include_samples')).toBe('false');
  });

  it('pagina con offset', async () => {
    server.use(historyHandler(historySessionsWithSamples));
    await loadHistory();
    // Con 4 sesiones y páginas de 20 no hay más.
    expect(getHistoryState().hasMore).toBe(false);
    expect(await loadMoreHistory()).toBeNull();
    expect(requests).toHaveLength(1);
  });

  it('pide las muestras de una sola sesión y las guarda en la entrada', async () => {
    await loadHistory();
    await loadEntrySignal(103);

    const entry = getHistoryState().entries.find((candidate) => candidate.id === 103);
    expect(entry?.signal?.values.length).toBeGreaterThan(0);
    expect(entry?.durationSeconds).toBeCloseTo(9.96);
    const samplesRequest = requests.find((url) => url.searchParams.get('include_samples') === 'true');
    expect(samplesRequest?.searchParams.get('limit')).toBe('3');
  });

  it('el polling devuelve solo las sesiones nuevas', async () => {
    const [newest, ...rest] = historySessionsWithSamples;
    if (!newest) throw new Error('fixture vacía');
    server.use(historyHandler(rest));
    await loadHistory();

    server.use(historyHandler(historySessionsWithSamples));
    const { newEntries } = await refreshLatestHistory();

    expect(newEntries.map((entry) => entry.id)).toEqual([101]);
    expect(getHistoryState().entries).toHaveLength(4);
    expect(requests.at(-1)?.searchParams.get('limit')).toBe('10');
  });

  it('loadHistorySince no pide más páginas si ya cubre la fecha', async () => {
    await loadHistorySince(new Date('2026-10-01T00:00:00Z'));
    expect(requests).toHaveLength(1);
  });

  it('dos loadHistorySince a la vez con más de 20 sesiones del mes terminan y las cargan todas', async () => {
    // Regresión: con StrictMode el efecto de En vivo corre dos veces; la segunda llamada recibía
    // `null` al instante de loadMoreHistory y el bucle nunca cedía el hilo (pestaña congelada).
    // El retardo hace que la respuesta llegue en una macrotarea, como la red real: sin él, MSW
    // responde con microtareas y el bucle viejo terminaba por casualidad.
    const sessions = octoberSessions(52);
    server.use(
      http.get(`${env.crudUrl}/history/`, async ({ request }) => {
        await delay(20);
        const query = new URL(request.url).searchParams;
        const offset = Number(query.get('offset'));
        return HttpResponse.json(sessions.slice(offset, offset + Number(query.get('limit'))));
      }),
    );
    const since = new Date('2026-10-01T00:00:00Z');

    await Promise.all([loadHistorySince(since), loadHistorySince(since)]);

    const state = getHistoryState();
    expect(state.entries).toHaveLength(52);
    expect(state.loadingMore).toBe(false);
    // Primera página de 20 y una de relleno de 100 (offset 20); nada duplicado.
    expect(requests.map((url) => url.searchParams.get('offset'))).toEqual(['0', '20']);
  });

  it('dos loadMoreHistory a la vez comparten la misma petición', async () => {
    server.use(historyHandler(octoberSessions(30)));
    await loadHistory();

    const [first, second] = await Promise.all([loadMoreHistory(), loadMoreHistory()]);

    expect([first, second]).toEqual([null, null]);
    expect(getHistoryState().entries).toHaveLength(30);
    expect(requests).toHaveLength(2);
  });

  it('loadHistorySince se detiene si una página no trae sesiones nuevas', async () => {
    const sessions = octoberSessions(20);
    // El servidor ignora el offset y devuelve siempre las mismas 20 sesiones.
    server.use(http.get(`${env.crudUrl}/history/`, () => HttpResponse.json(sessions)));

    await loadHistorySince(new Date('2026-10-01T00:00:00Z'));

    expect(getHistoryState().entries).toHaveLength(20);
    expect(requests).toHaveLength(2);
  });

  it('borra con DELETE /monitoring_sessions/{id} y quita la entrada', async () => {
    await loadHistory();
    expect(await deleteHistoryEntry(102)).toBeNull();
    expect(getHistoryState().entries.map((entry) => entry.id)).not.toContain(102);
  });

  it('un error de red deja el estado en error con un mensaje en español', async () => {
    server.use(http.get(`${env.crudUrl}/history/`, () => HttpResponse.error()));
    await loadHistory();
    expect(getHistoryState().status).toBe('error');
    expect(getHistoryState().errorMessage).toMatch(/No se pudo conectar/);
  });

  it('resetHistoryStore vacía la caché', async () => {
    await loadHistory();
    resetHistoryStore();
    expect(getHistoryState()).toMatchObject({ status: 'idle', entries: [] });
  });
});
