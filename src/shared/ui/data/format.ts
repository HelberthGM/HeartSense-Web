// Formato de métricas para la interfaz. Sin dato se muestra 0, como la app (bpm ?? 0).
export function formatNumber(value: number | null, unit = ''): string {
  return `${Math.round(value ?? 0)}${unit}`;
}

export function formatAf(value: boolean | null): string {
  return value === true ? 'Sí' : 'No';
}

/** HRV tal como llega del backend: con valores menores que 10 se muestran dos decimales. */
export function formatHrv(value: number | null): string {
  const hrv = value ?? 0;
  return `${hrv !== 0 && Math.abs(hrv) < 10 ? hrv.toFixed(2) : Math.round(hrv)} ms`;
}
