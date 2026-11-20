// Caché en memoria de GET /history/, compartida por historial, en vivo y reportes.
// Las features leen las entradas ya convertidas; nadie copia la respuesta cruda a su estado.
// Se vacía al cerrar sesión (la memoria no sobrevive a la pestaña: igual que el access token).
import { parseUtcDate } from '@/shared/domain/dates';
import { DEFAULT_WINDOW_SECONDS } from '@/shared/domain/ppg-signal';
import type { HistoryEntry } from '@/shared/domain/types';

import { crudApi } from './clients';
import { apiErrorMessage } from './errors';
import { toHistoryEntry, type HistorySession } from './history-mapper';

export const HISTORY_PAGE_SIZE = 20;
/** Polling del panel en vivo (SPEC §10): pocas sesiones y sin muestras. */
export const LIVE_PAGE_SIZE = 10;
/** Páginas más grandes solo para completar el mes del resumen. */
const BACKFILL_PAGE_SIZE = 100;

export type HistoryStatus = 'idle' | 'loading' | 'ready' | 'error';
export type SignalStatus = 'loading' | 'error';

export interface HistoryState {
  status: HistoryStatus;
  /** De la más reciente a la más antigua. */
  entries: HistoryEntry[];
  hasMore: boolean;
  loadingMore: boolean;
  errorMessage: string | null;
  signalStatus: Readonly<Record<number, SignalStatus>>;
}

const INITIAL_STATE: HistoryState = {
  status: 'idle',
  entries: [],
  hasMore: false,
  loadingMore: false,
  errorMessage: null,
  signalStatus: {},
};

let state: HistoryState = INITIAL_STATE;
// Cambia al reiniciar el store: una respuesta que llega después de cerrar sesión se descarta.
let generation = 0;
let firstPage: Promise<void> | null = null;
let nextPage: Promise<string | null> | null = null;
const listeners = new Set<() => void>();

export function getHistoryState(): HistoryState {
  return state;
}

