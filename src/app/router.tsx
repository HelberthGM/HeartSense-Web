import { createBrowserRouter, Navigate } from 'react-router-dom';

import { authRoutes } from '@/features/auth';

export const router = createBrowserRouter([
  { path: '/', element: <Navigate to="/login" replace /> },
  ...authRoutes,
  { path: '*', element: <Navigate to="/login" replace /> },
]);
