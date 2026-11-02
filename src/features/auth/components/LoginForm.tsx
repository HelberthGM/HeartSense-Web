import { useState, type FormEvent } from 'react';

import { apiErrorMessage } from '@/shared/api/errors';
import { useAuth } from '@/shared/auth/use-auth';

import { fieldErrors, loginSchema } from '../schemas';
import { FormField } from './FormField';
import { GoogleButton } from './GoogleButton';

export function LoginForm() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setInfo(null);
    setSuccess(false);

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      await login(parsed.data);
      setSuccess(true);
      setPassword('');
    } catch (error) {
      setFormError(apiErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit} noValidate>
      <div className="auth-form-heading">
        <h2 className="auth-form-title">Bienvenido de nuevo</h2>
        <p className="auth-form-subtitle">Entra para ver tus mediciones PPG y tus reportes.</p>
      </div>

      {formError ? (
        <p className="auth-alert auth-alert--error" role="alert">
          {formError}
        </p>
      ) : null}
      {success ? (
        <p className="auth-alert auth-alert--success" role="status">
          Sesión iniciada correctamente.
        </p>
      ) : null}
      {info ? (
        <p className="auth-alert auth-alert--info" role="status">
          {info}
        </p>
      ) : null}

      <FormField id="login-email" label="Correo electrónico" error={errors.email} fullWidth>
        <input
          id="login-email"
          className="hs-input"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="tu-correo@ejemplo.com"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            setErrors((current) => ({ ...current, email: '' }));
          }}
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? 'login-email-error' : undefined}
        />
      </FormField>

      <FormField id="login-password" label="Contraseña" error={errors.password} fullWidth>
        <input
          id="login-password"
          className="hs-input"
          type="password"
          autoComplete="current-password"
          placeholder="Tu contraseña"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            setErrors((current) => ({ ...current, password: '' }));
          }}
          aria-invalid={Boolean(errors.password)}
          aria-describedby={errors.password ? 'login-password-error' : undefined}
        />
      </FormField>

      <button type="submit" className="hs-btn-primary auth-submit" disabled={submitting}>
        {submitting ? 'Entrando…' : 'Iniciar sesión'}
      </button>

      <div className="auth-divider">
        <span>o</span>
      </div>

      <GoogleButton
        onClick={() =>
          setInfo(
            'El acceso con Google todavía no está habilitado: MS-Auth no expone el endpoint de OAuth. Mientras tanto, usa tu correo y contraseña.',
          )
        }
      />
    </form>
  );
}
