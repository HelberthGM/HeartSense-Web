import { act, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';

import { setTokens } from '@/shared/auth/token-store';
import { env } from '@/shared/config/env';
import { TEST_ACCESS_TOKEN, TEST_REFRESH_TOKEN } from '@/test/msw/handlers';
import { server } from '@/test/msw/server';

import { useProfileDetails } from './use-profile-details';

describe('useProfileDetails', () => {
  beforeEach(() => {
    setTokens({ accessToken: TEST_ACCESS_TOKEN, refreshToken: TEST_REFRESH_TOKEN });
  });

  it('cada sección tiene la forma { data, loading, error, reload } (SPEC.md §6.5)', async () => {
    const { result } = renderHook(() => useProfileDetails(1));

    expect(result.current.health).toMatchObject({ data: null, loading: true, error: null });
    await waitFor(() => expect(result.current.health.loading).toBe(false));
    expect(result.current.health.data).toEqual({ weightKg: 68, heightCm: 165 });
    expect(typeof result.current.health.reload).toBe('function');
    await waitFor(() => expect(result.current.city.data).toBe('Bogotá'));
  });

  it('sin ciudad pide igual la salud y los relojes', async () => {
    const { result } = renderHook(() => useProfileDetails(null));

    await waitFor(() => expect(result.current.city.error).toBe('Sin ciudad registrada.'));
    await waitFor(() => expect(result.current.health.data).not.toBeNull());
    await waitFor(() => expect(result.current.wearables.data).not.toBeNull());
  });

  it('reload repite solo la petición que falló', async () => {
    let calls = 0;
    server.use(
      http.get(`${env.crudUrl}/wearables/`, () => {
        calls += 1;
        return calls === 1 ? HttpResponse.error() : HttpResponse.json([]);
      }),
    );
    const { result } = renderHook(() => useProfileDetails(1));

    await waitFor(() => expect(result.current.wearables.error).not.toBeNull());
    act(() => result.current.wearables.reload());
    expect(result.current.wearables.loading).toBe(true);

    await waitFor(() => expect(result.current.wearables.data).toEqual([]));
    expect(result.current.wearables.error).toBeNull();
    expect(calls).toBe(2);
  });
});
