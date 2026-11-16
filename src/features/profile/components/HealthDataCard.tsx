import type { HealthMeasures } from '@/shared/domain/types';
import { HeartIcon } from '@/shared/ui/icons';

import type { Query } from '../use-profile-details';
import { SectionError } from './SectionError';

/**
 * Figma `Card / Datos de salud`. Sin registro (o si la petición falla) se muestra «—»:
 * un 0 se leería como un dato de salud real.
 */
export function HealthDataCard({ health }: { health: Query<HealthMeasures> }) {
  const measures = health.data;
  const value = (number: number | null | undefined, unit: string) => {
    if (health.loading) return '…';
    return number == null ? '—' : `${Math.round(number)} ${unit}`;
  };
  const empty = measures !== null && measures.weightKg === null && measures.heightCm === null;

  return (
    <section
      className="hs-card profile-section"
      aria-labelledby="profile-health-title"
      aria-busy={health.loading}
    >
      <h2 id="profile-health-title" className="profile-section__title">
        <HeartIcon />
        Datos de salud
      </h2>
      {health.error !== null && (
        <SectionError
          text="No fue posible cargar tus datos de salud."
          error={health.error}
          onRetry={health.reload}
        />
      )}
      {empty && <p className="profile-empty">Aún no tienes peso ni talla registrados.</p>}
      <dl className="profile-measures">
        <div className="profile-measure">
          <dt>Peso</dt>
          <dd>{value(measures?.weightKg, 'kg')}</dd>
        </div>
        <div className="profile-measure">
          <dt>Talla</dt>
          <dd>{value(measures?.heightCm, 'cm')}</dd>
        </div>
      </dl>
    </section>
  );
}
