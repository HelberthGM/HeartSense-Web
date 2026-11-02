import { useState, type FormEvent } from 'react';

import { apiErrorMessage } from '@/shared/api/errors';
import { useAuth } from '@/shared/auth/use-auth';
import { register as registerAccount } from '@/shared/auth/auth-service';

import { registerSchema, fieldErrors, MAX_BIRTH_DATE } from '../schemas';
import { useLocations } from '../use-locations';
import { FormField } from './FormField';

interface RegisterState {
  first_name: string;
  last_name: string;
  birth_date: string;
  weight_kg: string;
  height_cm: string;
  email: string;
  password: string;
}

const EMPTY_FORM: RegisterState = {
  first_name: '',
  last_name: '',
  birth_date: '',
  weight_kg: '',
  height_cm: '',
  email: '',
  password: '',
};

export function RegisterForm() {
  const { login } = useAuth();
  const [values, setValues] = useState<RegisterState>(EMPTY_FORM);
  const [confirmPassword, setConfirmPassword] = useState('');
  const [countryId, setCountryId] = useState<number | undefined>();
  const [regionId, setRegionId] = useState<number | undefined>();
  const [cityId, setCityId] = useState<number | undefined>();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const locations = useLocations(countryId, regionId);

  function update(field: keyof RegisterState, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: '' }));
  }

  function handleCountryChange(value: string) {
    setCountryId(value ? Number(value) : undefined);
    setRegionId(undefined);
    setCityId(undefined);
    setErrors((current) => ({ ...current, id_city: '' }));
  }

  function handleRegionChange(value: string) {
    setRegionId(value ? Number(value) : undefined);
    setCityId(undefined);
    setErrors((current) => ({ ...current, id_city: '' }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setSuccess(false);

    const parsed = registerSchema.safeParse({ ...values, id_city: cityId ?? '' });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }

    if (parsed.data.password !== confirmPassword) {
      setErrors({ confirmPassword: 'Las contraseñas no coinciden.' });
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      await registerAccount(parsed.data);
    } catch (error) {
      setFormError(apiErrorMessage(error));
      setSubmitting(false);
      return;
    }

    try {
      await login({ email: parsed.data.email, password: parsed.data.password });
      setSuccess(true);
      setValues(EMPTY_FORM);
      setConfirmPassword('');
      setCountryId(undefined);
      setRegionId(undefined);
      setCityId(undefined);
    } catch {
      setFormError(
        'Tu cuenta se creó, pero no pudimos iniciar sesión automáticamente. Entra desde "Iniciar sesión".',
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit} noValidate>
      <div className="auth-form-heading">
        <h2 className="auth-form-title">Crea tu cuenta</h2>
        <p className="auth-form-subtitle">
          Necesitamos los mismos datos que la app Auricular Sense.
        </p>
      </div>

      {formError ? (
        <p className="auth-alert auth-alert--error" role="alert">
          {formError}
        </p>
      ) : null}
      {success ? (
        <p className="auth-alert auth-alert--success" role="status">
          Cuenta creada y sesión iniciada. ¡Bienvenido!
        </p>
      ) : null}

      <div className="hs-form-grid">
        <FormField id="register-first-name" label="Nombre" error={errors.first_name}>
          <input
            id="register-first-name"
            className="hs-input"
            type="text"
            autoComplete="given-name"
            value={values.first_name}
            onChange={(event) => update('first_name', event.target.value)}
            aria-invalid={Boolean(errors.first_name)}
            aria-describedby={errors.first_name ? 'register-first-name-error' : undefined}
          />
        </FormField>

        <FormField id="register-last-name" label="Apellidos" error={errors.last_name}>
          <input
            id="register-last-name"
            className="hs-input"
            type="text"
            autoComplete="family-name"
            value={values.last_name}
            onChange={(event) => update('last_name', event.target.value)}
            aria-invalid={Boolean(errors.last_name)}
            aria-describedby={errors.last_name ? 'register-last-name-error' : undefined}
          />
        </FormField>

        <FormField
          id="register-birth-date"
          label="Fecha de nacimiento"
          error={errors.birth_date}
          fullWidth
        >
          <input
            id="register-birth-date"
            className="hs-input"
            type="date"
            autoComplete="bday"
            max={MAX_BIRTH_DATE}
            value={values.birth_date}
            onChange={(event) => update('birth_date', event.target.value)}
            aria-invalid={Boolean(errors.birth_date)}
            aria-describedby={errors.birth_date ? 'register-birth-date-error' : undefined}
          />
        </FormField>

        <FormField id="register-weight" label="Peso (kg)" error={errors.weight_kg}>
          <input
            id="register-weight"
            className="hs-input"
            type="number"
            inputMode="decimal"
            min="1"
            max="500"
            step="0.1"
            placeholder="70"
            value={values.weight_kg}
            onChange={(event) => update('weight_kg', event.target.value)}
            aria-invalid={Boolean(errors.weight_kg)}
            aria-describedby={errors.weight_kg ? 'register-weight-error' : undefined}
          />
        </FormField>

        <FormField id="register-height" label="Altura (cm)" error={errors.height_cm}>
          <input
            id="register-height"
            className="hs-input"
            type="number"
            inputMode="numeric"
            min="1"
            max="300"
            step="1"
            placeholder="170"
            value={values.height_cm}
            onChange={(event) => update('height_cm', event.target.value)}
            aria-invalid={Boolean(errors.height_cm)}
            aria-describedby={errors.height_cm ? 'register-height-error' : undefined}
          />
        </FormField>

        <FormField
          id="register-country"
          label="País"
          hint={
            locations.countries.loading
              ? 'El servicio de ubicaciones puede tardar hasta 2 minutos si estaba dormido.'
              : undefined
          }
          fullWidth
        >
          <select
            id="register-country"
            className="hs-input"
            value={countryId ?? ''}
            onChange={(event) => handleCountryChange(event.target.value)}
            disabled={locations.countries.loading}
          >
            <option value="">
              {locations.countries.loading ? 'Cargando países…' : 'Selecciona tu país'}
            </option>
            {locations.countries.items.map((country) => (
              <option key={country.id_country} value={country.id_country}>
                {country.name}
              </option>
            ))}
          </select>
        </FormField>

        <FormField id="register-region" label="Departamento / Región">
          <select
            id="register-region"
            className="hs-input"
            value={regionId ?? ''}
            onChange={(event) => handleRegionChange(event.target.value)}
            disabled={!countryId || locations.regions.loading}
          >
            <option value="">
              {!countryId
                ? 'Elige un país primero'
                : locations.regions.loading
                  ? 'Cargando regiones…'
                  : 'Selecciona tu región'}
            </option>
            {locations.regions.items.map((region) => (
              <option key={region.id_region} value={region.id_region}>
                {region.name}
              </option>
            ))}
          </select>
        </FormField>

        <FormField id="register-city" label="Ciudad" error={errors.id_city}>
          <select
            id="register-city"
            className="hs-input"
            value={cityId ?? ''}
            onChange={(event) => {
              setCityId(event.target.value ? Number(event.target.value) : undefined);
              setErrors((current) => ({ ...current, id_city: '' }));
            }}
            disabled={!regionId || locations.cities.loading}
            aria-invalid={Boolean(errors.id_city)}
            aria-describedby={errors.id_city ? 'register-city-error' : undefined}
          >
            <option value="">
              {!regionId
                ? 'Elige una región primero'
                : locations.cities.loading
                  ? 'Cargando ciudades…'
                  : 'Selecciona tu ciudad'}
            </option>
            {locations.cities.items.map((city) => (
              <option key={city.id_city} value={city.id_city}>
                {city.name}
              </option>
            ))}
          </select>
        </FormField>

        {locations.countries.error || locations.regions.error || locations.cities.error ? (
          <div className="auth-alert auth-alert--error hs-field--full" role="alert">
            <p>No se pudo cargar el catálogo de ubicaciones.</p>
            <button type="button" className="auth-link" onClick={locations.reload}>
              Reintentar
            </button>
          </div>
        ) : null}

        <FormField id="register-email" label="Correo electrónico" error={errors.email} fullWidth>
          <input
            id="register-email"
            className="hs-input"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="tu-correo@ejemplo.com"
            value={values.email}
            onChange={(event) => update('email', event.target.value)}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'register-email-error' : undefined}
          />
        </FormField>

        <FormField
          id="register-password"
          label="Contraseña"
          error={errors.password}
          hint="Más de 8 caracteres."
          fullWidth
        >
          <input
            id="register-password"
            className="hs-input"
            type="password"
            autoComplete="new-password"
            placeholder="Crea una contraseña segura"
            value={values.password}
            onChange={(event) => update('password', event.target.value)}
            aria-invalid={Boolean(errors.password)}
            aria-describedby={
              errors.password
                ? 'register-password-error'
                : values.password.length === 0
                  ? 'register-password-hint'
                  : undefined
            }
          />
        </FormField>

        <FormField
          id="register-confirm-password"
          label="Confirmar contraseña"
          error={errors.confirmPassword}
          fullWidth
        >
          <input
            id="register-confirm-password"
            className="hs-input"
            type="password"
            autoComplete="new-password"
            placeholder="Repite la contraseña"
            value={confirmPassword}
            onChange={(event) => {
              setConfirmPassword(event.target.value);
              setErrors((current) => ({ ...current, confirmPassword: '' }));
            }}
            aria-invalid={Boolean(errors.confirmPassword)}
            aria-describedby={
              errors.confirmPassword ? 'register-confirm-password-error' : undefined
            }
          />
        </FormField>
      </div>

      <button type="submit" className="hs-btn-primary auth-submit" disabled={submitting}>
        {submitting ? 'Creando cuenta…' : 'Crear cuenta'}
      </button>

      <p className="auth-footnote">
        Al crear una cuenta aceptas que tus datos de salud se usen únicamente para mostrarte tus
        mediciones y reportes.
      </p>
    </form>
  );
}
