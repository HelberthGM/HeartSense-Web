import { useState } from 'react';

import type { HistoryEntry } from '@/shared/domain/types';

import { MOCK_HISTORY_ENTRIES } from './mock-history';

// Al conectar la API:
// import { crudApi } from '@/shared/api/clients';

const PAGE_SIZE = 4;

export type HistoryEntriesState =
  | { status: 'loading' }
  | { status: 'error' }
  | {
      status: 'ready';
      entries: HistoryEntry[];
      hasMore: boolean;
      loadMore: () => void;
      removeEntry: (id: number) => void;
    };

export function useHistoryEntries(): HistoryEntriesState {
  const [allEntries, setAllEntries] = useState(MOCK_HISTORY_ENTRIES);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // Lista paginada. La conversión a HistoryEntry se hará en shared/api/ o shared/domain/:
  // const { data, error } = await crudApi.GET('/history/', {
  //   params: { query: { limit: PAGE_SIZE, offset, include_samples: false } },
  // });

  // Señal de la entrada seleccionada (include_samples: true solo para el detalle).
  // MS-CRUD no filtra /history/ por sesión; la alternativa puntual es:
  // const { data, error } = await crudApi.GET('/ppg_samples/session/{id_session}', {
  //   params: { path: { id_session: id } },
  // });

  function loadMore() {
    setVisibleCount((count) => count + PAGE_SIZE);
  }

  function removeEntry(id: number) {
    // const { error } = await crudApi.DELETE('/monitoring_sessions/{id_session}', {
    //   params: { path: { id_session: id } },
    // });
    setAllEntries((entries) => entries.filter((entry) => entry.id !== id));
  }

  return {
    status: 'ready',
    entries: allEntries.slice(0, visibleCount),
    hasMore: visibleCount < allEntries.length,
    loadMore,
    removeEntry,
  };
}
