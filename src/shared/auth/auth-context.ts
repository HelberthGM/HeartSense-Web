import { createContext } from 'react';

import type { components } from '@/shared/api/generated/ms-auth';
import type { LoginCredentials } from '@/shared/auth/auth-service';

export type AuthUser = components['schemas']['UserResponse'];

export type AuthStatus = 'loading' | 'authenticated' | 'anonymous';

export interface AuthContextValue {
  user: AuthUser | null;
  status: AuthStatus;
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => Promise<void>;
  /** Vuelve a pedir `GET /auth/me` y actualiza el usuario en memoria. */
  reloadUser: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
