import { fireEvent, render, screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import type { AuthContextValue } from '@/shared/auth/auth-context';
import { env } from '@/shared/config/env';
import { authValue, withSession } from '@/test/auth';
import { server } from '@/test/msw/server';

import ProfilePage from './ProfilePage';

function renderPage(overrides: Partial<AuthContextValue> = {}) {
  const value = authValue(overrides);
  render(
    withSession(
      <MemoryRouter initialEntries={['/profile']}>
        <Routes>
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/login" element={<p>Pantalla de login</p>} />
        </Routes>
      </MemoryRouter>,
      value,
    ),
  );
  return value;
}

const section = (name: string) => screen.getByRole('region', { name });

describe('ProfilePage', () => {
  it('muestra el título y los tres bloques del Figma', async () => {
    renderPage();

    expect(screen.getByRole('heading', { level: 1, name: 'Perfil' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Datos personales' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Datos de salud' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Relojes registrados' })).toBeInTheDocument();
    await screen.findByText('Dev Kit');
  });

  it('la tarjeta de identidad muestra iniciales, nombre, correo y fecha de alta', async () => {
    renderPage();

    const card = section('Tu cuenta');
    expect(within(card).getByText('MG')).toBeInTheDocument();
    expect(within(card).getByText('María Gómez')).toBeInTheDocument();
    expect(within(card).getByText('maria.gomez@example.com')).toBeInTheDocument();
    expect(within(card).getByText(/^Miembro desde el \d+ oct 2026$/)).toBeInTheDocument();
    await screen.findByText('Dev Kit');
  });

  it('llena datos personales, de salud y relojes desde MS-CRUD', async () => {
    renderPage();

    const personal = section('Datos personales');
    expect(await within(personal).findByText('Bogotá')).toBeInTheDocument();
    expect(within(personal).getByText('31 ene 2000')).toBeInTheDocument();
    expect(within(personal).getByText(/^\d+ años$/)).toBeInTheDocument();

    const health = section('Datos de salud');
    expect(await within(health).findByText('68 kg')).toBeInTheDocument();
    expect(within(health).getByText('165 cm')).toBeInTheDocument();

    const watches = section('Relojes registrados');
    expect(await within(watches).findByText('Dev Kit')).toBeInTheDocument();
    expect(within(watches).getByText('PineTime')).toBeInTheDocument();
  });

  it('sin registros de salud ni relojes muestra «—» y los estados vacíos, no ceros', async () => {
    server.use(
      http.get(`${env.crudUrl}/health-records/`, () => HttpResponse.json([])),
      http.get(`${env.crudUrl}/wearables/`, () => HttpResponse.json([])),
    );
    renderPage();

    const health = section('Datos de salud');
    expect(await within(health).findByText('Aún no tienes peso ni talla registrados.')).toBeInTheDocument();
    expect(within(health).getAllByText('—')).toHaveLength(2);
    expect(within(health).queryByText(/^0 (kg|cm)$/)).not.toBeInTheDocument();
    expect(await screen.findByText('Aún no tienes relojes registrados.')).toBeInTheDocument();
  });

  it('si fallan los datos de salud no inventa valores', async () => {
    server.use(http.get(`${env.crudUrl}/health-records/`, () => HttpResponse.error()));
    renderPage();

    const health = section('Datos de salud');
    expect(await within(health).findByText(/No fue posible cargar tus datos de salud/)).toBeInTheDocument();
    expect(within(health).getAllByText('—')).toHaveLength(2);
    await screen.findByText('Dev Kit');
  });

  it('si falla una petición, las demás secciones se muestran igual', async () => {
    server.use(http.get(`${env.crudUrl}/wearables/`, () => HttpResponse.error()));
    renderPage();

    expect(await screen.findByText(/No fue posible cargar tus relojes/)).toBeInTheDocument();
    expect(await screen.findByText('68 kg')).toBeInTheDocument();
  });

  it('«Reintentar» vuelve a pedir los relojes y los muestra', async () => {
    let calls = 0;
    server.use(
      http.get(`${env.crudUrl}/wearables/`, () => {
        calls += 1;
        return calls === 1
          ? HttpResponse.error()
          : HttpResponse.json([
              { id_wearable: 9, id_user: 1, id_wearable_model: 3, created_at: '2026-10-09T15:00:00', updated_at: '2026-10-09T15:00:00' },
            ]);
      }),
    );
    renderPage();

    const watches = section('Relojes registrados');
    fireEvent.click(await within(watches).findByRole('button', { name: 'Reintentar' }));

    expect(await within(watches).findByText('Dev Kit')).toBeInTheDocument();
    expect(within(watches).queryByRole('alert')).not.toBeInTheDocument();
  });

  it('«Cerrar sesión» de la tarjeta llama a logout', async () => {
    const { logout } = renderPage();

    fireEvent.click(within(section('Tu cuenta')).getByRole('button', { name: 'Cerrar sesión' }));

    expect(logout).toHaveBeenCalledOnce();
    await screen.findByText('Dev Kit');
  });

  it('sin sesión redirige al login', () => {
    renderPage({ user: null, status: 'anonymous' });

    expect(screen.getByText('Pantalla de login')).toBeInTheDocument();
  });
});
