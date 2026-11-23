import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

import { BookIcon, HeartIcon, HistoryIcon, MenuIcon } from '@/shared/ui/icons';

import './app-header.css';

/** Sección marcada como activa en el encabezado. */
export type AppSection = 'live' | 'history' | 'education' | 'profile';

interface AppHeaderProps {
  active?: AppSection;
  /** Cierra la sesión. La página la pasa desde `useAuth()`: `shared/ui/` no lee la sesión. */
  onLogout: () => void;
}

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
 * El botón «Perfil» abre un menú corto con «Ver perfil» (`/profile`) y «Cerrar sesión».
 *
 * En móvil (< 768 px) las secciones pasan a una fila de pestañas con ícono (`BottomNav/Mobile`)
 * que se muestra u oculta con el botón hamburguesa. Como en el Figma, empieza abierta en
 * En vivo, Historial y Educación, y cerrada en Perfil. En escritorio el botón no se ve y las
 * secciones siempre están visibles.
 */
export function AppHeader({ active, onLogout }: AppHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [sectionsOpen, setSectionsOpen] = useState(active !== 'profile');
  const menuId = useId();
  const sectionsId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Con el menú abierto: Escape lo cierra y devuelve el foco al botón; un clic fuera lo cierra.
  useEffect(() => {
    if (!menuOpen) return undefined;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        buttonRef.current?.focus();
      }
    }

    function onPointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [menuOpen]);

  return (
    <header className={sectionsOpen ? 'app-header' : 'app-header app-header--sections-closed'}>
      <Link className="app-header-logo" to="/dashboard" aria-label="Auricular Sense, inicio">
        <img src="/logo.png" alt="Auricular Sense" />
      </Link>

      <nav id={sectionsId} className="app-header-links" aria-label="Secciones principales">
        <Link
          to="/dashboard"
          className={linkClass(active === 'live')}
          aria-current={active === 'live' ? 'page' : undefined}
        >
          <HeartIcon />
          <span>En vivo</span>
        </Link>
        <Link
          to="/history"
          className={linkClass(active === 'history')}
          aria-current={active === 'history' ? 'page' : undefined}
        >
          <HistoryIcon />
          <span>Historial</span>
        </Link>
        {/* Educación todavía no tiene ruta: se muestra deshabilitada con «Próximamente». */}
        <button type="button" className="app-header-link app-header-link--soon" disabled>
          <BookIcon />
          <span>Educación</span>
          <span className="app-header-link-soon">Próximamente</span>
        </button>
      </nav>

      <div className="app-header-actions">
        <button
          type="button"
          className="app-header-icon-button app-header-bell"
          aria-label="Notificaciones"
        >
          <BellIcon />
        </button>

        <div className="app-header-profile-menu" ref={containerRef}>
          <button
            ref={buttonRef}
            type="button"
            className={
              active === 'profile' || menuOpen
                ? 'app-header-profile app-header-profile--active'
                : 'app-header-profile'
            }
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            aria-controls={menuId}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <UserIcon />
            <span>Perfil</span>
          </button>

          {menuOpen ? (
            <div id={menuId} className="app-header-menu" role="menu" aria-label="Perfil">
              <Link
                to="/profile"
                role="menuitem"
                className="app-header-menu-item"
                aria-current={active === 'profile' ? 'page' : undefined}
                onClick={() => setMenuOpen(false)}
              >
                Ver perfil
              </Link>
              <button
                type="button"
                role="menuitem"
                className="app-header-menu-item app-header-menu-item--danger"
                onClick={() => {
                  setMenuOpen(false);
                  onLogout();
                }}
              >
                Cerrar sesión
              </button>
            </div>
          ) : null}
        </div>

        <button
          type="button"
          className={
            sectionsOpen
              ? 'app-header-icon-button app-header-sections-toggle app-header-icon-button--active'
              : 'app-header-icon-button app-header-sections-toggle'
          }
          aria-label="Secciones"
          aria-expanded={sectionsOpen}
          aria-controls={sectionsId}
          onClick={() => setSectionsOpen((open) => !open)}
        >
          <MenuIcon />
        </button>
      </div>
    </header>
  );
}
