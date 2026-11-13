import { lazy } from 'react';
import type { RouteObject } from 'react-router-dom';

export const reportsRoutes: RouteObject[] = [
  { path: 'reports', Component: lazy(() => import('./pages/Reports')) },
];
