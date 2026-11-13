import { ageInYears, formatBirthDate } from '@/shared/domain/user';
import { UserIcon } from '@/shared/ui/icons';

import type { Section } from '../use-profile-details';

interface PersonalDataCardProps {
  firstName: string;
  lastName: string;
  email: string;
  birthDate: string;
  city: Section<string>;
}

function cityText(city: Section<string>): string {
  if (city.status === 'loading') return 'Cargando…';
  if (city.status === 'error') return 'No disponible';
  return city.data;
}

/** Figma `Card / Datos personales`. */
export function PersonalDataCard({ firstName, lastName, email, birthDate, city }: PersonalDataCardProps) {
  const age = ageInYears(birthDate);
  const fields = [
    { label: 'Nombre', value: firstName || '—' },
    { label: 'Apellido', value: lastName || '—' },
    { label: 'Correo electrónico', value: email },
    { label: 'Ciudad', value: cityText(city) },
    { label: 'Fecha de nacimiento', value: formatBirthDate(birthDate) ?? '—' },
    { label: 'Edad', value: `${age ?? 0} años` },
  ];

  return (
    <section className="hs-card profile-section" aria-labelledby="profile-personal-title">
      <h2 id="profile-personal-title" className="profile-section__title">
        <UserIcon />
        Datos personales
      </h2>
      <dl className="profile-fields">
        {fields.map((field) => (
          <div key={field.label} className="profile-field">
            <dt>{field.label}</dt>
            <dd>{field.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
