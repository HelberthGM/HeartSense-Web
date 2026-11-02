import { lazy } from 'react';
import type { RouteObject } from 'react-router-dom';

export const dashboardRoutes: RouteObject[] = [
  { path: 'dashboard', Component: lazy(() => import('./pages/DashboardPage')) },
];
