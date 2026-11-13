import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useHistoryEntries } from '../use-history-entries';
import HistoryPage from './HistoryPage';

vi.mock('../use-history-entries', async (importOriginal) => {
  const original = await importOriginal<typeof import('../use-history-entries')>();
  return { ...original, useHistoryEntries: vi.fn(original.useHistoryEntries) };
});

const detail = () => screen.getByRole('region', { name: 'Detalle de la captura' });

describe('HistoryPage', () => {
  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn();
  });

  it('muestra la primera entrada, sin selector de ventanas', () => {
    render(<HistoryPage />);

    expect(screen.getByRole('heading', { level: 1, name: 'Historial' })).toBeInTheDocument();
    expect(within(detail()).getByText('BPM:').parentElement).toHaveTextContent('BPM: 73');
    expect(screen.queryByText(/ventanas/i)).not.toBeInTheDocument();
  });

  it('cambia el detalle al elegir otra entrada y oculta SpO2 en PineTime', () => {
    render(<HistoryPage />);

    fireEvent.click(screen.getByRole('button', { name: /104 BPM/ }));

    expect(within(detail()).getByText('BPM:').parentElement).toHaveTextContent('BPM: 104');
    expect(within(detail()).queryByText('SpO2:')).not.toBeInTheDocument();
  });

  it('carga más entradas y luego oculta el botón', () => {
    render(<HistoryPage />);
    expect(screen.queryByRole('button', { name: /68 BPM/ })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Cargar más' }));

    expect(screen.getByRole('button', { name: /68 BPM/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cargar más' })).not.toBeInTheDocument();
  });

  it('borra solo si se confirma', () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    render(<HistoryPage />);

    fireEvent.click(screen.getByRole('button', { name: 'Eliminar captura' }));
    expect(screen.getByRole('button', { name: /73 BPM/ })).toBeInTheDocument();

    confirm.mockReturnValue(true);
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar captura' }));
    expect(screen.queryByRole('button', { name: /73 BPM/ })).not.toBeInTheDocument();
  });

  it('muestra el estado vacío al borrar todas las entradas', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    render(<HistoryPage />);

    for (let i = 0; i < 6; i += 1) {
      fireEvent.click(screen.getByRole('button', { name: 'Eliminar captura' }));
    }

    expect(screen.getByText('Aún no tienes capturas guardadas.')).toBeInTheDocument();
  });

  it('muestra los estados de carga y error', () => {
    vi.mocked(useHistoryEntries).mockReturnValue({ status: 'loading' });
    const { unmount } = render(<HistoryPage />);
    expect(screen.getByRole('status')).toHaveTextContent('Cargando capturas');
    unmount();

    vi.mocked(useHistoryEntries).mockReturnValue({ status: 'error' });
    render(<HistoryPage />);
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });
});
