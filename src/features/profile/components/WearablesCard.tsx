import type { Wearable } from '@/shared/domain/types';
import { ActivityIcon, InfoIcon } from '@/shared/ui/icons';

import type { Query } from '../use-profile-details';
import { SectionError } from './SectionError';

/** Figma `Card / Relojes registrados`. */
export function WearablesCard({ wearables }: { wearables: Query<Wearable[]> }) {
  return (
    <section
      className="hs-card profile-section"
      aria-labelledby="profile-watches-title"
      aria-busy={wearables.loading}
    >
      <h2 id="profile-watches-title" className="profile-section__title">
        <ActivityIcon />
        Relojes registrados
      </h2>

      {wearables.loading && (
        <p className="profile-empty" role="status">
          Cargando relojes…
        </p>
      )}
      {wearables.error !== null && (
        <SectionError
          text="No fue posible cargar tus relojes."
          error={wearables.error}
          onRetry={wearables.reload}
        />
      )}
      {wearables.data !== null &&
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