export function subscribeHistory(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function setState(patch: Partial<HistoryState>) {
  state = { ...state, ...patch };
  for (const listener of listeners) listener();
}

const timeOf = (entry: HistoryEntry) => parseUtcDate(entry.capturedAt).getTime();

/** Une entradas nuevas con las guardadas sin perder la señal que ya se había cargado. */
function merge(current: HistoryEntry[], incoming: HistoryEntry[]): HistoryEntry[] {
  const byId = new Map(current.map((entry) => [entry.id, entry]));
  for (const entry of incoming) {
    const previous = byId.get(entry.id);
    byId.set(
      entry.id,
      previous && entry.signal === null
        ? { ...entry, signal: previous.signal, durationSeconds: previous.durationSeconds }
        : entry,
    );
  }
  return [...byId.values()].sort((a, b) => timeOf(b) - timeOf(a));
}

type PageResult = { ok: true; sessions: HistorySession[] } | { ok: false; message: string };

async function fetchPage(limit: number, offset: number, includeSamples: boolean): Promise<PageResult> {
  try {
    const { data, error } = await crudApi.GET('/history/', {
      params: { query: { limit, offset, include_samples: includeSamples } },
    });
    if (error || !data) return { ok: false, message: apiErrorMessage(error) };
    return { ok: true, sessions: data };
  } catch (error) {
    return { ok: false, message: apiErrorMessage(error) };
  }
}

/** Primera página. Si ya se cargó (o se está cargando), no repite la petición. */
export function loadHistory(): Promise<void> {
  if (state.status === 'ready') return Promise.resolve();
  if (firstPage) return firstPage;
  const current = generation;
  setState({ status: 'loading', errorMessage: null });
  firstPage = fetchPage(HISTORY_PAGE_SIZE, 0, false).then((result) => {
    firstPage = null;
    if (current !== generation) return;
    if (!result.ok) {
      setState({ status: 'error', errorMessage: result.message });
      return;
    }
    setState({
      status: 'ready',
      entries: merge(state.entries, result.sessions.map(toHistoryEntry)),
      hasMore: result.sessions.length === HISTORY_PAGE_SIZE,
    });
  });
  return firstPage;
}

/**
 * Siguiente página con `offset`. Devuelve un mensaje de error o `null`.
 * Si ya hay una página en curso, devuelve esa misma promesa: así quien llama espera a la red
 * en lugar de recibir `null` al instante (eso causaba el bucle sin fin de `loadHistorySince`).
 */
export function loadMoreHistory(pageSize = HISTORY_PAGE_SIZE): Promise<string | null> {
  if (nextPage) return nextPage;
  if (state.status !== 'ready' || !state.hasMore) return Promise.resolve(null);
  const current = generation;
  setState({ loadingMore: true });
  const request = fetchPage(pageSize, state.entries.length, false).then((result) => {
    if (current !== generation) return null;
    nextPage = null;
    if (!result.ok) {
      setState({ loadingMore: false });
      return result.message;
    }
    setState({
      loadingMore: false,
      entries: merge(state.entries, result.sessions.map(toHistoryEntry)),
      hasMore: result.sessions.length === pageSize,
    });
    return null;
  });
  nextPage = request;
  return request;
}

/** Carga páginas hasta tener todas las sesiones desde `since` (para el resumen del mes). */
export async function loadHistorySince(since: Date): Promise<void> {
  await loadHistory();
  for (;;) {
    const oldest = state.entries[state.entries.length - 1];
    if (state.status !== 'ready' || !state.hasMore || !oldest || timeOf(oldest) < since.getTime()) return;
    const before = state.entries.length;
    const error = await loadMoreHistory(BACKFILL_PAGE_SIZE);
    // Sin sesiones nuevas (error, página repetida o generación nueva) no se insiste.
    if (error || state.entries.length <= before) return;
  }
}

/**
 * Consulta las sesiones más recientes (polling del panel en vivo) y las une a las guardadas.
 * Devuelve las que no se conocían. Si es la primera carga, no se consideran nuevas.
 */
export async function refreshLatestHistory(): Promise<{ newEntries: HistoryEntry[]; error: string | null }> {
  const wasReady = state.status === 'ready';
  const known = new Set(state.entries.map((entry) => entry.id));
  const current = generation;
  if (!wasReady) setState({ status: 'loading', errorMessage: null });
  const result = await fetchPage(LIVE_PAGE_SIZE, 0, false);
  if (current !== generation) return { newEntries: [], error: null };
  if (!result.ok) {
    if (!wasReady) setState({ status: 'error', errorMessage: result.message });
    return { newEntries: [], error: result.message };
  }
  const incoming = result.sessions.map(toHistoryEntry);
  setState({
    status: 'ready',
    errorMessage: null,
    entries: merge(state.entries, incoming),
    hasMore: wasReady ? state.hasMore : result.sessions.length === LIVE_PAGE_SIZE,
  });
  return {
    newEntries: wasReady ? incoming.filter((entry) => !known.has(entry.id)) : [],
    error: null,
  };
}

function setSignalStatus(id: number, status: SignalStatus | null) {
  const next = { ...state.signalStatus };
  if (status) next[id] = status;
  else delete next[id];
  setState({ signalStatus: next });
}

/**
 * Pide las muestras de una sesión. /history/ no filtra por sesión y /ppg_samples/* no está en
 * el cliente (SPEC §7), así que se pide la página que contiene la sesión según su posición
 * en la lista, con include_samples=true, y se busca por id.
 */
export async function loadEntrySignal(id: number): Promise<void> {
  const index = state.entries.findIndex((entry) => entry.id === id);
  const entry = state.entries[index];
  if (!entry || entry.signal || state.signalStatus[id] === 'loading') return;

  const current = generation;
  setSignalStatus(id, 'loading');
  // Una ventana pequeña alrededor de la posición: tolera que lleguen sesiones nuevas.
  const attempts: [number, number][] = [
    [3, Math.max(0, index - 1)],
    [20, Math.max(0, index - 10)],
  ];
  for (const [limit, offset] of attempts) {
    const result = await fetchPage(limit, offset, true);
    if (current !== generation) return;
    if (!result.ok) break;
    const session = result.sessions.find((candidate) => candidate.id_session === id);
    if (session) {
      const loaded = toHistoryEntry(session);
      const withSignal: HistoryEntry = loaded.signal
        ? loaded
        : {
            ...loaded,
            durationSeconds: DEFAULT_WINDOW_SECONDS,
            signal: { times: [], values: [], peakIndexes: [] },
          };
      setState({ entries: merge(state.entries, [withSignal]) });
      setSignalStatus(id, null);
      return;
    }
  }
  setSignalStatus(id, 'error');
}

/** DELETE /monitoring_sessions/{id}. Devuelve un mensaje de error o `null`. */
export async function deleteHistoryEntry(id: number): Promise<string | null> {
  try {
    const { error } = await crudApi.DELETE('/monitoring_sessions/{id_session}', {
      params: { path: { id_session: id } },
    });
    if (error) return apiErrorMessage(error);
  } catch (error) {
    return apiErrorMessage(error);
  }
  setState({ entries: state.entries.filter((entry) => entry.id !== id) });
  return null;
}

/** Vacía la caché (cierre de sesión o cambio de usuario). */
export function resetHistoryStore(): void {
  generation += 1;
  firstPage = null;
  nextPage = null;
  state = INITIAL_STATE;
  for (const listener of listeners) listener();
}
