import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { env } from '@/shared/config/env';
import { withSession } from '@/test/auth';
import { historyHandler } from '@/test/msw/handlers';
import { server } from '@/test/msw/server';

import HistoryPage from './HistoryPage';

const detail = () => screen.getByRole('region', { name: 'Detalle de la captura' });
const chip = (label: string) => within(detail()).getByText(`${label}:`).parentElement;

function renderPage() {
  return render(withSession(<MemoryRouter><HistoryPage /></MemoryRouter>));
}

describe('HistoryPage', () => {
  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn();
  });

  it('muestra las capturas de /history/ y el detalle de la más reciente', async () => {
    renderPage();

    expect(await screen.findByRole('button', { name: /73 BPM/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Historial' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Historial' })).toHaveAttribute('aria-current', 'page');
    expect(chip('BPM')).toHaveTextContent('BPM: 73');
    // La señal se pide aparte (include_samples=true) y aparece en la gráfica.
    expect(await within(detail()).findByRole('img', { name: 'Gráfica de la señal PPG' })).toBeInTheDocument();
  });

  it('al elegir otra entrada cambia el detalle y oculta SpO2 en PineTime', async () => {
    renderPage();

    fireEvent.click(await screen.findByRole('button', { name: /104 BPM/ }));

    expect(chip('BPM')).toHaveTextContent('BPM: 104');
    expect(within(detail()).queryByText('SpO2:')).not.toBeInTheDocument();
    expect(within(detail()).getAllByText('Fibrilacion auricular detectada').length).toBeGreaterThan(0);
  });

  it('«Abrir reporte» lleva al reporte de la entrada seleccionada', async () => {
    renderPage();
    await screen.findByRole('button', { name: /73 BPM/ });

    expect(within(detail()).getByRole('link', { name: 'Abrir reporte' })).toHaveAttribute('href', '/reports/101');
  });

  it('borra con confirmación usando DELETE /monitoring_sessions/{id}', async () => {
    const deleted = vi.fn();
    server.use(
      http.delete(`${env.crudUrl}/monitoring_sessions/:id`, ({ params }) => {
        deleted(params.id);
        return HttpResponse.json({});
      }),
    );
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    renderPage();
    await screen.findByRole('button', { name: /73 BPM/ });

    fireEvent.click(within(detail()).getByRole('button', { name: 'Eliminar captura' }));
    expect(deleted).not.toHaveBeenCalled();

    confirm.mockReturnValue(true);
    fireEvent.click(within(detail()).getByRole('button', { name: 'Eliminar captura' }));

    await waitFor(() => expect(screen.queryByRole('button', { name: /73 BPM/ })).not.toBeInTheDocument());
    expect(deleted).toHaveBeenCalledWith('101');
  });

  it('sin capturas muestra la tarjeta en cero y el panel de la gráfica vacío', async () => {
    server.use(historyHandler([]));
    renderPage();

    expect(await screen.findByText('Aún no tienes capturas guardadas.')).toBeInTheDocument();
    expect(chip('BPM')).toHaveTextContent('BPM: 0');
    expect(chip('HRV')).toHaveTextContent('HRV: 0 ms');
    expect(within(detail()).getByText('Aún no se han ingresado capturas.')).toBeInTheDocument();
    expect(within(detail()).getByRole('button', { name: 'Abrir reporte' })).toBeDisabled();
  });

  it('muestra el estado de carga y el de error con reintento', async () => {
    server.use(http.get(`${env.crudUrl}/history/`, () => HttpResponse.json({ detail: 'x' }, { status: 500 })));
    renderPage();

    expect(screen.getByRole('status')).toHaveTextContent('Cargando capturas');
    expect(await screen.findByRole('alert')).toHaveTextContent('No fue posible cargar el historial');
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
  });
});
