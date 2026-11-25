import { lazy } from 'react';
import type { RouteObject } from 'react-router-dom';

export const reportsRoutes: RouteObject[] = [
  // `/reports` sin captura no existe: cae en la página 404, igual que un alias viejo.
  { path: 'reports/:id', Component: lazy(() => import('./pages/ReportPage')) },
];
