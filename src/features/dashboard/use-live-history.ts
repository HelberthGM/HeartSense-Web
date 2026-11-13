import { useCallback, useEffect, useRef, useState } from 'react';

import { loadHistorySince, refreshLatestHistory } from '@/shared/api/history-store';
import { useHistoryState } from '@/shared/api/queries/use-history';
import { env } from '@/shared/config/env';
import type { HistoryEntry } from '@/shared/domain/types';
import { notify } from '@/shared/lib/notifications';
import { isPageVisible, onPageVisible } from '@/shared/lib/page-visibility';

function startOfMonth(now: Date): Date {
  return new Date(now.getFullYear(), now.getMonth(), 1);
}

function hasAf(entry: HistoryEntry): boolean {
  return entry.alertCount > 0 || entry.afDetected === true;
}

/**
 * Panel «En vivo» (SPEC §10): carga el mes en curso para el resumen y después consulta
 * GET /history/?limit=10&include_samples=false cada `env.pollIntervalMs`, solo con la pestaña
 * visible. Al volver a la pestaña consulta una vez. Si llega una ventana nueva con FA,
 * lanza una notificación del navegador (si el usuario dio permiso).
 */
export function useLiveHistory() {
  const history = useHistoryState();
  const [refreshing, setRefreshing] = useState(false);
  const [pollError, setPollError] = useState<string | null>(null);
  const inFlight = useRef(false);
  const ready = useRef(false);

  const poll = useCallback(async () => {
    if (inFlight.current || !ready.current) return;
    inFlight.current = true;
    setRefreshing(true);
    const { newEntries, error } = await refreshLatestHistory();
    inFlight.current = false;
    setRefreshing(false);
    setPollError(error);
    const withAf = newEntries.filter(hasAf);
    if (withAf.length > 0) {
      notify(
        'Posible fibrilación auricular',
        'Una captura nueva detectó un ritmo compatible con FA. Revísala en Auricular Sense.',
      );
    }
  }, []);

  const loadMonth = useCallback(async () => {
    await loadHistorySince(startOfMonth(new Date()));
    ready.current = true;
  }, []);

  useEffect(() => {
    void loadMonth();

    const timer = window.setInterval(() => {
      if (isPageVisible()) void poll();
    }, env.pollIntervalMs);
    const stopVisible = onPageVisible(() => void poll());

    return () => {
      window.clearInterval(timer);
      stopVisible();
    };
  }, [loadMonth, poll]);

  /** Botón «Actualizar»: consulta ya; si la primera carga falló, la reintenta. */
  const refresh = useCallback(() => {
    if (history.status === 'error') void loadMonth();
    else void poll();
  }, [history.status, loadMonth, poll]);

  return { history, refreshing, pollError, refresh };
}
