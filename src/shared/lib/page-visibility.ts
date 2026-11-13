// Visibilidad de la pestaña: el polling solo corre con la pestaña visible (SPEC §10).
export function isPageVisible(): boolean {
  return typeof document === 'undefined' || document.visibilityState !== 'hidden';
}

/** Llama a `callback` cada vez que la pestaña vuelve a estar visible. */
export function onPageVisible(callback: () => void): () => void {
  const handler = () => {
    if (isPageVisible()) callback();
  };
  document.addEventListener('visibilitychange', handler);
  return () => document.removeEventListener('visibilitychange', handler);
}
