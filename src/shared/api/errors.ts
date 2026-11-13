// Traduce los errores de MS-Auth y MS-CRUD a mensajes en español para la interfaz.
// openapi-fetch devuelve el cuerpo del error en `error`; nunca se muestra el JSON crudo.
type DetailError = { detail?: unknown };

const DETAIL_MESSAGES: Record<string, string> = {
  'Invalid credentials': 'Correo o contraseña incorrectos.',
  'Inactive user': 'La cuenta está inactiva. Contacta al equipo de soporte.',
  'User already exists': 'Ya existe una cuenta con ese correo.',
  'City not found': 'La ciudad seleccionada no es válida.',
  'Invalid or expired token': 'La sesión expiró. Vuelve a iniciar sesión.',
  'Not authenticated': 'Necesitas iniciar sesión para continuar.',
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/** Mensaje legible para un error `{ detail }` del backend o para un fallo de red. */
export function apiErrorMessage(error: unknown): string {
  if (isRecord(error)) {
    const detail = (error as DetailError).detail;
    if (typeof detail === 'string') {
      return DETAIL_MESSAGES[detail] ?? 'No se pudo completar la solicitud. Inténtalo de nuevo.';
    }
    if (Array.isArray(detail)) {
      return 'Revisa los datos del formulario e inténtalo de nuevo.';
    }
  }
  return 'No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.';
}
