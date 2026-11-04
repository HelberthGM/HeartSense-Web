import { createBrowserRouter, Navigate } from 'react-router-dom';

import { authRoutes } from '@/features/auth';
import { dashboardRoutes } from '@/features/dashboard';
import { profileRoutes } from '@/features/profile';

export const router = createBrowserRouter([
  { path: '/', element: <Navigate to="/dashboard" replace /> },
  ...authRoutes,
  ...dashboardRoutes,
  ...profileRoutes,
  { path: '*', element: <Navigate to="/login" replace /> },
]);
