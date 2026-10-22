// Tokens de MS-Auth. El access (60 min) vive solo en memoria; el refresh (30 días) en
// sessionStorage, que se borra al cerrar la pestaña. Nunca se usa localStorage.
// El refresh automático ante un 401 y el AuthProvider llegan en la F1 (WEB-07, WEB-10).

const REFRESH_KEY = 'heartsense.refresh_token';

let accessToken: string | null = null;

// sessionStorage puede no existir o lanzar (modo privado, almacenamiento bloqueado).
function storage(): Storage | null {
  try {
    return globalThis.sessionStorage ?? null;
  } catch {
    return null;
  }
}

export function getAccessToken(): string | null {
  return accessToken;
}

export function getRefreshToken(): string | null {
  try {
    return storage()?.getItem(REFRESH_KEY) ?? null;
  } catch {
    return null;
  }
}

export function setTokens(tokens: { accessToken: string; refreshToken?: string }): void {
  accessToken = tokens.accessToken;
  if (tokens.refreshToken === undefined) return;
  try {
    storage()?.setItem(REFRESH_KEY, tokens.refreshToken);
  } catch {
    // Sin almacenamiento la sesión dura lo que dure el access token.
  }
}

export function clearTokens(): void {
  accessToken = null;
  try {
    storage()?.removeItem(REFRESH_KEY);
  } catch {
    // Nada que limpiar.
  }
}
