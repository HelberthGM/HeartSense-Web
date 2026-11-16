import { renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { setTokens } from '@/shared/auth/token-store';
import { TEST_ACCESS_TOKEN, TEST_REFRESH_TOKEN } from '@/test/msw/handlers';

import { useProfileDetails } from './use-profile-details';

describe('useProfileDetails', () => {
  it('sin ciudad pide igual la salud y los relojes', async () => {
    setTokens({ accessToken: TEST_ACCESS_TOKEN, refreshToken: TEST_REFRESH_TOKEN });
    const { result } = renderHook(() => useProfileDetails(null));

    expect(result.current.city).toEqual({ status: 'error', message: 'Sin ciudad registrada.' });
    await waitFor(() => expect(result.current.health.status).toBe('ready'));
    await waitFor(() => expect(result.current.wearables.status).toBe('ready'));
  });
});
