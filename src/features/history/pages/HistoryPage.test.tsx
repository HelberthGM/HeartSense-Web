import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { AuthContextValue } from '@/shared/auth/auth-context';
import { useAuth } from '@/shared/auth/use-auth';

import { useHistoryEntries } from '../use-history-entries';
import HistoryPage from './HistoryPage';

vi.mock('../use-history-entries', async (importOriginal) => {
  const original = await importOriginal<typeof import('../use-history-entries')>();
  return { ...original, useHistoryEntries: vi.fn(original.useHistoryEntries) };
});

vi.mock('@/shared/auth/use-auth', () => ({ useAuth: vi.fn() }));

// Usuario de prueba, sin datos reales.
const authenticated: AuthContextValue = {
  status: 'authenticated',
  user: {
    id_user: 1,
    id_city: 1,
    email: 'prueba@example.com',
    first_name: 'Ana',
    last_name: 'Prueba',
    birth_date: '1990-01-01',
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },
  login: vi.fn(),
  logout: vi.fn(),
  reloadUser: vi.fn(),
};

function renderPage() {
  return render(
    <MemoryRouter>
      <HistoryPage />
    </MemoryRouter>,
  );
}

const detail = () => screen.getByRole('region', { name: 'Detalle de la captura' });

describe('HistoryPage', () => {
  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn();
    vi.mocked(useAuth).mockReturnValue(authenticated);
  });

  it('muestra el encabezado con Historial como sección activa', () => {
    renderPage();

    expect(screen.getByRole('link', { name: 'Historial' })).toHaveAttribute('aria-current', 'page');
  });

  it('muestra la primera entrada, sin selector de ventanas', () => {
    renderPage();

    expect(screen.getByRole('heading', { level: 1, name: 'Historial' })).toBeInTheDocument();
    expect(within(detail()).getByText('BPM:').parentElement).toHaveTextContent('BPM: 73');
    expect(screen.queryByText(/ventanas/i)).not.toBeInTheDocument();
  });

  it('cambia el detalle al elegir otra entrada y oculta SpO2 en PineTime', () => {
    renderPage();

    fireEvent.click(screen.getByRole('button', { name: /104 BPM/ }));

    expect(within(detail()).getByText('BPM:').parentElement).toHaveTextContent('BPM: 104');
    expect(within(detail()).queryByText('SpO2:')).not.toBeInTheDocument();
  });

  it('carga más entradas y luego oculta el botón', () => {
    renderPage();
    expect(screen.queryByRole('button', { name: /68 BPM/ })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Cargar más' }));

    expect(screen.getByRole('button', { name: /68 BPM/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cargar más' })).not.toBeInTheDocument();
  });

  it('borra solo si se confirma', () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    renderPage();

    fireEvent.click(screen.getByRole('button', { name: 'Eliminar captura' }));
    expect(screen.getByRole('button', { name: /73 BPM/ })).toBeInTheDocument();

    confirm.mockReturnValue(true);
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar captura' }));
    expect(screen.queryByRole('button', { name: /73 BPM/ })).not.toBeInTheDocument();
  });

  it('muestra el estado vacío al borrar todas las entradas', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    renderPage();

    for (let i = 0; i < 6; i += 1) {
      fireEvent.click(screen.getByRole('button', { name: 'Eliminar captura' }));
    }

    expect(screen.getByText('Aún no tienes capturas guardadas.')).toBeInTheDocument();
  });

  it('muestra los estados de carga y error', () => {
    vi.mocked(useHistoryEntries).mockReturnValue({ status: 'loading' });
    const { unmount } = renderPage();
    expect(screen.getByRole('status')).toHaveTextContent('Cargando capturas');
    unmount();

    vi.mocked(useHistoryEntries).mockReturnValue({ status: 'error' });
    renderPage();
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });
});
