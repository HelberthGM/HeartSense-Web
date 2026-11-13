import { authApi } from '@/shared/api/clients';
import { clearTokens, getRefreshToken, setTokens } from '@/shared/auth/token-store';

export type LoginCredentials = {
  email: string;
  password: string;
};

/** Body de `POST /auth/register` (RegisterRequest del OpenAPI). */
export type RegisterPayload = {
  id_city: number;
  weight_kg: number;
  height_cm: number;
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  birth_date: string;
};

export async function login(credentials: LoginCredentials) {
  const { data, error } = await authApi.POST('/auth/login', {
    body: credentials,
  });

  if (error || !data) {
    throw error ?? new Error('Error al iniciar sesión');
  }

  setTokens({
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
  });

  return data;
}

export async function register(payload: RegisterPayload) {
  const { data, error } = await authApi.POST('/auth/register', {
    body: payload,
  });

  if (error || !data) {
    throw error ?? new Error('Error al crear la cuenta');
  }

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

  setTokens({ accessToken: data.access_token });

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
