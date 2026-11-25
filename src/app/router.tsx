import { lazy } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import type { RouteObject } from 'react-router-dom';

import { RequireAuth } from '@/shared/auth/require-auth';

import { authRoutes } from '@/features/auth';
import { dashboardRoutes } from '@/features/dashboard';
import { historyRoutes } from '@/features/history';
import { profileRoutes } from '@/features/profile';
import { reportsRoutes } from '@/features/reports';

import { HomeRedirect } from './HomeRedirect';

// Se exportan aparte del router para poder probarlas con createMemoryRouter.
export const routes: RouteObject[] = [
  // `/` no tiene página propia: panel si hay sesión, login si no.
  { path: '/', element: <HomeRedirect /> },
  ...authRoutes,
  // Rutas privadas: sin sesión, RequireAuth manda al login con `next`.
  {
    element: <RequireAuth />,
    children: [...dashboardRoutes, ...historyRoutes, ...profileRoutes, ...reportsRoutes],
  },
  // Cualquier otra URL es un 404 real: no se redirige para no ocultar enlaces rotos.
  { path: '*', Component: lazy(() => import('./pages/NotFoundPage')) },
];

export const router = createBrowserRouter(routes);
