const FEATURES = [
  {
    label: 'Historial completo por un mes',
    icon: (
      <>
        <path d="M8 2v4M16 2v4M3 10h18" />
        <rect x="3" y="4" width="18" height="18" rx="3" />
        <path d="M8 15h3M13 15h3" />
      </>
    ),
  },
  {
    label: 'Reportes en PDF listos para compartir',
    icon: (
      <>
        <path d="M14 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7Z" />
        <path d="M14 2v5h5M9 13h6M9 17h6" />
      </>
    ),
  },
  {
    label: 'Notificación en navegador si detecta FA',
    icon: (
      <>
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
        <path d="M13.7 21a2 2 0 0 1-3.4 0" />
      </>
    ),
  },
];

export function BrandPanel() {
  return (
    <section className="auth-brand" aria-labelledby="brand-title">
      <div className="auth-brand-inner">
        <img
          className="auth-brand-logo"
          src="/logo.png"
          alt="Auricular Sense"
          width="1536"
          height="1024"
        />

        <div className="auth-brand-copy">
          <h1 id="brand-title">Tu señal auricular, ahora también en la web</h1>
          <p className="auth-brand-lead">
            Consulta las mediciones PPG que capturaste con la app Auricular Sense: historial,
            reportes y tendencias, desde cualquier navegador.
          </p>
        </div>

        <ul className="auth-brand-features">
          {FEATURES.map((feature) => (
            <li key={feature.label} className="auth-brand-feature">
              <span className="auth-brand-feature-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                  {feature.icon}
                </svg>
              </span>
              <span>{feature.label}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
