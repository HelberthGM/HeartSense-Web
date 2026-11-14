// Ayudas de tests: sesión inyectada por AuthContext y tokens de prueba para MSW.
import type { ReactNode } from 'react';
import { vi } from 'vitest';

import { AuthContext, type AuthContextValue, type AuthUser } from '@/shared/auth/auth-context';
import { setTokens } from '@/shared/auth/token-store';

import { TEST_ACCESS_TOKEN, TEST_REFRESH_TOKEN } from './msw/handlers';

// Usuario de prueba, sin datos reales.
export const testUser: AuthUser = {
  id_user: 1,
  id_city: 1,
  email: 'maria.gomez@example.com',
  first_name: 'María',
  last_name: 'Gómez',
  birth_date: '2000-01-31',
  created_at: '2026-10-09T15:00:00+00:00',
  updated_at: '2026-10-09T15:00:00+00:00',
};

export function authValue(overrides: Partial<AuthContextValue> = {}): AuthContextValue {
  return {
    user: testUser,
    status: 'authenticated',
    login: vi.fn(),
    logout: vi.fn().mockResolvedValue(undefined),
    reloadUser: vi.fn(),
    ...overrides,
  };
}

/** Sesión iniciada: tokens de prueba (los acepta MSW) y contexto de auth. */
export function withSession(children: ReactNode, value: AuthContextValue = authValue()) {
  setTokens({ accessToken: TEST_ACCESS_TOKEN, refreshToken: TEST_REFRESH_TOKEN });
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
