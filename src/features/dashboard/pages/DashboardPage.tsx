import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';

import { useAuth } from '@/shared/auth/use-auth';

import '../dashboard.css';

function BellIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20c.7-3.4 3.1-5 7-5s6.3 1.6 7 5" />
    </svg>
  );
}

export default function DashboardPage() {
  const { status, user, logout } = useAuth();
  const [profileOpen, setProfileOpen] = useState(false);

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
      <header className="dashboard-nav">
        <a className="dashboard-logo" href="/dashboard" aria-label="Auricular Sense, inicio">
          <img src="/logo.png" alt="Auricular Sense" />
        </a>

        <nav className="dashboard-links" aria-label="Secciones principales">
          <button type="button" className="dashboard-link dashboard-link--active">En vivo</button>
          <button type="button" className="dashboard-link">Historial</button>
          <button type="button" className="dashboard-link">Educación</button>
        </nav>

        <div className="dashboard-actions">
          <button type="button" className="dashboard-icon-button" aria-label="Notificaciones">
            <BellIcon />
          </button>
          <div className="dashboard-profile">
            <button
              type="button"
              className="dashboard-profile-button"
              aria-expanded={profileOpen}
              aria-controls="profile-panel"
              onClick={() => setProfileOpen((open) => !open)}
            >
              <UserIcon />
              <span>Perfil</span>
            </button>
            {profileOpen ? (
              <section id="profile-panel" className="profile-panel" aria-label="Perfil de usuario">
                <p className="profile-panel-title">Mi perfil</p>
                <p className="profile-panel-name">{user.first_name} {user.last_name}</p>
                <p className="profile-panel-email">{user.email}</p>
                <dl className="profile-panel-data">
                  <div><dt>Fecha de nacimiento</dt><dd>{user.birth_date}</dd></div>
                  <div><dt>Ciudad</dt><dd>{user.id_city}</dd></div>
                </dl>
                <button type="button" className="profile-logout" onClick={() => void logout()}>
                  Cerrar sesión
                </button>
              </section>
            ) : null}
          </div>
        </div>
      </header>

      <section className="dashboard-content" aria-labelledby="signal-title">
        <p className="dashboard-eyebrow">Monitoreo</p>
        <h1 id="signal-title">Tu señal auricular (PPG)</h1>
      </section>
    </main>
  );
}
