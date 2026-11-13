import { useEffect, useRef, useState } from 'react';
import { Navigate } from 'react-router-dom';

import { useAuth } from '@/shared/auth/use-auth';
import { getWeekGroupLabel } from '@/shared/domain/dates';
import type { HistoryEntry } from '@/shared/domain/types';
import { AppHeader } from '@/shared/ui/layout/AppHeader';

import { HistoryEntryDetail } from '../components/HistoryEntryDetail';
import { HistoryEntryRow } from '../components/HistoryEntryRow';
import { PpgReferenceCard } from '../components/PpgReferenceCard';
import { useHistoryEntries } from '../use-history-entries';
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
  const state = useHistoryEntries();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const detailRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.title = 'Historial · Auricular Sense';
  }, []);

  function renderContent() {
    if (state.status === 'loading') {
      return (
        <p className="history-message" role="status">
          Cargando capturas…
        </p>
      );
    }
    if (state.status === 'error') {
      return (
        <p className="history-message" role="alert">
          No fue posible cargar el historial. Intenta de nuevo en unos minutos.
        </p>
      );
    }
    const selected =
      state.entries.find((entry) => entry.id === selectedId) ?? state.entries[0];
    if (!selected) {
      return <p className="history-message">Aún no tienes capturas guardadas.</p>;
    }

    function handleSelect(id: number) {
      setSelectedId(id);
      // En móvil el detalle queda encima de la lista.
      detailRef.current?.scrollIntoView({ block: 'nearest' });
    }

    function handleDelete(id: number) {
      if (state.status === 'ready' && window.confirm('¿Eliminar esta captura del historial?')) {
        state.removeEntry(id);
      }
    }

    return (
      <div className="history-layout">
        <section className="history-list" aria-label="Capturas guardadas">
          <h2 className="history-list__title">Capturas anteriores</h2>
          {groupByWeek(state.entries).map((group) => (
            <div key={group.label} className="history-group">
              <h3 className="history-group__label">{group.label}</h3>
              <ul className="history-rows">
                {group.entries.map((entry) => (
                  <HistoryEntryRow
                    key={entry.id}
                    entry={entry}
                    selected={entry.id === selected.id}
                    onSelect={handleSelect}
                  />
                ))}
              </ul>
            </div>
          ))}
          {state.hasMore && (
            <button type="button" className="history-load-more" onClick={state.loadMore}>
              Cargar más
            </button>
          )}
        </section>
        <div className="history-main" ref={detailRef}>
          <HistoryEntryDetail entry={selected} onDelete={handleDelete} />
          <PpgReferenceCard />
        </div>
      </div>
    );
  }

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
