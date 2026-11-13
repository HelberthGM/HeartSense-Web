import { Navigate } from 'react-router-dom';
import type { RouteObject } from 'react-router-dom';

import { historyRoutes } from '@/features/history';

import { AppLayout } from './AppLayout';

// Por ahora el historial es público y abre en la raíz. Pasará a RequireAuth con el login (F1).
export const routes: RouteObject[] = [
  {
    path: '/',
    element: <AppLayout />,
    children: [{ index: true, element: <Navigate to="history" replace /> }, ...historyRoutes],
  },
];
