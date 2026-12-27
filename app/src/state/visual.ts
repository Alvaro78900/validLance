/**
 * Decide cuánto espectáculo hay detrás de la interfaz (ligero, móvil o completo) y enciende y apaga el motor
 * visual. El motor se descarga aparte, después de pintar la interfaz; si el aparato no puede (sin WebGL 2, sin
 * tarjeta gráfica) o pide menos movimiento, queda lo ya dibujado.
 */
import { computed, signal } from '@preact/signals';
import type { Engine, EngineStats, SceneName } from '../engine/engine';
import { guessLevel, guessTier, type Device, type Quality, type Tier } from '../engine/quality';
import { settings } from './store';

/** off: apagado · cargando: descargando el motor · vivo: en marcha · fijo: imagen quieta. */
export type Look = 'off' | 'cargando' | 'vivo' | 'fijo';

export const look = signal<Look>('off');
export const stats = signal<EngineStats | null>(null);

function device(): Device {
  const { hardwareConcurrency, deviceMemory, connection } = navigator as Navigator & {
    readonly deviceMemory?: number;
    readonly connection?: { readonly saveData?: boolean };
  };
  return {
    cores: hardwareConcurrency || 4,
    memory: deviceMemory,
    saveData: connection?.saveData === true,
  };
}

const matches = (query: string): boolean =>
  typeof window.matchMedia === 'function' && window.matchMedia(query).matches;

/** Se ha medido y ni el vídeo va fluido: se quedan las imágenes hasta que recargues o cambies el ajuste. */
const tooSlowFor = signal<Quality | null>(null);

/** El nivel que toca ahora. En automático, según lo que puede hacer el aparato y lo fluido que va. */
export const tier = computed<Tier>(() => {
  const { quality } = settings.value;
  if (quality === 'ligera' || tooSlowFor.value === quality) return 'ligero';
  if (quality === 'completa') return 'completo';
  return guessTier({
    ...device(),
    touch: matches('(pointer: coarse)'),
    calm: matches('(prefers-reduced-motion: reduce)'),
  });
});

export function filmTooSlow(): void {
  if (settings.value.quality === 'auto') tooSlowFor.value = 'auto';
}

/** Lo que en el móvil ya va dibujado en un vídeo. El resto de escenas siguen en directo. */
const FILMED: ReadonlySet<SceneName> = new Set<SceneName>(['inicio', 'proyecto']);

/** La escena que tiene que dibujar el motor, o `null` si la pantalla no lleva o ya está en vídeo. */
export function liveScene(scene: SceneName | null): SceneName | null {
  return scene && tier.value === 'movil' && FILMED.has(scene) ? null : scene;
}

/** ¿Esta pantalla enseña el vídeo (o su imagen) en vez del dibujo en directo? */
export const usesFilm = (scene: SceneName): boolean =>
  look.value === 'fijo' || tier.value === 'ligero' || liveScene(scene) === null;

/** El aparato no puede con el motor: ya no se vuelve a intentar hasta recargar o cambiar el ajuste. */
let gaveUpWith: Quality | null = null;

/** Espera a que la interfaz esté pintada. */
const painted = (): Promise<void> =>
  new Promise((resolve) => {
    requestAnimationFrame(() => {
      setTimeout(resolve, 0);
    });
  });

/** Lo que tarda en irse el fondo al salir de una escena. En el móvil no se dispersa: se apaga. */
const LEAVE_MS = { completo: 580, movil: 220, ligero: 0 } as const;

/** La escena que pide la pantalla abierta en Ruta (Compite o el mapa de competidores), o `null`. */
export const routeScene = signal<'compite' | 'rivales' | null>(null);

export interface Stage {
  readonly engine: Engine;
  /** Enciende una escena, o (con `null`) dispersa las partículas y se para. */
  readonly show: (scene: SceneName | null) => void;
  readonly stop: () => void;
}

/** Descarga el motor por adelantado: en el móvil hace falta en la pantalla siguiente, no en esta. */
export function warmEngine(): void {
  void import('../engine/engine').catch(() => undefined);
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
  if (tier.value === 'ligero' || gaveUpWith === quality) {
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
    const engine = new module.Engine({
      canvas,
      gl,
      // «Completa» arranca con todo si el aparato puede; en cualquier caso baja sola si va lento.
      level: quality === 'completa' && guessLevel(device()) !== 'ligero' ? 'alto' : guessLevel(device()),
      adaptive: true,
      onStats: (next) => {
        stats.value = next;
      },
      onGiveUp: () => {
        // Si lo has pedido tú, se queda en directo con lo mínimo.
        if (quality === 'completa') return;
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
          if (tier.value === 'completo') engine.setScene('polvo');
          leaving = setTimeout(() => {
            on = false;
            onVisible();
          }, LEAVE_MS[tier.value]);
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
