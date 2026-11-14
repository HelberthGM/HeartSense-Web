import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';

import { useEntrySignal } from '@/shared/api/queries/use-history';
import { useAuth } from '@/shared/auth/use-auth';
import { env } from '@/shared/config/env';
import { groupIntoCaptures, summarizeMonth } from '@/shared/domain/captures';
import { StatusPill } from '@/shared/ui/data/StatusPill';
import { AppHeader } from '@/shared/ui/layout/AppHeader';
import { RefreshIcon } from '@/shared/ui/icons';

import { FaNoticeCard } from '../components/FaNoticeCard';
import { InfoCards } from '../components/InfoCards';
import { LastCaptureCard } from '../components/LastCaptureCard';
import { MonthSummaryCard } from '../components/MonthSummaryCard';
import { useLiveHistory } from '../use-live-history';
import '../dashboard.css';

/** Reloj de la página: hace que «hoy» y «Medición en proceso» se recalculen solos. */
function useNow(intervalMs: number): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), intervalMs);
    return () => window.clearInterval(timer);
  }, [intervalMs]);
  return now;
}

/** Panel principal «En vivo» (Figma `PaginaPrincipal / Escritorio` y `/ Móvil`). */
export default function DashboardPage() {
  const { status, user, logout } = useAuth();
  const { history, refreshing, pollError, refresh } = useLiveHistory();
  const now = useNow(env.pollIntervalMs);
  const capture = groupIntoCaptures(history.entries)[0] ?? null;
  const signalStatus = useEntrySignal(capture?.latest);
  const seconds = Math.round(env.pollIntervalMs / 1000);

  useEffect(() => {
    document.title = 'En vivo · Auricular Sense';
  }, []);

  if (status === 'loading') {
    return (
      <p className="dashboard-status" role="status">
        Cargando tu sesión…
      </p>
    );
  }

  if (status !== 'authenticated' || !user) {
    return <Navigate to="/login" replace />;
  }

  const loading = history.status === 'idle' || history.status === 'loading';

  return (
    <main className="dashboard-page">
      <AppHeader active="live" onLogout={() => void logout()} />

      <div className="dashboard-content">
        <header className="dashboard-heading">
          <div>
            <h1>Tu Señal Auricular (PPG)</h1>
            <p className="dashboard-subtitle">
              Las capturas que hagas con la app aparecen aquí unos segundos después.
            </p>
          </div>
          <div className="dashboard-heading__status">
            <StatusPill tone="info">{`Actualiza cada ${seconds} s`}</StatusPill>
            <button
              type="button"
              className="dashboard-icon-button"
              aria-label="Actualizar ahora"
              disabled={refreshing}
              onClick={refresh}
            >
              <RefreshIcon />
            </button>
          </div>
        </header>

        {loading && (
          <p className="dashboard-banner" role="status">
            Cargando tus capturas… Si los servicios estaban dormidos, puede tardar hasta 2 minutos.
          </p>
        )}
        {history.status === 'error' && (
          <p className="dashboard-banner dashboard-banner--error" role="alert">
            No fue posible cargar tus capturas. {history.errorMessage} Se reintentará en {seconds} s.
          </p>
        )}
        {history.status === 'ready' && pollError && (
          <p className="dashboard-banner dashboard-banner--error" role="alert">
            No se pudo actualizar. Se muestran los últimos datos recibidos.
          </p>
        )}

        <div className="dashboard-grid">
          <LastCaptureCard capture={capture} signalStatus={signalStatus} now={now} />
          <div className="dashboard-aside">
            <MonthSummaryCard summary={summarizeMonth(history.entries, now)} />
            <FaNoticeCard />
          </div>
        </div>

        <InfoCards />
      </div>
    </main>
  );
}
