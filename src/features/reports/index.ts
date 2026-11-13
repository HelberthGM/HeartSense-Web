import { lazy } from 'react';
import { redirect } from 'react-router-dom';
import type { RouteObject } from 'react-router-dom';

export const reportsRoutes: RouteObject[] = [
  // El reporte siempre es de una captura: sin id se vuelve al historial.
  { path: 'reports', loader: () => redirect('/history') },
  { path: 'reports/:id', Component: lazy(() => import('./pages/ReportPage')) },
];
