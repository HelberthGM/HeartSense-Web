// Clientes HTTP de MS-Auth y MS-CRUD (ADR 0004: openapi-typescript + openapi-fetch).
// Los tipos salen de ./generated/, que se regenera con `npm run api:generate`.
//
// Pendiente para la F1: refresh único ante un 401 (WEB-07) y normalización de errores
// de red y de cold start en errors.ts.
import createClient, { type Middleware } from 'openapi-fetch';

import { getAccessToken } from '@/shared/auth/token-store';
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
