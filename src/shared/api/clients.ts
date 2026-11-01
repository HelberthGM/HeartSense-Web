// Clientes HTTP de MS-Auth y MS-CRUD (ADR 0004: openapi-typescript + openapi-fetch).
// Los tipos salen de ./generated/, que se regenera con `npm run api:generate`.
import createClient, { type Middleware } from 'openapi-fetch';

import { clearTokens, getAccessToken, getRefreshToken, setTokens } from '@/shared/auth/token-store';
import { env } from '@/shared/config/env';

import type { paths as AuthPaths } from './generated/ms-auth';
import type { paths as CrudPaths } from './generated/ms-crud';

/** Añade `Authorization: Bearer <access>` si hay sesión y la petición no trae uno propio. */
export const bearerMiddleware: Middleware = {
  onRequest({ request }) {
    const token = getAccessToken();
    if (token && !request.headers.has('Authorization')) {
      request.headers.set('Authorization', `Bearer ${token}`);
    }
    return request;
  },
};

// openapi-fetch guarda la referencia a fetch al crear el cliente. Resolverla en cada
// llamada permite que MSW (tests) o un envoltorio de reintentos la intercepten.
const fetchAtCallTime = (request: Request) => globalThis.fetch(request);

export const authApi = createClient<AuthPaths>({ baseUrl: env.authUrl, fetch: fetchAtCallTime });
export const crudApi = createClient<CrudPaths>({ baseUrl: env.crudUrl, fetch: fetchAtCallTime });

authApi.use(bearerMiddleware);
crudApi.use(bearerMiddleware);

// --- Refresh automático ante 401 (un solo refresh concurrente) ---
let refreshPromise: Promise<string | null> | null = null;

function isAuthEndpoint(url: string): boolean {
  return url.includes('/auth/login') || url.includes('/auth/refresh') || url.includes('/auth/register');
}

async function doRefresh(): Promise<string | null> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) {
    clearTokens();
    return null;
  }

  try {
    const res = await authApi.POST('/auth/refresh', {
      body: { refresh_token: refreshToken },
    });

    if (res.error || !res.data?.access_token) {
      clearTokens();
      return null;
    }

    // /auth/refresh NO devuelve refresh_token nuevo según PETICIONES.md
    setTokens({ accessToken: res.data.access_token });
    return res.data.access_token;
  } catch {
    clearTokens();
    return null;
  }
}

function getRefreshedToken(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = doRefresh().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

async function withAutoRefresh(request: Request, init: RequestInit): Promise<Response> {
  // Clonamos para poder reintentar
  const response = await globalThis.fetch(request, init);
  if (response.status !== 401) return response;

  // No intentar refresh en login/refresh/register
  if (isAuthEndpoint(request.url)) return response;

  const newToken = await getRefreshedToken();
  if (!newToken) return response;

  // Reintentamos con el nuevo access token
  const retryHeaders = new Headers(request.headers);
  retryHeaders.set('Authorization', `Bearer ${newToken}`);
  const retryReq = new Request(request, { headers: retryHeaders });
  return globalThis.fetch(retryReq, init);
}

// Reemplazamos fetch global para interceptar 401 a nivel de fetch
// openapi-fetch usa el fetch que le pasamos; lo envolvemos
const originalFetch = globalThis.fetch.bind(globalThis);
globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
  const req = input instanceof Request ? input : new Request(input.toString(), init);
  // Solo aplicamos refresh a peticiones a nuestros backends
  const url = req.url;
  if (url.includes(env.authUrl) || url.includes(env.crudUrl) || url.startsWith('/api/')) {
    return withAutoRefresh(req, init ?? {});
  }
  return originalFetch(input, init);
}) as typeof globalThis.fetch;
