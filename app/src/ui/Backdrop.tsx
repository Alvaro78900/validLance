/**
 * El lienzo del motor visual, detrás de la interfaz. Es un adorno: todo lo que se puede leer y tocar es
 * HTML normal por encima.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import type { SceneName } from '../engine/engine';
import { settings } from '../state/store';
import { liveScene, look, startStage, stats, tier, type Stage } from '../state/visual';
import { FpsMeter } from './FpsMeter';

/** En estas no se gira la escena ni un toque salta su animación: cada toque es para lo que tiene delante. */
const FIXED: ReadonlySet<SceneName | null> = new Set<SceneName>([
  'perfil',
  'astro',
  'ruta',
  'tu',
  'cielo',
  'comunidad',
]);

/** En estas pantallas solo se gira arrastrando el dibujo, no la barra ni los textos. */
const GRAB: Readonly<Partial<Record<SceneName, string>>> = {
  proyecto: '.universe-stage',
  compite: '.sp-stage',
  rivales: '.rivals-stage',
  agentes: '.agents-tab',
  galaxia: '.gx-stage',
  orion: '.orion-sky',
};

const calm = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** `scene`: la escena de esta pantalla, o `null` si no lleva. El lienzo es siempre el mismo. */
export function Backdrop({ scene: wanted }: { readonly scene: SceneName | null }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [stage, setStage] = useState<Stage | null>(null);
  const { quality, showFps } = settings.value;
  const level = tier.value;
  const scene = liveScene(wanted);
  // El motor no se descarga hasta que una pantalla lo pide; en el móvil, nunca.
  const used = useRef(false);
  if (scene) used.current = true;
  const needed = used.current && level === 'completo';

  useEffect(() => {
    const el = canvas.current;
    if (!el || !needed) return;
    const abort = new AbortController();
    let mine: Stage | null = null;
    void startStage(el, quality, abort.signal).then((ready) => {
      if (abort.signal.aborted) {
        ready?.stop();
        return;
      }
      mine = ready;
      setStage(ready);
    });
    return () => {
      abort.abort();
      mine?.stop();
      setStage(null);
    };
  }, [needed, quality]);

  useEffect(() => {
    stage?.show(scene);
  }, [stage, scene]);

  useEffect(() => {
    if (!stage || !scene) return;
    const { engine } = stage;
    const abort = new AbortController();
    let held: { readonly id: number; x: number; y: number } | null = null;
    const options = { signal: abort.signal, passive: true };
    window.addEventListener(
      'pointerdown',
      (event) => {
        engine.touch();
        if (FIXED.has(scene)) return;
        const grab = GRAB[scene];
        if (grab && !(event.target as Element).closest(grab)) return;
        held = { id: event.pointerId, x: event.clientX, y: event.clientY };
      },
      options,
    );
    window.addEventListener(
      'pointermove',
      (event) => {
        if (event.pointerType === 'mouse' && !calm()) {
          engine.look((event.clientX / innerWidth) * 2 - 1, 1 - (event.clientY / innerHeight) * 2);
          // La luz del ratón sobre el panel de cristal que tiene debajo.
          const glass = (event.target as Element).closest<HTMLElement>('.glass');
          if (glass) {
            const { left, top } = glass.getBoundingClientRect();
            glass.style.setProperty('--light-x', `${String(event.clientX - left)}px`);
            glass.style.setProperty('--light-y', `${String(event.clientY - top)}px`);
          }
        }
        if (held?.id !== event.pointerId) return;
        engine.drag(event.clientX - held.x, event.clientY - held.y);
        held.x = event.clientX;
        held.y = event.clientY;
      },
      options,
    );
    // Un toque fuera de los botones salta la animación.
    window.addEventListener(
      'click',
      () => {
        if (!FIXED.has(scene)) engine.finish();
      },
      options,
    );
    window.addEventListener(
      'keydown',
      () => {
        engine.touch();
      },
      options,
    );
    for (const type of ['pointerup', 'pointercancel'] as const) {
      window.addEventListener(
        type,
        () => {
          held = null;
          engine.release();
        },
        options,
      );
    }
    return () => {
      abort.abort();
    };
  }, [stage, scene]);

  const now = stats.value;
  return (
    <>
      {needed && (
        <canvas
          key={quality}
          ref={canvas}
          class={`backdrop is-${look.value}${scene ? '' : ' is-leaving'}`}
          aria-hidden="true"
        />
      )}
      {showFps && <FpsMeter detail={scene && now ? `motor ${now.level}` : level} />}
    </>
  );
}
