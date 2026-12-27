/**
 * Enciende y apaga el motor visual. El motor se descarga aparte, después de pintar la interfaz; si el
 * aparato no puede (sin WebGL 2, sin tarjeta gráfica) o pide menos movimiento, queda la imagen quieta.
 */
import { signal } from '@preact/signals';
import type { Engine, EngineStats, SceneName } from '../engine/engine';
import { guessLevel, type Quality } from '../engine/quality';

/** off: apagado · cargando: descargando el motor · vivo: en marcha · fijo: imagen quieta. */
export type Look = 'off' | 'cargando' | 'vivo' | 'fijo';

export const look = signal<Look>('off');
export const stats = signal<EngineStats | null>(null);

/** El aparato no puede con el motor: ya no se vuelve a intentar hasta recargar o cambiar el ajuste. */
let gaveUpWith: Quality | null = null;

function prefersStill(quality: Quality): boolean {
  if (quality === 'fijo' || gaveUpWith === quality) return true;
  return quality === 'auto' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Espera a que la interfaz esté pintada. */
const painted = (): Promise<void> =>
  new Promise((resolve) => {
    requestAnimationFrame(() => {
      setTimeout(resolve, 0);
    });
  });

/** Lo que tarda en irse el fondo al salir de Inicio (menos de 0,6 s). */
const LEAVE_MS = 580;

/** La escena que pide la pantalla abierta en Ruta (Compite o el mapa de competidores), o `null`. */
export const routeScene = signal<'compite' | 'rivales' | null>(null);

export interface Stage {
  readonly engine: Engine;
  /** Enciende una escena, o (con `null`) dispersa las partículas y se para. */
  readonly show: (scene: SceneName | null) => void;
  readonly stop: () => void;
}

/** El motor en marcha (para enviarle tus datos), o `null` si no hay. */
export const liveStage = signal<Stage | null>(null);

export async function startStage(
  canvas: HTMLCanvasElement,
  quality: Quality,
  signalStop: AbortSignal,
): Promise<Stage | null> {
  stats.value = null;
  const giveUp = (): null => {
    gaveUpWith = quality;
    look.value = 'fijo';
    return null;
  };
  if (prefersStill(quality)) {
    look.value = 'fijo';
    return null;
  }
  // En automático, si solo hay dibujo por programa (sin tarjeta gráfica), ni se intenta: iría a tirones.
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: true,
    powerPreference: 'high-performance',
    failIfMajorPerformanceCaveat: quality === 'auto',
  });
  if (!gl) return giveUp();
  look.value = 'cargando';
  try {
    await painted();
    const module = await import('../engine/engine');
    if (signalStop.aborted) return null;
    const { hardwareConcurrency, deviceMemory, connection } = navigator as Navigator & {
      readonly deviceMemory?: number;
      readonly connection?: { readonly saveData?: boolean };
    };
    const engine = new module.Engine({
      canvas,
      gl,
      level:
        quality === 'auto' || quality === 'fijo'
          ? guessLevel({
              cores: hardwareConcurrency || 4,
              memory: deviceMemory,
              saveData: connection?.saveData === true,
            })
          : quality,
      adaptive: quality === 'auto',
      onStats: (next) => {
        stats.value = next;
      },
      onGiveUp: () => {
        engine.run(false);
        giveUp();
      },
    });
    let on = false;
    let leaving: ReturnType<typeof setTimeout> | undefined;
    const onLost = (event: Event): void => {
      event.preventDefault();
      engine.run(false);
      giveUp();
    };
    const onVisible = (): void => {
      engine.run(on && document.visibilityState === 'visible' && look.value === 'vivo');
    };
    const onResize = (): void => {
      engine.resize();
    };
    canvas.addEventListener('webglcontextlost', onLost);
    document.addEventListener('visibilitychange', onVisible);
    const watcher = new ResizeObserver(onResize);
    watcher.observe(canvas);
    look.value = 'vivo';
    const stage: Stage = {
      engine,
      show: (scene) => {
        clearTimeout(leaving);
        if (scene) {
          on = true;
          engine.setScene(scene);
        } else {
          engine.setScene('polvo');
          leaving = setTimeout(() => {
            on = false;
            onVisible();
          }, LEAVE_MS);
        }
        onVisible();
      },
      stop: () => {
        clearTimeout(leaving);
        watcher.disconnect();
        document.removeEventListener('visibilitychange', onVisible);
        canvas.removeEventListener('webglcontextlost', onLost);
        engine.destroy();
        liveStage.value = null;
        look.value = 'off';
        stats.value = null;
      },
    };
    liveStage.value = stage;
    return stage;
  } catch {
    // El motor es un adorno: si falla, la app sigue igual con la imagen quieta.
    return signalStop.aborted ? null : giveUp();
  }
}
