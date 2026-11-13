import type { MonthSummary } from '@/shared/domain/captures';

/** Figma `Card / Resumen del mes`. Sin capturas, los tres valores quedan en 0. */
export function MonthSummaryCard({ summary }: { summary: MonthSummary }) {
  const stats = [
    { label: 'Capturas', value: summary.captures },
    { label: 'BPM medio', value: summary.averageBpm },
    { label: 'Alertas FA', value: summary.afAlerts },
  ];
  return (
    <section className="hs-card dashboard-card" aria-labelledby="month-summary-title">
      <h2 id="month-summary-title" className="dashboard-card__title">
        Resumen del mes
      </h2>
      <dl className="dashboard-stats">
        {stats.map((stat) => (
          <div key={stat.label} className="dashboard-stat">
            <dd>{stat.value}</dd>
            <dt>{stat.label}</dt>
          </div>
        ))}
      </dl>
    </section>
  );
}
