// Respuesta de GET /history/ escrita a mano con la forma del OpenAPI de MS-CRUD.
// No contiene datos reales. Las fixtures con respuestas reales anonimizadas de una captura
// de 90 s (history-90s-capture.json) llegan en la F1 con la agrupación de capturas.
import type { components } from '@/shared/api/generated/ms-crud';

type HistorySession = components['schemas']['HistorySessionResponse'];

export const historyFixture: HistorySession[] = [
  {
    id_session: 101,
    id_wearable: 7,
    date_time: '2026-10-20T14:00:00Z',
    created_at: '2026-10-20T14:00:12Z',
    updated_at: '2026-10-20T14:00:12Z',
    is_delta_encoded: false,
    compute_status: 'completed',
    measurements: [
      {
        id_measurement: 1,
        id_metric_type: 1,
        metric_name: 'Heart Rate',
        unit: 'bpm',
        // MS-CRUD devuelve el valor como texto (string | null), no como número.
        value: '72.5',
        error_message: null,
        recorded_at: '2026-10-20T14:00:10Z',
      },
    ],
    samples: [],
    alerts: [],
    wearable: null,
  },
];
