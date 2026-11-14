import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';

import { resetHistoryStore } from '@/shared/api/history-store';
import * as authService from '@/shared/auth/auth-service';
import type { LoginCredentials } from '@/shared/auth/auth-service';
import { getRefreshToken } from '@/shared/auth/token-store';

import { AuthContext, type AuthStatus, type AuthUser } from './auth-context';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [status, setStatus] = useState<AuthStatus>('loading');

  const reloadUser = useCallback(async () => {
    const current = await authService.getMe();
    setUser(current);
    setStatus('authenticated');
  }, []);

  // Al arrancar: si hay refresh token en sessionStorage, se renueva el access y se
  // recupera el usuario. Sin refresh token, la sesión es anónima.
  useEffect(() => {
    let active = true;

    async function bootstrap() {
      if (!getRefreshToken()) {
        if (active) setStatus('anonymous');
        return;
      }

      try {
        await authService.refresh();
        const current = await authService.getMe();
        if (active) {
          setUser(current);
          setStatus('authenticated');
        }
      } catch {
        if (active) {
          setUser(null);
          setStatus('anonymous');
        }
      }
    }

    void bootstrap();

    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (credentials: LoginCredentials) => {
    await authService.login(credentials);
    resetHistoryStore();
    const current = await authService.getMe();
    setUser(current);
    setStatus('authenticated');
  }, []);

  const logout = useCallback(async () => {
    await authService.logout();
    // Los datos de salud en caché no deben quedar en memoria tras cerrar sesión.
    resetHistoryStore();
    setUser(null);
    setStatus('anonymous');
  }, []);

  const value = useMemo(
    () => ({ user, status, login, logout, reloadUser }),
    [user, status, login, logout, reloadUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
