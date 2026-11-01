import { authApi } from '@/shared/api/clients';
import { clearTokens, getRefreshToken, setTokens } from '@/shared/auth/token-store';

export type LoginCredentials = {
  email: string;
  password: string;
};

export async function login(credentials: LoginCredentials) {
  const { data, error } = await authApi.POST('/auth/login', {
    body: credentials,
  });

  if (error || !data) {
    throw error ?? new Error('Error al iniciar sesión');
  }

  // Guardamos access + refresh (refresh lo envía MS-Auth)
  setTokens({
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
  });

  return data;
}

export async function refresh() {
  const refreshToken = getRefreshToken();
  if (!refreshToken) {
    throw new Error('No hay refresh token');
  }

  const { data, error } = await authApi.POST('/auth/refresh', {
    body: { refresh_token: refreshToken },
  });

  if (error || !data) {
    clearTokens();
    throw error ?? new Error('No se pudo renovar la sesión');
  }

  // En /auth/refresh MS-Auth NO devuelve refresh_token nuevo, solo access_token
  setTokens({
    accessToken: data.access_token,
  });

  return data;
}

export async function getMe() {
  const { data, error } = await authApi.GET('/auth/me');

  if (error || !data) {
    throw error ?? new Error('No se pudo obtener el usuario');
  }

  return data;
}

export async function logout() {
  clearTokens();
}
