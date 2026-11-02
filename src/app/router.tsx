import { createBrowserRouter, Navigate } from 'react-router-dom';

import { authRoutes } from '@/features/auth';
import { dashboardRoutes } from '@/features/dashboard';

export const router = createBrowserRouter([
  { path: '/', element: <Navigate to="/dashboard" replace /> },
  ...authRoutes,
  ...dashboardRoutes,
  { path: '*', element: <Navigate to="/login" replace /> },
]);
