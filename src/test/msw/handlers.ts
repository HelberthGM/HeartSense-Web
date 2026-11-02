// Respuestas simuladas de MS-Auth y MS-CRUD. Las URLs salen de la misma configuración que
// usan los clientes, así que siguen valiendo si cambian VITE_AUTH_URL o VITE_CRUD_URL.
// Cada test puede sobrescribirlas con server.use(...).
import { http, HttpResponse } from 'msw';

import type { components as AuthComponents } from '@/shared/api/generated/ms-auth';
import { env } from '@/shared/config/env';

import { historyFixture } from '../fixtures/history';

type TokenResponse = AuthComponents['schemas']['TokenResponse'];

export const TEST_ACCESS_TOKEN = 'test-access-token';
export const TEST_REFRESH_TOKEN = 'test-refresh-token';

const unauthorized = () => HttpResponse.json({ detail: 'Not authenticated' }, { status: 401 });
const hasBearer = (request: Request) =>
  request.headers.get('Authorization') === `Bearer ${TEST_ACCESS_TOKEN}`;

export const handlers = [
  http.post(`${env.authUrl}/auth/login`, () =>
    HttpResponse.json<TokenResponse>({
      access_token: TEST_ACCESS_TOKEN,
      refresh_token: TEST_REFRESH_TOKEN,
      token_type: 'bearer',
      expires_in: 3600,
    }),
  ),

  http.get(`${env.crudUrl}/history/`, ({ request }) =>
    hasBearer(request) ? HttpResponse.json(historyFixture) : unauthorized(),
  ),

  // Catálogo geográfico que usa el formulario de registro (rutas públicas).
  http.get(`${env.crudUrl}/countries/`, () =>
    HttpResponse.json([
      { id_country: 1, name: 'Colombia' },
      { id_country: 2, name: 'Chile' },
    ]),
  ),

  http.get(`${env.crudUrl}/regions/`, () =>
    HttpResponse.json([{ id_region: 1, name: 'Cundinamarca', id_country: 1 }]),
  ),

  http.get(`${env.crudUrl}/cities/`, () =>
    HttpResponse.json([{ id_city: 1, name: 'Bogotá', id_region: 1 }]),
  ),
];
