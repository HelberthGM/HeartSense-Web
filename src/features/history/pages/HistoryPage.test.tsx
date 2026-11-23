import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { env } from '@/shared/config/env';
import { withSession } from '@/test/auth';
import { historyFixture } from '@/test/fixtures/history';
import { historyHandler } from '@/test/msw/handlers';
import { server } from '@/test/msw/server';

import HistoryPage from './HistoryPage';

const detail = () => screen.getByRole('region', { name: 'Detalle de la captura' });
const chip = (label: string) => within(detail()).getByText(`${label}:`).parentElement;

/** IntersectionObserver falso: el test decide cuándo el centinela entra en vista. */
let observers: { callback: IntersectionObserverCallback; target: Element | null }[] = [];
class FakeIntersectionObserver {
  private entry: { callback: IntersectionObserverCallback; target: Element | null };
  constructor(callback: IntersectionObserverCallback) {
    this.entry = { callback, target: null };
    observers.push(this.entry);
  }
  observe(target: Element) {
    this.entry.target = target;
  }
  disconnect() {
    observers = observers.filter((candidate) => candidate !== this.entry);
  }
  unobserve() {}
  takeRecords() {
    return [];
  }
}

/** Simula que el usuario llega al final del panel de la lista. */
function reachEndOfList() {
  act(() => {
    for (const { callback, target } of observers) {
      if (!target) continue;
      const record = { isIntersecting: true, target } as unknown as IntersectionObserverEntry;
      callback([record], {} as IntersectionObserver);
    }
  });
}

/** `count` sesiones sintéticas, una por minuto, de la más reciente a la más antigua. */
function manySessions(count: number) {
  const base = historyFixture[0];
  if (!base) throw new Error('La fixture del historial está vacía');
  return Array.from({ length: count }, (_, index) => {
    const createdAt = new Date(Date.UTC(2026, 9, 20, 12, 0) - index * 60_000).toISOString().slice(0, 19);
    return { ...base, id_session: 1000 + index, created_at: createdAt, alerts: [] };
  });
}

const listRows = () =>
  within(screen.getByRole('region', { name: 'Capturas guardadas' })).getAllByRole('button', { name: /BPM/ });

function renderPage() {
  return render(withSession(<MemoryRouter><HistoryPage /></MemoryRouter>));
}

describe('HistoryPage', () => {
  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn();
    observers = [];
    vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    server.events.removeAllListeners();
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

  it('carga las capturas por tandas al llegar al final de la lista (scroll infinito)', async () => {
    const offsets: string[] = [];
    server.events.on('request:start', ({ request }) => {
      const url = new URL(request.url);
      if (url.pathname.endsWith('/history/') && url.searchParams.get('include_samples') === 'false') {
        offsets.push(`${url.searchParams.get('limit')}/${url.searchParams.get('offset')}`);
      }
    });
    server.use(historyHandler(manySessions(45)));
    renderPage();

    await waitFor(() => expect(listRows()).toHaveLength(20));
    expect(screen.queryByText('No hay más capturas.')).not.toBeInTheDocument();

    reachEndOfList();
    await waitFor(() => expect(listRows()).toHaveLength(40));

    reachEndOfList();
    await waitFor(() => expect(listRows()).toHaveLength(45));
    expect(screen.getByText('No hay más capturas.')).toBeInTheDocument();
    expect(offsets).toEqual(['20/0', '20/20', '20/40']);
  });

  it('si falla una tanda muestra el error en la lista y permite reintentar', async () => {
    const sessions = manySessions(25);
    server.use(historyHandler(sessions));
    renderPage();
    await waitFor(() => expect(listRows()).toHaveLength(20));

    server.use(
      http.get(`${env.crudUrl}/history/`, () => HttpResponse.json({ detail: 'x' }, { status: 500 }), { once: true }),
    );
    reachEndOfList();

    const list = screen.getByRole('region', { name: 'Capturas guardadas' });
    expect(await within(list).findByRole('alert')).toHaveTextContent('No fue posible cargar más capturas');

    fireEvent.click(within(list).getByRole('button', { name: 'Reintentar' }));
    await waitFor(() => expect(listRows()).toHaveLength(25));
    expect(within(list).queryByRole('alert')).not.toBeInTheDocument();
  });
});
