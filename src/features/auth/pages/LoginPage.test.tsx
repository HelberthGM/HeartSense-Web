import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import { AuthProvider } from '@/shared/auth/auth-provider';

import LoginPage from './LoginPage';

function renderPage(initialEntry = '/login') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <AuthProvider>
        <LoginPage />
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('LoginPage', () => {
  it('muestra la marca, el formulario de login y las dos pestañas', () => {
    renderPage();

    expect(
      screen.getByRole('heading', { level: 1, name: /tu señal auricular, ahora también en la web/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /iniciar sesión/i })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.getByLabelText(/correo electrónico/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^contraseña$/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /continuar con google/i })).toBeInTheDocument();
  });

  it('valida el correo antes de llamar a MS-Auth', async () => {
    renderPage();

    const panel = screen.getByRole('tabpanel');
    fireEvent.click(within(panel).getByRole('button', { name: /iniciar sesión/i }));

    expect(await screen.findByText(/escribe tu correo/i)).toBeInTheDocument();
    expect(screen.getByText(/escribe tu contraseña/i)).toBeInTheDocument();
  });

  it('cambia al formulario de registro con los campos del backend', async () => {
    renderPage();

    fireEvent.click(screen.getByRole('tab', { name: /crear cuenta/i }));

    expect(await screen.findByRole('heading', { name: /crea tu cuenta/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/nombre/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/apellidos/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/fecha de nacimiento/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/peso \(kg\)/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/altura \(cm\)/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/correo electrónico/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^contraseña$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/confirmar contraseña/i)).toBeInTheDocument();
    expect(await screen.findByRole('option', { name: 'Colombia' })).toBeInTheDocument();
  });

  it('abre el registro directo desde la URL y conserva el `next`', async () => {
    renderPage('/login?tab=register&next=%2Fhistory');

    expect(await screen.findByRole('heading', { name: /crea tu cuenta/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /crear cuenta/i })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.getByText(/inicia sesión para continuar/i)).toBeInTheDocument();
  });

  it('ignora un `next` externo y avisa solo de rutas internas', () => {
    renderPage('/login?next=%2F%2Fevil.example');

    expect(screen.queryByText(/inicia sesión para continuar/i)).not.toBeInTheDocument();
  });
});
