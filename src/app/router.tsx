import { createBrowserRouter, Navigate } from 'react-router-dom';
import type { RouteObject } from 'react-router-dom';

import { authRoutes } from '@/features/auth';
import { dashboardRoutes } from '@/features/dashboard';
import { historyRoutes } from '@/features/history';
import { profileRoutes } from '@/features/profile';
import { reportsRoutes } from '@/features/reports';

// Se exportan aparte del router para poder probarlas con createMemoryRouter.
export const routes: RouteObject[] = [
  { path: '/', element: <Navigate to="/dashboard" replace /> },
  ...authRoutes,
  ...dashboardRoutes,
  ...historyRoutes,
  ...profileRoutes,
  ...reportsRoutes,
  { path: '*', element: <Navigate to="/login" replace /> },
];

export const router = createBrowserRouter(routes);
