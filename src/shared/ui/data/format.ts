// Formato de métricas para la interfaz. Sin dato se muestra 0, como la app (bpm ?? 0).
export function formatNumber(value: number | null, unit = ''): string {
  return `${Math.round(value ?? 0)}${unit}`;
}

export function formatAf(value: boolean | null): string {
  return value === true ? 'Sí' : 'No';
}
