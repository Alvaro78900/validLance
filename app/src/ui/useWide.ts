/** ¿Hay sitio para dos columnas? Es el mismo ancho a partir del cual la barra pasa al lado. */
import { useEffect, useState } from 'preact/hooks';

const query = (): MediaQueryList | null =>
  typeof window.matchMedia === 'function' ? window.matchMedia('(min-width: 1024px)') : null;

export function useWide(): boolean {
  const [wide, setWide] = useState(() => query()?.matches === true);
  useEffect(() => {
    const media = query();
    if (!media) return;
    const update = (): void => {
      setWide(media.matches);
    };
    update();
    media.addEventListener('change', update);
    return () => {
      media.removeEventListener('change', update);
    };
  }, []);
  return wide;
}
