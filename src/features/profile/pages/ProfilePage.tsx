import { useEffect } from 'react';
import { Navigate } from 'react-router-dom';

import { useAuth } from '@/shared/auth/use-auth';
import { AppHeader } from '@/shared/ui/layout/AppHeader';

import '../profile.css';

/**
 * Pantalla de perfil (Figma: `PaginaPerfil / Escritorio` y `PaginaPerfil / Móvil`).
 * Versión inicial: reemplaza al panel desplegable que tenía el encabezado del dashboard.
 * Los datos de salud, la ciudad, la edad y los relojes llegan en la rama `feature/profile`.
 */
export default function ProfilePage() {
  const { status, user, logout } = useAuth();

  useEffect(() => {
    document.title = 'Perfil · Auricular Sense';
  }, []);

  if (status === 'loading') {
    return <p className="profile-status" role="status">Cargando tu sesión…</p>;
  }

  if (status !== 'authenticated' || !user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <main className="profile-page">
      <AppHeader active="profile" onLogout={() => void logout()} />

      <section className="profile-content" aria-labelledby="profile-title">
        <h1 id="profile-title">Perfil</h1>

        <article className="hs-card profile-identity">
          <p className="profile-name">
            {user.first_name} {user.last_name}
          </p>
          <p className="profile-email">{user.email}</p>
          <button type="button" className="profile-logout" onClick={() => void logout()}>
            Cerrar sesión
          </button>
        </article>
      </section>
    </main>
  );
}
