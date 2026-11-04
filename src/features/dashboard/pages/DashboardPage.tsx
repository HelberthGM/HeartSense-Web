import { useEffect } from 'react';
import { Navigate } from 'react-router-dom';

import { useAuth } from '@/shared/auth/use-auth';
import { AppHeader } from '@/shared/ui/layout/AppHeader';

import '../dashboard.css';

export default function DashboardPage() {
  const { status, user, logout } = useAuth();

  useEffect(() => {
    document.title = 'En vivo · Auricular Sense';
  }, []);

  if (status === 'loading') {
    return <p className="dashboard-status" role="status">Cargando tu sesión…</p>;
  }

  if (status !== 'authenticated' || !user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <main className="dashboard-page">
      <AppHeader active="live" onLogout={() => void logout()} />

      <section className="dashboard-content" aria-labelledby="signal-title">
        <p className="dashboard-eyebrow">Monitoreo</p>
        <h1 id="signal-title">Tu señal auricular (PPG)</h1>
      </section>
    </main>
  );
}
