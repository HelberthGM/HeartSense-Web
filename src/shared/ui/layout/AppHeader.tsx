import { Link } from 'react-router-dom';

import './app-header.css';

/** Sección marcada como activa en el encabezado. */
export type AppSection = 'live' | 'history' | 'education' | 'profile';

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

const linkClass = (active: boolean) =>
  active ? 'app-header-link app-header-link--active' : 'app-header-link';

/**
 * Encabezado común de las pantallas con sesión (Figma: `Header/Desktop` y `Header/Mobile`).
 * No hace peticiones ni lee la sesión: cada página decide qué sección está activa.
 */
export function AppHeader({ active }: { active?: AppSection }) {
  return (
    <header className="app-header">
      <Link className="app-header-logo" to="/dashboard" aria-label="Auricular Sense, inicio">
        <img src="/logo.png" alt="Auricular Sense" />
      </Link>

      <nav className="app-header-links" aria-label="Secciones principales">
        <Link
          to="/dashboard"
          className={linkClass(active === 'live')}
          aria-current={active === 'live' ? 'page' : undefined}
        >
          En vivo
        </Link>
        {/* Historial y Educación todavía no tienen ruta. */}
        <button type="button" className={linkClass(active === 'history')}>
          Historial
        </button>
        <button type="button" className={linkClass(active === 'education')}>
          Educación
        </button>
      </nav>

      <div className="app-header-actions">
        <button type="button" className="app-header-icon-button" aria-label="Notificaciones">
          <BellIcon />
        </button>
        <Link
          to="/profile"
          className={
            active === 'profile'
              ? 'app-header-profile app-header-profile--active'
              : 'app-header-profile'
          }
          aria-current={active === 'profile' ? 'page' : undefined}
        >
          <UserIcon />
          <span>Perfil</span>
        </Link>
      </div>
    </header>
  );
}
