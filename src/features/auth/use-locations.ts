import { useEffect, useState } from 'react';

import { crudApi } from '@/shared/api/clients';
import type { components } from '@/shared/api/generated/ms-crud';

export type Country = components['schemas']['CountryResponse'];
export type Region = components['schemas']['RegionResponse'];
export type City = components['schemas']['CityResponse'];

interface ListState<T> {
  items: T[];
  loading: boolean;
  error: boolean;
}

/** Respuesta guardada junto a la clave de la petición que la produjo. */
interface Loaded<T> {
  items: T[];
  key: string | null;
  error: boolean;
}

const empty = <T,>(): Loaded<T> => ({ items: [], key: null, error: false });

/** Deriva `loading`, `error` e `items` sin escribir estado dentro de los efectos. */
function toListState<T>(state: Loaded<T>, key: string | null): ListState<T> {
  if (key === null) {
    return { items: [], loading: false, error: false };
  }
  return {
    items: state.key === key ? state.items : [],
    loading: state.key !== key,
    error: state.key === key && state.error,
  };
}

export interface LocationsState {
  countries: ListState<Country>;
  regions: ListState<Region>;
  cities: ListState<City>;
  reload: () => void;
}

const ALL_COUNTRIES = 'all';

/**
 * Catálogo geográfico de MS-CRUD para el registro: país → región → ciudad.
 * Las tres rutas son públicas; solo se piden las regiones y ciudades de la selección.
 */
export function useLocations(countryId?: number, regionId?: number): LocationsState {
  const [countries, setCountries] = useState<Loaded<Country>>(empty);
  const [regions, setRegions] = useState<Loaded<Region>>(empty);
  const [cities, setCities] = useState<Loaded<City>>(empty);
  const [attempt, setAttempt] = useState(0);

  const regionKey = countryId ? String(countryId) : null;
  const cityKey = regionId ? String(regionId) : null;

  useEffect(() => {
    let active = true;

    void crudApi
      .GET('/countries/', {
        params: { query: { limit: 300, orderBy: 'name', sort: 'asc' } },
      })
      .then(({ data, error }) => {
        if (!active) return;
        setCountries({ items: data ?? [], key: ALL_COUNTRIES, error: Boolean(error) });
      });

    return () => {
      active = false;
    };
  }, [attempt]);

  useEffect(() => {
    if (!regionKey) return undefined;
    let active = true;

    void crudApi
      .GET('/regions/', {
        params: {
          query: { query: `id_country:${regionKey}`, limit: 300, orderBy: 'name', sort: 'asc' },
        },
      })
      .then(({ data, error }) => {
        if (!active) return;
        setRegions({ items: data ?? [], key: regionKey, error: Boolean(error) });
      });

    return () => {
      active = false;
    };
  }, [regionKey, attempt]);

  useEffect(() => {
    if (!cityKey) return undefined;
    let active = true;

    void crudApi
      .GET('/cities/', {
        params: {
          query: { query: `id_region:${cityKey}`, limit: 300, orderBy: 'name', sort: 'asc' },
        },
      })
      .then(({ data, error }) => {
        if (!active) return;
        setCities({ items: data ?? [], key: cityKey, error: Boolean(error) });
      });

    return () => {
      active = false;
    };
  }, [cityKey, attempt]);

  return {
    countries: toListState(countries, ALL_COUNTRIES),
    regions: toListState(regions, regionKey),
    cities: toListState(cities, cityKey),
    reload: () => {
      setCountries(empty());
      setRegions(empty());
      setCities(empty());
      setAttempt((value) => value + 1);
    },
  };
}
