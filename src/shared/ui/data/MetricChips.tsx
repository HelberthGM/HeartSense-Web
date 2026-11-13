import './data-display.css';

export interface MetricChip {
  label: string;
  value: string;
}

/** Lista de chips «BPM: 73» (Figma `MetricChip`). */
export function MetricChips({ metrics }: { metrics: MetricChip[] }) {
  return (
    <ul className="hs-metrics">
      {metrics.map((metric) => (
        <li key={metric.label} className="hs-metric">
          <strong>{metric.label}:</strong> {metric.value}
        </li>
      ))}
    </ul>
  );
}
