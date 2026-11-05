import { fullName, initials, memberSince } from '@/shared/domain/user';

interface IdentityCardProps {
  firstName: string;
  lastName: string;
  email: string;
  /** `created_at` de `GET /auth/me`. */
  createdAt: string;
  onLogout: () => void;
}

/**
 * Columna izquierda del perfil (Figma `PaginaPerfil / Escritorio`): avatar con iniciales,
 * nombre completo, correo, «Miembro desde…», divisor y «Cerrar sesión».
 */
export function IdentityCard({ firstName, lastName, email, createdAt, onLogout }: IdentityCardProps) {
  const since = memberSince(createdAt);

  return (
    <section className="hs-card profile-identity" aria-label="Tu cuenta">
      <div className="profile-avatar" aria-hidden="true">
        {initials(firstName, lastName)}
      </div>
      <p className="profile-name">{fullName(firstName, lastName)}</p>
      <p className="profile-email">{email}</p>
      {since ? <p className="profile-since">{since}</p> : null}

      <hr className="profile-divider" />

      <button type="button" className="profile-logout" onClick={onLogout}>
        Cerrar sesión
      </button>
    </section>
  );
}
