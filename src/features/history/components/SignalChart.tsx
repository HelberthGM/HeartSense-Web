import type { PpgSignal } from '@/shared/domain/types';

const VIEW_WIDTH = 800;
const VIEW_HEIGHT = 300;
const VERTICAL_MARGIN = 0.12;
const GRID_COLUMNS = [1, 2, 3, 4, 5, 6];
const GRID_ROWS = [1, 2, 3];

interface SignalChartProps {
  signal: PpgSignal;
}

// SVG en lugar de uPlot, que aún no está instalado (SPEC §4).
export function SignalChart({ signal }: SignalChartProps) {
  const { samples, peakIndexes } = signal;
  const min = Math.min(...samples);
  const range = Math.max(...samples) - min || 1;
  const lastIndex = Math.max(samples.length - 1, 1);

  const xPercent = (index: number) => (index / lastIndex) * 100;
  const yPercent = (value: number) => {
    const normalized = (value - min) / range;
    return (VERTICAL_MARGIN + (1 - normalized) * (1 - 2 * VERTICAL_MARGIN)) * 100;
  };

  const points = samples
    .map(
      (value, index) =>
        `${(xPercent(index) / 100) * VIEW_WIDTH},${(yPercent(value) / 100) * VIEW_HEIGHT}`,
    )
    .join(' ');

  return (
    <div className="history-chart" role="img" aria-label="Gráfica de la señal PPG">
      <svg viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`} preserveAspectRatio="none" aria-hidden="true">
        {GRID_COLUMNS.map((column) => {
          const x = (column / (GRID_COLUMNS.length + 1)) * VIEW_WIDTH;
          return <line key={column} className="history-chart__grid" x1={x} x2={x} y1={0} y2={VIEW_HEIGHT} />;
        })}
        {GRID_ROWS.map((row) => {
          const y = (row / (GRID_ROWS.length + 1)) * VIEW_HEIGHT;
          return <line key={row} className="history-chart__grid" x1={0} x2={VIEW_WIDTH} y1={y} y2={y} />;
        })}
        <polyline className="history-chart__line" points={points} />
      </svg>
      {peakIndexes.map((peak) => {
        const value = samples[peak];
        if (value === undefined) return null;
        return (
          <span
            key={peak}
            className="history-chart__peak"
            style={{ left: `${xPercent(peak)}%`, top: `${yPercent(value)}%` }}
          />
        );
      })}
    </div>
  );
}
