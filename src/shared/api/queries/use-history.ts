// Hooks sobre la caché de /history/ (../history-store.ts). Los usan historial, en vivo y reportes.
import { useEffect, useSyncExternalStore } from 'react';

import type { HistoryEntry } from '@/shared/domain/types';

import {
  getHistoryState,
  loadEntrySignal,
  loadHistory,
  subscribeHistory,
  type HistoryState,
  type SignalStatus,
} from '../history-store';

/** Estado completo de la caché, sin pedir nada. */
export function useHistoryState(): HistoryState {
  return useSyncExternalStore(subscribeHistory, getHistoryState, getHistoryState);
}

/** Estado de la caché; pide la primera página si todavía no se ha cargado. */
export function useHistory(): HistoryState {
  const state = useHistoryState();
  useEffect(() => {
    void loadHistory();
  }, []);
  return state;
}

/** Una entrada ya guardada en la caché (por ejemplo, para el reporte). */
export function useHistoryEntry(id: number | null): HistoryEntry | null {
  const { entries } = useHistoryState();
  if (id === null) return null;
  return entries.find((entry) => entry.id === id) ?? null;
}

/** Pide las muestras de la entrada si aún no las tiene. Devuelve el estado de esa carga. */
export function useEntrySignal(entry: HistoryEntry | null | undefined): SignalStatus | 'ready' | 'idle' {
  const { signalStatus } = useHistoryState();
  const id = entry?.id;
  const needsSignal = entry !== null && entry !== undefined && entry.signal === null;
  const status = id === undefined ? undefined : signalStatus[id];

  useEffect(() => {
    if (id !== undefined && needsSignal && status === undefined) void loadEntrySignal(id);
  }, [id, needsSignal, status]);

  if (!entry) return 'idle';
  if (entry.signal) return 'ready';
  return status ?? 'loading';
}
