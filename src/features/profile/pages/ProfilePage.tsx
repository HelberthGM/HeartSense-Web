import { useEffect } from 'react';
import { Navigate } from 'react-router-dom';

import { useAuth } from '@/shared/auth/use-auth';
import { AppHeader } from '@/shared/ui/layout/AppHeader';

import { IdentityCard } from '../components/IdentityCard';
import '../profile.css';

/**
 * Pantalla de perfil (Figma: `PaginaPerfil / Escritorio` y `PaginaPerfil / Móvil`).
 * Plan en docs/documentacion_funcionamiento/features-web.md §3.8.
 * Paso 1: estructura e identidad. Los bloques de la derecha se llenan en los pasos 2 a 4.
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

  const handleLogout = () => void logout();

  return (
    <main className="profile-page">
      <AppHeader active="profile" onLogout={handleLogout} />

      <div className="profile-content">
        <header className="profile-heading">
          <h1 id="profile-title">Perfil</h1>
          <p className="profile-subtitle">Tus datos de cuenta, de salud y los relojes vinculados.</p>
        </header>

        <div className="profile-layout">
          <aside className="profile-aside">
            <IdentityCard
              firstName={user.first_name}
              lastName={user.last_name}
              email={user.email}
              createdAt={user.created_at}
              onLogout={handleLogout}
            />
          </aside>

          <div className="profile-main">
            <section className="hs-card profile-section" aria-labelledby="profile-personal-title">
              <h2 id="profile-personal-title">Datos personales</h2>
            </section>
            <section className="hs-card profile-section" aria-labelledby="profile-health-title">
              <h2 id="profile-health-title">Datos de salud</h2>
            </section>
            <section className="hs-card profile-section" aria-labelledby="profile-watches-title">
              <h2 id="profile-watches-title">Relojes registrados</h2>
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}
