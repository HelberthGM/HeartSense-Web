import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import { AuthProvider } from '@/shared/auth/auth-provider';

import { routes } from './router';

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>,
  );
  return router;
}

describe('routes', () => {
  it('sin sesión, el historial redirige al login recordando la ruta', async () => {
    const router = renderAt('/history');

    expect(await screen.findByRole('tab', { name: /iniciar sesión/i })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/login');
    expect(router.state.location.search).toBe('?next=%2Fhistory');
    expect(screen.getByText(/inicia sesión para continuar/i)).toBeInTheDocument();
  });

  it('una ruta desconocida muestra el 404 sin redirigir', async () => {
    const router = renderAt('/no-existe');

    expect(
      await screen.findByRole('heading', { level: 1, name: /no encontramos esta página/i }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/no-existe');
    expect(screen.getByText('/no-existe')).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: /iniciar sesión/i })).toHaveAttribute(
      'href',
      '/login',
    );
  });

  it('sin sesión, `/` redirige al login', async () => {
    const router = renderAt('/');

    expect(await screen.findByRole('tab', { name: /iniciar sesión/i })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/login');
  });

  it('`/reports` sin captura es un 404, no un redirect', async () => {
    const router = renderAt('/reports');

    expect(
      await screen.findByRole('heading', { level: 1, name: /no encontramos esta página/i }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/reports');
  });
});
