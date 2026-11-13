import { createBrowserRouter, Navigate } from 'react-router-dom';

import { authRoutes } from '@/features/auth';
import { dashboardRoutes } from '@/features/dashboard';
import { profileRoutes } from '@/features/profile';
import { reportsRoutes } from '@/features/reports';

export const router = createBrowserRouter([
  { path: '/', element: <Navigate to="/dashboard" replace /> },
  ...authRoutes,
  ...dashboardRoutes,
  ...profileRoutes,
  ...reportsRoutes,
  { path: '*', element: <Navigate to="/login" replace /> },
]);
