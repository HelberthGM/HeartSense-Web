/**
 * Valida el `next` que llega al login. Solo se aceptan rutas internas absolutas:
 * nada de `//dominio.com` ni `/\dominio.com`, y nunca volver al propio login.
 */
export function safeNextPath(value: string | null | undefined): string | null {
  if (!value) return null;
  if (!value.startsWith('/')) return null;
  if (value.startsWith('//') || value.startsWith('/\\')) return null;
  if (value === '/login' || value.startsWith('/login?') || value.startsWith('/login/')) {
    return null;
  }
  return value;
}
