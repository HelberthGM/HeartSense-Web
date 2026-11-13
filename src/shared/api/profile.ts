// Datos del perfil que no vienen en GET /auth/me: medidas de salud, relojes y ciudad.
// MS-CRUD filtra /health-records/ y /wearables/ por el usuario del token (PETICIONES.md §1.4).
import { parseUtcDate } from '@/shared/domain/dates';
import type { HealthMeasures, Wearable } from '@/shared/domain/types';

import { crudApi } from './clients';
import { apiErrorMessage } from './errors';

export type Result<T> = { ok: true; data: T } | { ok: false; message: string };

async function run<T>(request: () => Promise<Result<T>>): Promise<Result<T>> {
  try {
    return await request();
  } catch (error) {
    return { ok: false, message: apiErrorMessage(error) };
  }
}

/** Peso y talla del registro de salud más reciente. Sin registros, los dos quedan en null. */
export function fetchHealthMeasures(): Promise<Result<HealthMeasures>> {
  return run(async () => {
    const { data, error } = await crudApi.GET('/health-records/', {
      params: { query: { orderBy: 'recorded_at', sort: 'desc', limit: 1 } },
    });
    if (error || !data) return { ok: false, message: apiErrorMessage(error) };
    const latest = [...data].sort(
      (a, b) => parseUtcDate(b.recorded_at).getTime() - parseUtcDate(a.recorded_at).getTime(),
    )[0];
    return {
      ok: true,
      data: { weightKg: latest?.weight_kg ?? null, heightCm: latest?.height_cm ?? null },
    };
  });
}

/** Relojes del usuario con su marca y modelo, del catálogo /wearable-models/ (SPEC §3.7). */
export function fetchWearables(): Promise<Result<Wearable[]>> {
  return run(async () => {
    const [wearables, models] = await Promise.all([
      crudApi.GET('/wearables/', { params: { query: { limit: 50 } } }),
      crudApi.GET('/wearable-models/', { params: { query: { limit: 100 } } }),
    ]);
    if (wearables.error || !wearables.data) return { ok: false, message: apiErrorMessage(wearables.error) };
    if (models.error || !models.data) return { ok: false, message: apiErrorMessage(models.error) };
    const byId = new Map(models.data.map((model) => [model.id_wearable_model, model]));
    return {
      ok: true,
      data: wearables.data.map((wearable) => {
        const model = byId.get(wearable.id_wearable_model);
        return {
          id: wearable.id_wearable,
          brand: model?.brand.trim() ?? '',
          model: model?.model.trim() || 'Reloj sin modelo',
        };
      }),
    };
  });
}

/** Nombre de la ciudad del usuario (catálogo público). */
export function fetchCityName(cityId: number): Promise<Result<string>> {
  return run(async () => {
    const { data, error } = await crudApi.GET('/cities/{city_id}', {
      params: { path: { city_id: cityId } },
    });
    if (error || !data) return { ok: false, message: apiErrorMessage(error) };
    return { ok: true, data: data.name };
  });
}
