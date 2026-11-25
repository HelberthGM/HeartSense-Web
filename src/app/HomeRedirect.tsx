import { Navigate } from 'react-router-dom';

import { useAuth } from '@/shared/auth/use-auth';

/** `/` no tiene página propia: decide entre el panel y el login según la sesión. */
export function HomeRedirect() {
  const { status } = useAuth();

  if (status === 'loading') {
    return (
      <p className="hs-page-status" role="status">
        Cargando tu sesión…
      </p>
    );
  }

  return <Navigate to={status === 'authenticated' ? '/dashboard' : '/login'} replace />;
}
