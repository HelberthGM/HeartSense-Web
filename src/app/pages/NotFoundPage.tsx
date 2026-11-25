import { useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';

import { useAuth } from '@/shared/auth/use-auth';

import './not-found.css';

export default function NotFoundPage() {
  const { status } = useAuth();
  const location = useLocation();
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    document.title = 'Página no encontrada · Auricular Sense';
    headingRef.current?.focus();
  }, []);

  const isAuthenticated = status === 'authenticated';

  return (
    <main className="not-found-page">
      <div className="not-found-card">
        <img
          className="not-found-logo"
          src="/logo.png"
          alt="Auricular Sense"
          width="1536"
          height="1024"
        />

        <p className="not-found-code">Error 404</p>
        <h1 ref={headingRef} tabIndex={-1}>
          No encontramos esta página
        </h1>
        <p className="not-found-lead">
          Puede que el enlace esté roto, que haya un error al escribirlo o que la página se haya
          movido.
        </p>
        <p className="not-found-path">
          Ruta solicitada: <code>{location.pathname}</code>
        </p>

        {status === 'loading' ? (
          <p className="not-found-loading" role="status">
            Comprobando tu sesión…
          </p>
        ) : (
          <div className="not-found-actions">
            <Link
              className="hs-btn-primary not-found-action"
              to={isAuthenticated ? '/dashboard' : '/login'}
            >
              {isAuthenticated ? 'Ir al inicio' : 'Iniciar sesión'}
            </Link>
            <Link
              className="not-found-secondary"
              to={isAuthenticated ? '/history' : '/login?tab=register'}
            >
              {isAuthenticated ? 'Ver historial' : 'Crear una cuenta'}
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}
