/**
 * Niveles de calidad del motor visual: cuánto se dibuja según el aparato, y cuándo bajar de nivel solo.
 */
export type Level = 'alto' | 'medio' | 'ligero';
/** Lo que se elige en Ajustes: automático, un nivel concreto o la imagen quieta. */
export type Quality = 'auto' | Level | 'fijo';

export interface LevelSpec {
  readonly particles: number;
  readonly rocks: number;
  readonly stars: number;
  /** Nitidez máxima (píxeles reales por píxel de pantalla). */
  readonly dpr: number;
  /** Resolución del brillo respecto a la pantalla (0 = sin pasada de brillo). */
  readonly glow: number;
  readonly rays: boolean;
  /** Con menos partículas, cada una es más grande y brilla más: la forma se ve igual de bien. */
  readonly boost: number;
  /** Parte de las partículas que se ve mientras viajan (0 a 1): demasiadas a la vez serían una mancha. */
  readonly seen: number;
  /** Agujero negro: lado de su textura (píxeles) y pasos que sigue cada rayo de luz. */
  readonly hole: { readonly pixels: number; readonly steps: number };
  /** Luz del polvo que gira a su alrededor. */
  readonly swirl: number;
  /** Por debajo de estos fps durante un segundo, se baja de nivel. */
  readonly minFps: number;
}

export const LEVELS: Readonly<Record<Level, LevelSpec>> = {
  alto: {
    particles: 40_000,
    rocks: 1400,
    stars: 900,
    dpr: 2,
    glow: 0.5,
    rays: true,
    boost: 1,
    seen: 0.09,
    hole: { pixels: 620, steps: 72 },
    swirl: 0.3,
    minFps: 50,
  },
  medio: {
    particles: 18_000,
    rocks: 800,
    stars: 550,
    dpr: 1.5,
    glow: 0.33,
    rays: false,
    boost: 1.2,
    seen: 0.18,
    hole: { pixels: 460, steps: 52 },
    swirl: 0.26,
    minFps: 42,
  },
  ligero: {
    particles: 6_000,
    rocks: 350,
    stars: 280,
    dpr: 1,
    glow: 0,
    rays: false,
    boost: 2,
    seen: 0.8,
    hole: { pixels: 300, steps: 34 },
    swirl: 0.42,
    minFps: 20,
  },
};

const DOWN: Readonly<Record<Level, Level | 'fijo'>> = { alto: 'medio', medio: 'ligero', ligero: 'fijo' };

export interface Device {
  readonly cores: number;
  /** Memoria en GB, si el navegador la dice (en iPhone no la dice). */
  readonly memory: number | undefined;
  readonly saveData: boolean;
}

/** Con qué nivel se empieza. Es una estimación: luego se mide y, si va justo, se baja. */
export function guessLevel({ cores, memory, saveData }: Device): Level {
  if (saveData || cores <= 2 || (memory !== undefined && memory <= 2)) return 'ligero';
  if (cores >= 6 && (memory === undefined || memory >= 6)) return 'alto';
  return 'medio';
}

/**
 * Los fotogramas más lentos que esto son pausas (cambiar de aplicación), no lentitud. Un tirón suelto más corto
 * tampoco baja el nivel: hacen falta dos medidas lentas seguidas.
 */
const PAUSE_MS = 1000;

/** Mide los fps y avisa cuando toca bajar de nivel. */
export class Governor {
  private frames = 0;
  private time = 0;
  private slow = 0;
  /** Los primeros fotogramas de cada nivel no cuentan: el aparato está preparando el dibujo. */
  private warmup = 400;
  fps = 0;

  constructor(private level: Level) {}

  /** Suma un fotograma. Devuelve el nivel al que hay que bajar, o `null` si todo va bien. */
  frame(ms: number): Level | 'fijo' | null {
    if (ms <= 0 || ms > PAUSE_MS) return null;
    if (this.warmup > 0) {
      this.warmup -= ms;
      return null;
    }
    this.frames++;
    this.time += ms;
    if (this.time < 500) return null;
    this.fps = Math.round((this.frames * 1000) / this.time);
    this.frames = 0;
    this.time = 0;
    this.slow = this.fps < LEVELS[this.level].minFps ? this.slow + 1 : 0;
    if (this.slow < 2) return null;
    const next = DOWN[this.level];
    if (next !== 'fijo') this.reset(next);
    return next;
  }

  reset(level: Level): void {
    this.level = level;
    this.slow = 0;
    this.frames = 0;
    this.time = 0;
    this.warmup = 400;
  }
}
