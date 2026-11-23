// Scroll infinito con IntersectionObserver: avisa cuando un elemento centinela entra en vista.
import { useEffect, useRef, type RefObject } from 'react';

interface InfiniteScrollOptions {
  /** Si es `false` no se observa (no hay más datos, hay una carga en curso o falló). */
  enabled: boolean;
  /** Contenedor con scroll propio. Si se omite, se usa la ventana. */
  rootRef?: RefObject<Element | null>;
  /** Margen para pedir antes de llegar al final, en formato CSS (p. ej. `'200px'`). */
  rootMargin?: string;
  /**
   * Cambia cuando crece la lista. Al cambiar se vuelve a observar, así que si el centinela
   * sigue visible (lista más corta que el panel) se pide otra tanda.
   */
  resetKey?: unknown;
}

/**
 * Devuelve la ref del centinela. Cuando el centinela entra en vista (dentro de `rootRef`),
 * llama a `onReachEnd`. Sin IntersectionObserver (navegadores viejos) no hace nada: la
 * vista DEBE ofrecer también un botón para cargar más.
 */
export function useInfiniteScroll<T extends Element>(
  onReachEnd: () => void,
  { enabled, rootRef, rootMargin = '200px', resetKey }: InfiniteScrollOptions,
): RefObject<T | null> {
  const sentinelRef = useRef<T>(null);
  const callbackRef = useRef(onReachEnd);

  useEffect(() => {
    callbackRef.current = onReachEnd;
  }, [onReachEnd]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!enabled || !sentinel || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (records) => {
        if (records.some((record) => record.isIntersecting)) callbackRef.current();
      },
      { root: rootRef?.current ?? null, rootMargin },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [enabled, rootRef, rootMargin, resetKey]);

  return sentinelRef;
}
