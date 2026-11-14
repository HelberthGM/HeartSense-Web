import { lazy } from 'react';
import type { RouteObject } from 'react-router-dom';

export const historyRoutes: RouteObject[] = [
  { path: 'history', Component: lazy(() => import('./pages/HistoryPage')) },
];
