import { useEffect, useState } from 'react';

import { fetchCityName, fetchHealthMeasures, fetchWearables, type Result } from '@/shared/api/profile';
import type { HealthMeasures, Wearable } from '@/shared/domain/types';

export type Section<T> = { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; data: T };

const LOADING = { status: 'loading' } as const;
const NO_CITY = { status: 'error', message: 'Sin ciudad registrada.' } as const;

function toSection<T>(result: Result<T>): Section<T> {
  return result.ok ? { status: 'ready', data: result.data } : { status: 'error', message: result.message };
}

/**
 * Las tres peticiones del perfil, independientes: si una falla, las otras se muestran igual.
 * Salud y relojes no dependen de la ciudad: se piden aunque `cityId` falte.
 */
export function useProfileDetails(cityId: number | null) {
  const [health, setHealth] = useState<Section<HealthMeasures>>(LOADING);
  const [wearables, setWearables] = useState<Section<Wearable[]>>(LOADING);
  const [city, setCity] = useState<Section<string>>(LOADING);

  useEffect(() => {
    let active = true;
    void fetchHealthMeasures().then((result) => active && setHealth(toSection(result)));
    void fetchWearables().then((result) => active && setWearables(toSection(result)));
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (cityId === null) return undefined;
    let active = true;
    void fetchCityName(cityId).then((result) => active && setCity(toSection(result)));
    return () => {
      active = false;
    };
  }, [cityId]);

  return { health, wearables, city: cityId === null ? NO_CITY : city };
}
