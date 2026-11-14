// Respuestas simuladas de MS-Auth y MS-CRUD. Las URLs salen de la misma configuración que
// usan los clientes, así que siguen valiendo si cambian VITE_AUTH_URL o VITE_CRUD_URL.
// Cada test puede sobrescribirlas con server.use(...).
import { http, HttpResponse } from 'msw';

import type { components as AuthComponents } from '@/shared/api/generated/ms-auth';
import type { components as CrudComponents } from '@/shared/api/generated/ms-crud';
import { env } from '@/shared/config/env';

import { historySessionsWithSamples } from '../fixtures/history';

type TokenResponse = AuthComponents['schemas']['TokenResponse'];
type HistorySession = CrudComponents['schemas']['HistorySessionResponse'];
type HealthRecord = CrudComponents['schemas']['HealthRecordResponse'];
type WearableResponse = CrudComponents['schemas']['WearableResponse'];
type WearableModel = CrudComponents['schemas']['WearableModelResponse'];

export const TEST_ACCESS_TOKEN = 'test-access-token';
export const TEST_REFRESH_TOKEN = 'test-refresh-token';

const unauthorized = () => HttpResponse.json({ detail: 'Not authenticated' }, { status: 401 });
const hasBearer = (request: Request) =>
  request.headers.get('Authorization') === `Bearer ${TEST_ACCESS_TOKEN}`;

/** GET /history/ con limit, offset e include_samples (por defecto true, como MS-CRUD). */
export function historyHandler(sessions: HistorySession[] = historySessionsWithSamples) {
  return http.get(`${env.crudUrl}/history/`, ({ request }) => {
    if (!hasBearer(request)) return unauthorized();
    const query = new URL(request.url).searchParams;
    const limit = Number(query.get('limit') ?? 100);
    const offset = Number(query.get('offset') ?? 0);
    const includeSamples = query.get('include_samples') !== 'false';
    const page = sessions
      .slice(offset, offset + limit)
      .map((session) => (includeSamples ? session : { ...session, samples: [] }));
    return HttpResponse.json<HistorySession[]>(page);
  });
}

export const healthRecordsFixture: HealthRecord[] = [
  { id_health_record: 1, id_user: 1, weight_kg: 68, height_cm: 165, recorded_at: '2026-10-09T15:00:00' },
];
export const wearablesFixture: WearableResponse[] = [
  { id_wearable: 9, id_user: 1, id_wearable_model: 3, created_at: '2026-10-09T15:00:00', updated_at: '2026-10-09T15:00:00' },
];
export const wearableModelsFixture: WearableModel[] = [
  { id_wearable_model: 1, brand: 'Samsung', model: 'Galaxy Watch 4' },
  { id_wearable_model: 3, brand: 'PineTime', model: 'Dev Kit' },
];

export const handlers = [
  http.post(`${env.authUrl}/auth/login`, () =>
    HttpResponse.json<TokenResponse>({
      access_token: TEST_ACCESS_TOKEN,
      refresh_token: TEST_REFRESH_TOKEN,
      token_type: 'bearer',
      expires_in: 3600,
    }),
  ),

  historyHandler(),

  http.delete(`${env.crudUrl}/monitoring_sessions/:id`, ({ request }) =>
    hasBearer(request) ? HttpResponse.json({ detail: 'Deleted' }) : unauthorized(),
  ),

  http.get(`${env.crudUrl}/health-records/`, ({ request }) =>
    hasBearer(request) ? HttpResponse.json(healthRecordsFixture) : unauthorized(),
  ),

  http.get(`${env.crudUrl}/wearables/`, ({ request }) =>
    hasBearer(request) ? HttpResponse.json(wearablesFixture) : unauthorized(),
  ),

  http.get(`${env.crudUrl}/wearable-models/`, () => HttpResponse.json(wearableModelsFixture)),

  http.get(`${env.crudUrl}/cities/:id`, ({ params }) =>
    HttpResponse.json({ id_city: Number(params.id), name: 'Bogotá', id_region: 1 }),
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
