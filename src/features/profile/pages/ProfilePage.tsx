import { useEffect } from 'react';
import { Navigate } from 'react-router-dom';

import { useAuth } from '@/shared/auth/use-auth';
import { AppHeader } from '@/shared/ui/layout/AppHeader';

import { HealthDataCard } from '../components/HealthDataCard';
import { IdentityCard } from '../components/IdentityCard';
import { PersonalDataCard } from '../components/PersonalDataCard';
import { WearablesCard } from '../components/WearablesCard';
import { useProfileDetails } from '../use-profile-details';
import '../profile.css';

/**
 * Pantalla de perfil (Figma: `PaginaPerfil / Escritorio` y `PaginaPerfil / Móvil`).
 * La identidad sale de `useAuth().user` (GET /auth/me); peso, talla, relojes y ciudad,
 * de MS-CRUD (`use-profile-details.ts`).
 */
export default function ProfilePage() {
  const { status, user, logout } = useAuth();
  const details = useProfileDetails(user?.id_city ?? null);

  useEffect(() => {
    document.title = 'Perfil · Auricular Sense';
  }, []);

  if (status === 'loading') {
    return (
      <p className="profile-status" role="status">
        Cargando tu sesión…
      </p>
    );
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
          <p className="profile-subtitle">Tu cuenta y tus datos de salud registrados en HeartSense.</p>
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
            <PersonalDataCard
              firstName={user.first_name}
              lastName={user.last_name}
              email={user.email}
              birthDate={user.birth_date}
              city={details.city}
            />
            <HealthDataCard health={details.health} />
            <WearablesCard wearables={details.wearables} />
          </div>
        </div>

        {/* En móvil el Figma pone «Cerrar sesión» al final de la página, fuera de la tarjeta. */}
        <button type="button" className="profile-logout profile-logout--mobile" onClick={handleLogout}>
          Cerrar sesión
        </button>
      </div>
    </main>
  );
}
