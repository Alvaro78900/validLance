/**
 * Cómo viaja cada partícula de una forma a otra. La misma cuenta está escrita en el dibujo (`shaders.ts`);
 * aquí sirve para saber dónde está cada una si la pantalla cambia a mitad de camino: el viaje nuevo sale
 * de ahí, sin saltos.
 */
import { GALAXY_SPIN } from './disc';
import { NO_ROAD, roadMove, type Road } from './road';
import { ASTRO_SPIN, KIND, astroWave, swirlAngle, type Vec3 } from './shapes';
import { spiralMove } from './space';

/** Cuánto se reparten las salidas: unas partículas arrancan antes y otras después. */
export const STAGGER = 0.55;
/** Cuánto se curva el camino. */
export const SWIRL = 0.22;

/** El contorno se dibuja primero y la cara se rellena después. */
export function delay(seed: number, kind: number): number {
  if (kind === KIND.edge || kind === KIND.spark) return seed * 0.55;
  return kind === KIND.face ? 0.6 + seed * 0.4 : seed;
}

export function localProgress(mix: number, wait: number): number {
  const t = Math.min(1, Math.max(0, mix * (1 + STAGGER) - wait * STAGGER));
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/** Gira un punto alrededor del eje `n` (fórmula de Rodrigues). */
export function spin(p: Vec3, n: Vec3, angle: number): Vec3 {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const d = (p[0] * n[0] + p[1] * n[1] + p[2] * n[2]) * (1 - c);
  return [
    p[0] * c + (n[1] * p[2] - n[2] * p[1]) * s + n[0] * d,
    p[1] * c + (n[2] * p[0] - n[0] * p[2]) * s + n[1] * d,
    p[2] * c + (n[0] * p[1] - n[1] * p[0]) * s + n[2] * d,
  ];
}

const fract = (x: number): number => x - Math.floor(x);

/** Hacia dónde salta una chispa cuando la V se enciende. */
export function sparkJump(p: Vec3, seed: number): Vec3 {
  const x = p[0] + (fract(seed * 17.3) - 0.5) * 1.1;
  const y = p[1] + 0.3 + (fract(seed * 43.7) - 0.5) * 1.1;
  const far = (0.12 + 1.25 * fract(seed * 71.9) ** 1.6) / Math.max(0.2, Math.hypot(x, y));
  return [x * far, y * far, (fract(seed * 29.1) - 0.5) * 0.9];
}

export interface MorphState {
  readonly from: Float32Array;
  readonly to: Float32Array;
  readonly seeds: Float32Array;
  readonly mix: number;
  readonly angle: number;
  readonly axis: Vec3;
  /** Cuánto han saltado las chispas (0 a 1). */
  readonly burst: number;
  readonly time: number;
  /** Cuánto se contraen hacia el centro a mitad de camino (0 a 1). */
  readonly pinch?: number;
  /** Compite: cuánto ha girado la espiral y el giro que le das con el dedo. */
  readonly flow?: number;
  readonly turn?: readonly number[];
  /** Ruta: por dónde pasa el camino. */
  readonly road?: Road;
}

const STRAIGHT: readonly number[] = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const turned = ([x, y, z]: Vec3, m: readonly number[]): Vec3 => {
  const row = (k: 0 | 1 | 2): number => (m[k] ?? 0) * x + (m[k + 3] ?? 0) * y + (m[k + 6] ?? 0) * z;
  return [row(0), row(1), row(2)];
};

const UP: Vec3 = [0, 1, 0];
/** Las que se quedan quietas en su sitio: al salir de ahí conservan su aspecto. */
const STAYS: ReadonlySet<number> = new Set([KIND.dust, KIND.face, KIND.edge, KIND.moving, KIND.halo]);

/** Dónde está cada partícula ahora mismo. */
export function snapshot({
  from,
  to,
  seeds,
  mix,
  angle,
  axis,
  burst,
  time,
  pinch = 0,
  flow = 0,
  turn = STRAIGHT,
  road = NO_ROAD,
}: MorphState): Float32Array {
  const out = new Float32Array(from.length);
  const read = (list: Float32Array, i: number): Vec3 => {
    const p: Vec3 = [list[i] ?? 0, list[i + 1] ?? 0, list[i + 2] ?? 0];
    if (list[i + 3] === KIND.swirl) return spin(p, UP, swirlAngle(p[0], p[2], time));
    if (list[i + 3] === KIND.astro) {
      const wave = astroWave(p[1], time);
      return spin([p[0] * wave, p[1] * wave, p[2] * wave], UP, time * ASTRO_SPIN);
    }
    if (list[i + 3] === KIND.spiral) return turned(spiralMove(p, flow), turn);
    if (list[i + 3] === KIND.disc) return spin(p, UP, time * GALAXY_SPIN);
    if (list[i + 3] === KIND.flow) return roadMove(p, road, time);
    return list[i + 3] === KIND.orbit ? spin(p, axis, angle) : p;
  };
  for (let i = 0; i < from.length; i += 4) {
    const a = read(from, i);
    const b = read(to, i);
    const seed = seeds[i / 4] ?? 0;
    const kind = to[i + 3] ?? 0;
    const e = localProgress(mix, delay(seed, kind));
    const jump = kind === KIND.spark ? sparkJump(b, seed) : ([0, 0, 0] as const);
    const arc = Math.sin(Math.PI * e) * SWIRL * (seed * 2 - 0.4);
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const tight = 1 - pinch * Math.sin(Math.PI * e);
    out[i] = (a[0] + dx * e - dy * arc) * tight + jump[0] * burst;
    out[i + 1] = (a[1] + dy * e + dx * arc) * tight + jump[1] * burst;
    out[i + 2] = (a[2] + (b[2] - a[2]) * e) * tight + jump[2] * burst;
    out[i + 3] = e < 1 ? KIND.moving : kind === KIND.disc ? KIND.star : STAYS.has(kind) ? kind : KIND.moving;
  }
  return out;
}
