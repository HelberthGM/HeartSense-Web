import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import { AuthContext, type AuthContextValue, type AuthUser } from '@/shared/auth/auth-context';

import ProfilePage from './ProfilePage';

const user: AuthUser = {
  id_user: 7,
  id_city: 1,
  email: 'maria.gomez@example.com',
  first_name: 'María',
  last_name: 'Gómez',
  birth_date: '1990-05-12',
  created_at: '2026-10-04T15:00:00+00:00',
  updated_at: '2026-10-04T15:00:00+00:00',
} as AuthUser;

function renderPage(overrides: Partial<AuthContextValue> = {}) {
  const value: AuthContextValue = {
    user,
    status: 'authenticated',
    login: vi.fn(),
    logout: vi.fn().mockResolvedValue(undefined),
    reloadUser: vi.fn(),
    ...overrides,
  };

  render(
    <AuthContext.Provider value={value}>
      <MemoryRouter initialEntries={['/profile']}>
        <Routes>
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/login" element={<p>Pantalla de login</p>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
  return value;
}

describe('ProfilePage · paso 1 (identidad)', () => {
  it('muestra el título y los tres bloques del Figma', () => {
    renderPage();

    expect(screen.getByRole('heading', { level: 1, name: 'Perfil' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Datos personales' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Datos de salud' })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: 'Relojes registrados' }),
    ).toBeInTheDocument();
  });

  it('la tarjeta de identidad muestra iniciales, nombre, correo y fecha de alta', () => {
    renderPage();

    const card = screen.getByRole('region', { name: 'Tu cuenta' });
    expect(within(card).getByText('MG')).toBeInTheDocument();
    expect(within(card).getByText('María Gómez')).toBeInTheDocument();
    expect(within(card).getByText('maria.gomez@example.com')).toBeInTheDocument();
    expect(within(card).getByText(/^Miembro desde .+ de 2026$/)).toBeInTheDocument();
  });

  it('«Cerrar sesión» de la tarjeta llama a logout', () => {
    const { logout } = renderPage();

    const card = screen.getByRole('region', { name: 'Tu cuenta' });
    fireEvent.click(within(card).getByRole('button', { name: 'Cerrar sesión' }));

    expect(logout).toHaveBeenCalledOnce();
  });

  it('sin sesión redirige al login', () => {
    renderPage({ user: null, status: 'anonymous' });

    expect(screen.getByText('Pantalla de login')).toBeInTheDocument();
  });
});
