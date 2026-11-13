// Notificaciones del navegador para avisar de FA (SPEC §10). Solo con permiso del usuario.
export type NotificationSupport = 'unsupported' | NotificationPermission;

export function notificationSupport(): NotificationSupport {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<NotificationSupport> {
  if (notificationSupport() === 'unsupported') return 'unsupported';
  return Notification.requestPermission();
}

/** Muestra una notificación si el usuario dio permiso. No incluye datos de salud en detalle. */
export function notify(title: string, body: string): void {
  if (notificationSupport() !== 'granted') return;
  new Notification(title, { body, tag: 'heartsense-af' });
}
