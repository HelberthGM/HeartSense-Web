import type { HealthMeasures } from '@/shared/domain/types';
import { HeartIcon } from '@/shared/ui/icons';

import type { Section } from '../use-profile-details';

/**
 * Figma `Card / Datos de salud`. Sin registro (o si la petición falla) se muestra «—»:
 * un 0 se leería como un dato de salud real.
 */
export function HealthDataCard({ health }: { health: Section<HealthMeasures> }) {
  const measures = health.status === 'ready' ? health.data : null;
  const value = (number: number | null | undefined, unit: string) => {
    if (health.status === 'loading') return '…';
    return number == null ? '—' : `${Math.round(number)} ${unit}`;
  };
  const empty = measures !== null && measures.weightKg === null && measures.heightCm === null;

  return (
    <section className="hs-card profile-section" aria-labelledby="profile-health-title">
      <h2 id="profile-health-title" className="profile-section__title">
        <HeartIcon />
        Datos de salud
      </h2>
      {health.status === 'error' && (
        <p className="profile-error" role="alert">
          No fue posible cargar tus datos de salud. {health.message}
        </p>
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
