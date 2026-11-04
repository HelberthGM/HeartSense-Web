import { lazy } from 'react';
import type { RouteObject } from 'react-router-dom';

export const profileRoutes: RouteObject[] = [
  { path: 'profile', Component: lazy(() => import('./pages/ProfilePage')) },
];
