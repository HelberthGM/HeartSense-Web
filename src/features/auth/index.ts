import { lazy } from 'react';
import type { RouteObject } from 'react-router-dom';

export const authRoutes: RouteObject[] = [
  { path: 'login', Component: lazy(() => import('./pages/LoginPage')) },
];
