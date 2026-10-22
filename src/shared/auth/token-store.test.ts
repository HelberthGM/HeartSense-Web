import { afterEach, describe, expect, it } from 'vitest';

import { clearTokens, getAccessToken, getRefreshToken, setTokens } from './token-store';

describe('token-store', () => {
  afterEach(() => clearTokens());

  it('guarda el access en memoria y el refresh en sessionStorage, nunca en localStorage', () => {
    setTokens({ accessToken: 'a1', refreshToken: 'r1' });

    expect(getAccessToken()).toBe('a1');
    expect(getRefreshToken()).toBe('r1');
    expect(Object.values(sessionStorage)).not.toContain('a1');
    expect(localStorage.length).toBe(0);
  });

  it('al renovar solo el access conserva el refresh', () => {
    setTokens({ accessToken: 'a1', refreshToken: 'r1' });
    setTokens({ accessToken: 'a2' });

    expect(getAccessToken()).toBe('a2');
    expect(getRefreshToken()).toBe('r1');
  });

  it('clearTokens cierra la sesión por completo', () => {
    setTokens({ accessToken: 'a1', refreshToken: 'r1' });
    clearTokens();

    expect(getAccessToken()).toBeNull();
    expect(getRefreshToken()).toBeNull();
  });
});
