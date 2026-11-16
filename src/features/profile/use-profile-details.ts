import { useCallback, useEffect, useState } from 'react';

import { fetchCityName, fetchHealthMeasures, fetchWearables, type Result } from '@/shared/api/profile';

/**
 * Estado de una petición del perfil, con la forma de `SPEC.md` §6.5.
 * `error` ya viene traducido por `apiErrorMessage()`; `reload` repite solo esa petición.
 */
export interface Query<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  reload: () => void;
}

interface QueryState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}

const INITIAL = { data: null, loading: true, error: null } as const;

/** Una petición independiente: ignora respuestas tardías y se puede repetir con `reload`. */
function useQuery<T>(request: () => Promise<Result<T>>): Query<T> {
  const [state, setState] = useState<QueryState<T>>(INITIAL);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    void request().then((result) => {
      if (!active) return;
      setState(
        result.ok
          ? { data: result.data, loading: false, error: null }
          : { data: null, loading: false, error: result.message },
      );
    });
    return () => {
      active = false;
    };
  }, [request, attempt]);

  const reload = useCallback(() => {
    setState(INITIAL);
    setAttempt((value) => value + 1);
  }, []);

  return { ...state, reload };
}

const NO_CITY_MESSAGE = 'Sin ciudad registrada.';

/**
 * Las tres peticiones del perfil, independientes: si una falla, las otras se muestran igual,
 * y cada una se puede reintentar sola. Salud y relojes no dependen de que exista `cityId`.
 */
export function useProfileDetails(cityId: number | null) {
  const health = useQuery(fetchHealthMeasures);
  const wearables = useQuery(fetchWearables);
  const cityRequest = useCallback(
    (): Promise<Result<string>> =>
      cityId === null ? Promise.resolve({ ok: false, message: NO_CITY_MESSAGE }) : fetchCityName(cityId),
    [cityId],
  );
  const city = useQuery(cityRequest);

  return { health, wearables, city };
}
