import type { PpgSignal } from '@/shared/domain/types';

import './data-display.css';

const VIEW_WIDTH = 800;
const VIEW_HEIGHT = 300;
const VERTICAL_MARGIN = 0.12;
const GRID_COLUMNS = [1, 2, 3, 4, 5, 6];
const GRID_ROWS = [1, 2, 3];

interface SignalChartProps {
  /** `null` mientras se cargan las muestras. */
  signal: PpgSignal | null;
  /** Texto del panel cuando no hay señal que dibujar. */
  emptyMessage?: string;
  loading?: boolean;
  size?: 'md' | 'lg';
}

function Grid() {
  return (
    <>
      {GRID_COLUMNS.map((column) => {
        const x = (column / (GRID_COLUMNS.length + 1)) * VIEW_WIDTH;
        return <line key={`c${column}`} className="hs-chart__grid" x1={x} x2={x} y1={0} y2={VIEW_HEIGHT} />;
      })}
      {GRID_ROWS.map((row) => {
        const y = (row / (GRID_ROWS.length + 1)) * VIEW_HEIGHT;
        return <line key={`r${row}`} className="hs-chart__grid" x1={0} x2={VIEW_WIDTH} y1={y} y2={y} />;
      })}
    </>
  );
}

// SVG en lugar de uPlot, que aún no está instalado (SPEC §4).
export function SignalChart({
  signal,
  emptyMessage = 'Aún no se han ingresado capturas.',
  loading = false,
  size = 'lg',
}: SignalChartProps) {
  const className = `hs-chart hs-chart--${size}`;
  const values = signal?.values ?? [];

  if (values.length < 2) {
    return (
      <div className={`${className} hs-chart--empty`}>
        <svg viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`} preserveAspectRatio="none" aria-hidden="true">
          <Grid />
        </svg>
        <p className="hs-chart__message" role={loading ? 'status' : undefined}>
          {loading ? 'Cargando la señal…' : emptyMessage}
        </p>
      </div>
    );
  }

  const min = Math.min(...values);
  const range = Math.max(...values) - min || 1;
  const lastIndex = Math.max(values.length - 1, 1);
  const xPercent = (index: number) => (index / lastIndex) * 100;
  const yPercent = (value: number) => {
    const normalized = (value - min) / range;
    return (VERTICAL_MARGIN + (1 - normalized) * (1 - 2 * VERTICAL_MARGIN)) * 100;
  };
  const points = values
    .map((value, index) => `${(xPercent(index) / 100) * VIEW_WIDTH},${(yPercent(value) / 100) * VIEW_HEIGHT}`)
    .join(' ');

  return (
    <div className={className} role="img" aria-label="Gráfica de la señal PPG">
      <svg viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`} preserveAspectRatio="none" aria-hidden="true">
        <Grid />
        <polyline className="hs-chart__line" points={points} />
      </svg>
      {signal?.peakIndexes.map((peak) => {
        const value = values[peak];
        if (value === undefined) return null;
        return (
          <span
            key={peak}
            className="hs-chart__peak"
            style={{ left: `${xPercent(peak)}%`, top: `${yPercent(value)}%` }}
          />
        );
      })}
    </div>
  );
}
