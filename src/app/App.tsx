import { Suspense } from 'react';
import { RouterProvider } from 'react-router-dom';

import { AuthProvider } from '@/shared/auth/auth-provider';

import { router } from './router';

export function App() {
  return (
    <AuthProvider>
      <Suspense fallback={<p role="status">Cargando…</p>}>
        <RouterProvider router={router} />
      </Suspense>
    </AuthProvider>
  );
}
