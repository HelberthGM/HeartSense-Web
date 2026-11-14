import { fullName, initials, memberSince } from '@/shared/domain/user';
import { CalendarIcon, MailIcon } from '@/shared/ui/icons';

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
      <p className="profile-email">
        <MailIcon size={18} />
        <span>{email}</span>
      </p>
      {since ? (
        <p className="profile-since">
          <CalendarIcon size={18} />
          <span>{since}</span>
        </p>
      ) : null}

      <div className="profile-identity__logout">
        <hr className="profile-divider" />
        <button type="button" className="profile-logout" onClick={onLogout}>
          Cerrar sesión
        </button>
      </div>
    </section>
  );
}
