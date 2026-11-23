import { useEffect, useRef, useState } from 'react';
import { Navigate } from 'react-router-dom';

import { deleteHistoryEntry, HISTORY_PAGE_SIZE, loadHistory, loadMoreHistory } from '@/shared/api/history-store';
import { useEntrySignal, useHistory } from '@/shared/api/queries/use-history';
import { useAuth } from '@/shared/auth/use-auth';
import { getWeekGroupLabel } from '@/shared/domain/dates';
import type { HistoryEntry } from '@/shared/domain/types';
import { useInfiniteScroll } from '@/shared/lib/use-infinite-scroll';
import { AppHeader } from '@/shared/ui/layout/AppHeader';

import { HistoryEntryDetail } from '../components/HistoryEntryDetail';
import { HistoryEntryRow } from '../components/HistoryEntryRow';
import { PpgReferenceCard } from '../components/PpgReferenceCard';
import '../history.css';

interface EntryGroup {
  label: string;
  entries: HistoryEntry[];
}

function groupByWeek(entries: HistoryEntry[]): EntryGroup[] {
  const groups: EntryGroup[] = [];
  for (const entry of entries) {
    const label = getWeekGroupLabel(entry.capturedAt);
    const group = groups.find((candidate) => candidate.label === label);
    if (group) group.entries.push(entry);
    else groups.push({ label, entries: [entry] });
  }
  return groups;
}

export default function HistoryPage() {
  const { status, user, logout } = useAuth();
  const history = useHistory();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  // Scroll infinito: se muestran las entradas por tandas, primero las que ya están en la caché
  // (el panel en vivo puede haber cargado el mes entero) y después se piden más con `offset`.
  const [visibleCount, setVisibleCount] = useState(HISTORY_PAGE_SIZE);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const detailRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLElement>(null);

  const selected =
    history.entries.find((entry) => entry.id === selectedId) ?? history.entries[0] ?? null;
  const signalStatus = useEntrySignal(selected);
  const visibleEntries = history.entries.slice(0, visibleCount);
  const hasHidden = visibleCount < history.entries.length;
  const canShowMore = hasHidden || history.hasMore;

  async function showMore() {
    if (hasHidden) {
      setVisibleCount((count) => count + HISTORY_PAGE_SIZE);
      return;
    }
    if (!history.hasMore || history.loadingMore) return;
    setLoadMoreError(null);
    const error = await loadMoreHistory();
    if (error) setLoadMoreError(`No fue posible cargar más capturas. ${error}`);
    else setVisibleCount((count) => count + HISTORY_PAGE_SIZE);
  }

  const sentinelRef = useInfiniteScroll<HTMLDivElement>(() => void showMore(), {
    enabled: history.status === 'ready' && canShowMore && !history.loadingMore && !loadMoreError,
    rootRef: listRef,
    resetKey: visibleEntries.length,
  });

  useEffect(() => {
    document.title = 'Historial · Auricular Sense';
  }, []);

  if (status === 'loading') {
    return (
      <p className="history-status" role="status">
        Cargando tu sesión…
      </p>
    );
  }

  if (status !== 'authenticated' || !user) {
    return <Navigate to="/login" replace />;
  }

  function handleSelect(id: number) {
    setSelectedId(id);
    // En móvil el detalle queda encima de la lista.
    detailRef.current?.scrollIntoView({ block: 'nearest' });
  }

  async function handleDelete(id: number) {
    if (!window.confirm('¿Eliminar esta captura del historial?')) return;
    setDeleting(true);
    setActionError(null);
    const error = await deleteHistoryEntry(id);
    setDeleting(false);
    if (error) setActionError(`No fue posible eliminar la captura. ${error}`);
    else if (id === selectedId) setSelectedId(null);
  }

  function renderContent() {
    if (history.status === 'idle' || history.status === 'loading') {
      return (
        <p className="history-message" role="status">
          Cargando capturas… Si los servicios estaban dormidos, puede tardar hasta 2 minutos.
        </p>
      );
    }
    if (history.status === 'error') {
      return (
        <div className="history-message" role="alert">
          <p>No fue posible cargar el historial. {history.errorMessage}</p>
          <button type="button" className="history-load-more" onClick={() => void loadHistory()}>
            Reintentar
          </button>
        </div>
      );
    }

    return (
      <div className="history-layout">
        <section className="history-list" aria-label="Capturas guardadas" ref={listRef}>
          <h2 className="history-list__title">Capturas anteriores</h2>
          {history.entries.length === 0 ? (
            <p className="history-list__empty">Aún no tienes capturas guardadas.</p>
          ) : (
            groupByWeek(visibleEntries).map((group) => (
              <div key={group.label} className="history-group">
                <h3 className="history-group__label">{group.label}</h3>
                <ul className="history-rows">
                  {group.entries.map((entry) => (
                    <HistoryEntryRow
                      key={entry.id}
                      entry={entry}
                      selected={entry.id === selected?.id}
                      onSelect={handleSelect}
                    />
                  ))}
                </ul>
              </div>
            ))
          )}
          <div ref={sentinelRef} className="history-list__sentinel" aria-hidden="true" />
          {history.loadingMore && (
            <p className="history-list__end" role="status">
              Cargando más capturas…
            </p>
          )}
          {loadMoreError && (
            <div className="history-list__end" role="alert">
              <p>{loadMoreError}</p>
              <button type="button" className="history-load-more" onClick={() => void showMore()}>
                Reintentar
              </button>
            </div>
          )}
          {!canShowMore && history.entries.length > 0 && (
            <p className="history-list__end">No hay más capturas.</p>
          )}
        </section>
        <div className="history-main" ref={detailRef}>
          {actionError && (
            <p className="history-alert" role="alert">
              {actionError}
            </p>
          )}
          <HistoryEntryDetail
            entry={selected}
            signalStatus={signalStatus}
            deleting={deleting}
            onDelete={(id) => void handleDelete(id)}
          />
          <PpgReferenceCard />
        </div>
      </div>
    );
  }

  return (
    <main className="history-shell">
      <AppHeader active="history" onLogout={() => void logout()} />
      <div className="history-page">
        <header className="history-page__header">
          <h1>Historial</h1>
          <p>Tus capturas guardadas.</p>
        </header>
        {renderContent()}
      </div>
    </main>
  );
}
