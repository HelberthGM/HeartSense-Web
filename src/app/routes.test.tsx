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
  it('sin sesión, el historial redirige al login', async () => {
    const router = renderAt('/history');

    expect(await screen.findByRole('tab', { name: /iniciar sesión/i })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/login');
  });

  it('una ruta desconocida redirige al login', async () => {
    const router = renderAt('/no-existe');

    expect(await screen.findByRole('tab', { name: /iniciar sesión/i })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/login');
  });
});
