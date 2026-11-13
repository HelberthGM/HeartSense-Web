import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { withSession } from '@/test/auth';
import { historyHandler } from '@/test/msw/handlers';
import { server } from '@/test/msw/server';

import DashboardPage from './DashboardPage';

function renderPage() {
  return render(withSession(<MemoryRouter><DashboardPage /></MemoryRouter>));
}

const capture = () => screen.getByRole('region', { name: 'Última captura' });
const summary = () => screen.getByRole('region', { name: 'Resumen del mes' });
const stat = (label: string) => within(summary()).getByText(label).previousElementSibling;

describe('DashboardPage', () => {
  beforeEach(() => {
    // Solo se fija la fecha: las fixtures son de octubre de 2026.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-25T12:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('muestra la última captura agrupada, sus métricas y la señal', async () => {
    renderPage();

    expect(screen.getByRole('heading', { level: 1, name: 'Tu Señal Auricular (PPG)' })).toBeInTheDocument();
    expect(screen.getByText('Actualiza cada 15 s')).toBeInTheDocument();
    // 101 y 102 son del mismo reloj y están a 10 s: una sola captura con 2 ventanas.
    expect(await within(capture()).findByText(/2 ventanas recibidas/)).toBeInTheDocument();
    expect(within(capture()).getByText('Captura guardada')).toBeInTheDocument();
    expect(within(capture()).getByText('BPM:').parentElement).toHaveTextContent('BPM: 73');
    expect(await within(capture()).findByRole('img', { name: 'Gráfica de la señal PPG' })).toBeInTheDocument();
    expect(within(capture()).getByRole('link', { name: 'Ver en el historial' })).toHaveAttribute('href', '/history');
  });

  it('resume el mes: capturas, BPM medio y alertas de FA', async () => {
    renderPage();

    await within(capture()).findByText(/2 ventanas recibidas/);
    expect(stat('Capturas')).toHaveTextContent('3');
    expect(stat('BPM medio')).toHaveTextContent('80');
    expect(stat('Alertas FA')).toHaveTextContent('1');
  });

  it('sin capturas muestra los componentes en cero y el panel vacío', async () => {
    server.use(historyHandler([]));
    renderPage();

    expect(await within(capture()).findByText(/0 ventanas recibidas/)).toBeInTheDocument();
    expect(
      within(capture()).getByText(/Aún no se han ingresado capturas/),
    ).toBeInTheDocument();
    expect(within(capture()).getByText('BPM:').parentElement).toHaveTextContent('BPM: 0');
    expect(stat('Capturas')).toHaveTextContent('0');
    expect(stat('BPM medio')).toHaveTextContent('0');
    expect(stat('Alertas FA')).toHaveTextContent('0');
  });

  it('las tarjetas de información enlazan al historial', async () => {
    renderPage();

    expect(screen.getByRole('link', { name: /Consulta tus resultados/ })).toHaveAttribute('href', '/history');
    await within(capture()).findByText(/ventanas recibidas/);
  });
});
