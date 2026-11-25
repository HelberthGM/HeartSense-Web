import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { useAuth } from '@/shared/auth/use-auth';

import { BrandPanel } from '../components/BrandPanel';
import { LoginForm } from '../components/LoginForm';
import { RegisterForm } from '../components/RegisterForm';
import { safeNextPath } from '../next-path';
import '../auth.css';

type AuthTab = 'login' | 'register';

export default function LoginPage() {
  const { status, user, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // La pestaña vive en la URL: se puede enlazar directo al registro y se conserva
  // al recargar. `next` se mantiene al cambiar de pestaña.
  const tab: AuthTab = searchParams.get('tab') === 'register' ? 'register' : 'login';

  function selectTab(value: AuthTab) {
    const params = new URLSearchParams(searchParams);
    if (value === 'register') params.set('tab', 'register');
    else params.delete('tab');
    setSearchParams(params, { replace: true });
  }

  // Solo se aceptan rutas internas: evita que `next` sirva para salir del sitio.
  const next = safeNextPath(searchParams.get('next'));

  useEffect(() => {
    document.title = 'Iniciar sesión · Auricular Sense';
  }, []);

  useEffect(() => {
    if (status === 'authenticated') {
      navigate(next ?? '/dashboard', { replace: true });
    }
  }, [status, next, navigate]);

  return (
    <main className="auth-page">
      <section className="auth-panel" aria-label="Acceso a tu cuenta">
        <div className="auth-panel-inner">
          {status === 'authenticated' && user ? (
            <div className="auth-session" role="status">
              <span>
                Sesión iniciada como{' '}
                <strong>
                  {user.first_name} {user.last_name}
                </strong>
              </span>
              <button type="button" className="auth-link" onClick={() => void logout()}>
                Cerrar sesión
              </button>
            </div>
          ) : null}

          {next && status !== 'authenticated' ? (
            <p className="auth-alert auth-alert--info" role="status">
              Inicia sesión para continuar.
            </p>
          ) : null}

          <div className="auth-tabs" role="tablist" aria-label="Iniciar sesión o crear cuenta">
            <button
              id="tab-login"
              type="button"
              role="tab"
              aria-selected={tab === 'login'}
              aria-controls="auth-tabpanel"
              tabIndex={tab === 'login' ? 0 : -1}
              className="auth-tab"
              onClick={() => selectTab('login')}
            >
              Iniciar sesión
            </button>
            <button
              id="tab-register"
              type="button"
              role="tab"
              aria-selected={tab === 'register'}
              aria-controls="auth-tabpanel"
              tabIndex={tab === 'register' ? 0 : -1}
              className="auth-tab"
              onClick={() => selectTab('register')}
            >
              Crear cuenta
            </button>
          </div>

          <div id="auth-tabpanel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
            {tab === 'login' ? <LoginForm /> : <RegisterForm />}
          </div>
        </div>
      </section>

      <BrandPanel />
    </main>
  );
}
