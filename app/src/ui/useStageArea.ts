/** Le dice al motor en qué hueco de la pantalla va el dibujo, y se lo repite si cambia de tamaño o de sitio. */
import { useLayoutEffect } from 'preact/hooks';
import { liveStage } from '../state/visual';

export function useStageArea(ref: { readonly current: HTMLElement | null }): void {
  const stage = liveStage.value;
  useLayoutEffect(() => {
    const el = ref.current;
    if (!stage || !el) return;
    const measure = (): void => {
      const { x, y, width, height } = el.getBoundingClientRect();
      if (width) stage.engine.setArea({ x, y, width, height });
    };
    measure();
    const watcher = new ResizeObserver(measure);
    watcher.observe(el);
    const pane = el.closest('.pane');
    pane?.addEventListener('scroll', measure, { passive: true });
    return () => {
      watcher.disconnect();
      pane?.removeEventListener('scroll', measure);
    };
  }, [stage]);
}
