import type { Wearable } from '@/shared/domain/types';
import { ActivityIcon, InfoIcon } from '@/shared/ui/icons';

import type { Section } from '../use-profile-details';

/** Figma `Card / Relojes registrados`. */
export function WearablesCard({ wearables }: { wearables: Section<Wearable[]> }) {
  return (
    <section className="hs-card profile-section" aria-labelledby="profile-watches-title">
      <h2 id="profile-watches-title" className="profile-section__title">
        <ActivityIcon />
        Relojes registrados
      </h2>

      {wearables.status === 'loading' && (
        <p className="profile-empty" role="status">
          Cargando relojes…
        </p>
      )}
      {wearables.status === 'error' && (
        <p className="profile-error" role="alert">
          No fue posible cargar tus relojes. {wearables.message}
        </p>
      )}
      {wearables.status === 'ready' &&
        (wearables.data.length === 0 ? (
          <p className="profile-empty">Aún no tienes relojes registrados.</p>
        ) : (
          <ul className="profile-watches">
            {wearables.data.map((wearable) => (
              <li key={wearable.id} className="profile-watch">
                <span className="profile-watch__icon">
                  <ActivityIcon />
                </span>
                <span className="profile-watch__text">
                  <span className="profile-watch__model">{wearable.model}</span>
                  {wearable.brand && <span className="profile-watch__brand">{wearable.brand}</span>}
                </span>
              </li>
            ))}
          </ul>
        ))}

      <p className="profile-note">
        <InfoIcon size={18} />
        <span>Los relojes se vinculan y configuran desde la app Android.</span>
      </p>
    </section>
  );
}
