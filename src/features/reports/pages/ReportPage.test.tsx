import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import { loadHistory } from '@/shared/api/history-store';
import { withSession } from '@/test/auth';

import ReportPage from './ReportPage';

function renderReport(id: number) {
  return render(
    withSession(
      <MemoryRouter initialEntries={[`/reports/${id}`]}>
        <Routes>
          <Route path="/reports/:id" element={<ReportPage />} />
        </Routes>
      </MemoryRouter>,
    ),
  );
}

describe('ReportPage', () => {
  it('usa los datos que el historial guardó en la caché', async () => {
    renderReport(103);
    // Simula que el historial ya cargó /history/.
    await loadHistory();

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Reporte de monitoreo cardiovascular basado en Fotopletismografía',
      }),
    ).toBeInTheDocument();
    expect(screen.getByText('PineTime Dev Kit')).toBeInTheDocument();
    expect(screen.getByText('Frecuencia cardíaca promedio (lpm): 104')).toBeInTheDocument();
    expect(screen.getByText('Posible irregularidad compatible')).toBeInTheDocument();
    expect(screen.getByText('Presencia de taquicardia')).toBeInTheDocument();
    // PineTime no mide SpO2.
    expect(screen.queryByRole('heading', { name: /Oximetría/ })).not.toBeInTheDocument();
    expect(await screen.findByRole('img', { name: 'Gráfica de la señal PPG' })).toBeInTheDocument();
  });

  it('con ritmo normal muestra el texto de FA de la app y SpO2', async () => {
    renderReport(104);
    await loadHistory();

    expect(await screen.findByText('Anomalía no detectada')).toBeInTheDocument();
    expect(screen.getByText(/Se observó una periodicidad estable/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Oximetría/ })).toBeInTheDocument();
  });

  it('si la captura no está en la caché, pide abrirlo desde el historial', () => {
    renderReport(999);

    expect(screen.getByRole('alert')).toHaveTextContent('Ábrelo de nuevo desde el historial');
    expect(screen.getByRole('link', { name: 'Ir al historial' })).toHaveAttribute('href', '/history');
  });
});
