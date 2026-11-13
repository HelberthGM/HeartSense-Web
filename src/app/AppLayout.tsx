import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';

// La barra de navegación se añadirá aquí más adelante.
export function AppLayout() {
  return (
    <Suspense fallback={null}>
      <Outlet />
    </Suspense>
  );
}
