import { useState } from 'react';

import {
  notificationSupport,
  requestNotificationPermission,
  type NotificationSupport,
} from '@/shared/lib/notifications';
import { BellIcon } from '@/shared/ui/icons';

const MESSAGES: Record<Exclude<NotificationSupport, 'default'>, string> = {
  granted: 'Avisos activados. Te avisaremos si una captura nueva detecta fibrilación auricular mientras esta pestaña esté abierta.',
  denied: 'Bloqueaste las notificaciones de esta página. Puedes activarlas en la configuración del navegador.',
  unsupported: 'Tu navegador no permite notificaciones.',
};

/** Figma `Card / Notificaciones` (aviso de FA en el navegador, SPEC §10). */
export function FaNoticeCard() {
  const [permission, setPermission] = useState<NotificationSupport>(() => notificationSupport());

  async function handleActivate() {
    setPermission(await requestNotificationPermission());
  }

  return (
    <section className="dashboard-card dashboard-notice" aria-labelledby="fa-notice-title">
      <h2 id="fa-notice-title" className="dashboard-card__title dashboard-notice__title">
        <BellIcon size={24} />
        Avisos de FA
      </h2>
      {permission === 'default' ? (
        <>
          <p>
            Activa las notificaciones del navegador para enterarte si una captura nueva detecta
            fibrilación auricular.
          </p>
          <button
            type="button"
            className="dashboard-button dashboard-button--primary"
            onClick={() => void handleActivate()}
          >
            Activar notificaciones
          </button>
        </>
      ) : (
        <p role="status">{MESSAGES[permission]}</p>
      )}
    </section>
  );
}
