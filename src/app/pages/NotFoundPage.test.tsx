import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import { authValue, withSession } from '@/test/auth';

import NotFoundPage from './NotFoundPage';

function renderPage(status: 'authenticated' | 'anonymous') {
  const value = status === 'authenticated' ? authValue() : authValue({ user: null, status });
  return render(
    withSession(
      <MemoryRouter initialEntries={['/historal']}>
        <NotFoundPage />
      </MemoryRouter>,
      value,
    ),
  );
}

describe('NotFoundPage', () => {
  it('muestra la ruta pedida y un único h1', () => {
    renderPage('anonymous');

    expect(screen.getByRole('heading', { level: 1, name: /no encontramos esta página/i })).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByText('/historal')).toBeInTheDocument();
  });

  it('con sesión lleva al dashboard', () => {
    renderPage('authenticated');

    expect(screen.getByRole('link', { name: 'Ir al inicio' })).toHaveAttribute('href', '/dashboard');
    expect(screen.getByRole('link', { name: 'Ver historial' })).toHaveAttribute('href', '/history');
  });

  it('sin sesión lleva al login', () => {
    renderPage('anonymous');

    expect(screen.getByRole('link', { name: 'Iniciar sesión' })).toHaveAttribute('href', '/login');
    expect(screen.getByRole('link', { name: 'Crear una cuenta' })).toHaveAttribute(
      'href',
      '/login?tab=register',
    );
  });
});
