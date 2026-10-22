import { http, HttpResponse } from 'msw';
import { afterEach, describe, expect, it } from 'vitest';

import { clearTokens, setTokens } from '@/shared/auth/token-store';
import { env } from '@/shared/config/env';
import { TEST_ACCESS_TOKEN } from '@/test/msw/handlers';
import { server } from '@/test/msw/server';

import { authApi, crudApi } from './clients';

describe('clientes generados del OpenAPI', () => {
  afterEach(() => clearTokens());

  it('login en MS-Auth y luego GET /history en MS-CRUD con el Bearer', async () => {
    const login = await authApi.POST('/auth/login', {
      body: { email: 'paciente@example.com', password: 'secreta' },
    });
    expect(login.error).toBeUndefined();
    expect(login.data?.access_token).toBe(TEST_ACCESS_TOKEN);

    setTokens({ accessToken: login.data!.access_token, refreshToken: login.data!.refresh_token });

    const history = await crudApi.GET('/history/', {
      params: { query: { limit: 10, include_samples: false } },
    });
    expect(history.response.status).toBe(200);
    expect(history.data?.[0]?.id_session).toBe(101);
    expect(history.data?.[0]?.measurements[0]?.value).toBe('72.5');
  });

  it('envía los query params con la forma del contrato', async () => {
    let seen: URL | undefined;
    server.use(
      http.get(`${env.crudUrl}/history/`, ({ request }) => {
        seen = new URL(request.url);
        return HttpResponse.json([]);
      }),
    );

    await crudApi.GET('/history/', { params: { query: { limit: 10, include_samples: false } } });

    expect(seen?.pathname.endsWith('/history/')).toBe(true);
    expect(seen?.searchParams.get('limit')).toBe('10');
    expect(seen?.searchParams.get('include_samples')).toBe('false');
  });

  it('sin sesión no envía Authorization y expone el 401 como error', async () => {
    let authorization: string | null = 'sin leer';
    server.use(
      http.get(`${env.crudUrl}/history/`, ({ request }) => {
        authorization = request.headers.get('Authorization');
        return HttpResponse.json({ detail: 'Not authenticated' }, { status: 401 });
      }),
    );

    const { data, error, response } = await crudApi.GET('/history/');

    expect(authorization).toBeNull();
    expect(response.status).toBe(401);
    expect(data).toBeUndefined();
    expect(error).toEqual({ detail: 'Not authenticated' });
  });

  it('usa una URL base distinta para cada servicio', async () => {
    const hosts: string[] = [];
    server.use(
      http.get(`${env.authUrl}/`, ({ request }) => {
        hosts.push(new URL(request.url).pathname);
        return HttpResponse.json({ status: 'ok' });
      }),
      http.get(`${env.crudUrl}/`, ({ request }) => {
        hosts.push(new URL(request.url).pathname);
        return HttpResponse.json({ status: 'ok' });
      }),
    );

    await authApi.GET('/');
    await crudApi.GET('/');

    expect(hosts).toEqual(['/api/auth/', '/api/crud/']);
  });
});
