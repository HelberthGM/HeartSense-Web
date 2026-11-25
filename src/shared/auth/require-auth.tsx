import type { ReactElement, ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';

import { useAuth } from './use-auth';

interface RequireAuthProps {
  children?: ReactNode;
}

/**
 * Envuelve las rutas privadas. Mientras se restaura la sesión no redirige (evita
 * expulsar a quien recarga con un refresh token válido); si no hay sesión, manda al
 * login recordando la ruta pedida en `next`.
 */
export function RequireAuth({ children }: RequireAuthProps): ReactElement {
  const { status } = useAuth();
  const location = useLocation();

  if (status === 'loading') {
    return (
      <p className="hs-page-status" role="status">
        Cargando tu sesión…
      </p>
    );
  }

  if (status !== 'authenticated') {
    const next = `${location.pathname}${location.search}`;
    return <Navigate to={`/login?next=${encodeURIComponent(next)}`} replace />;
  }

  return <>{children ?? <Outlet />}</>;
}
