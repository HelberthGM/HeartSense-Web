import { useEffect, useState } from 'react';

import { useAuth } from '@/shared/auth/use-auth';

import { BrandPanel } from '../components/BrandPanel';
import { LoginForm } from '../components/LoginForm';
import { RegisterForm } from '../components/RegisterForm';
import '../auth.css';

type AuthTab = 'login' | 'register';

export default function LoginPage() {
  const { status, user, logout } = useAuth();
  const [tab, setTab] = useState<AuthTab>('login');

  useEffect(() => {
    document.title = 'Iniciar sesión · Auricular Sense';
  }, []);

  useEffect(() => {
    if (status === 'authenticated') {
      window.history.replaceState(null, '', '/dashboard');
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  }, [status]);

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

          <div className="auth-tabs" role="tablist" aria-label="Iniciar sesión o crear cuenta">
            <button
              id="tab-login"
              type="button"
              role="tab"
              aria-selected={tab === 'login'}
              aria-controls="auth-tabpanel"
              tabIndex={tab === 'login' ? 0 : -1}
              className="auth-tab"
              onClick={() => setTab('login')}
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
              onClick={() => setTab('register')}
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
