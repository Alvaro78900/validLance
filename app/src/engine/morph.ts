/**
 * Cómo viaja cada partícula de una forma a otra. La misma cuenta está escrita en el dibujo (`shaders.ts`);
 * aquí sirve para saber dónde está cada una si la pantalla cambia a mitad de camino: el viaje nuevo sale
 * de ahí, sin saltos.
 */
import { KIND, type Vec3 } from './shapes';

/** Cuánto se reparten las salidas: unas partículas arrancan antes y otras después. */
export const STAGGER = 0.55;
/** Cuánto se curva el camino. */
export const SWIRL = 0.22;

export function localProgress(mix: number, seed: number): number {
  const t = Math.min(1, Math.max(0, mix * (1 + STAGGER) - seed * STAGGER));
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

export interface MorphState {
  readonly from: Float32Array;
  readonly to: Float32Array;
  readonly seeds: Float32Array;
  readonly mix: number;
  readonly angle: number;
  readonly axis: Vec3;
}

/** Dónde está cada partícula ahora mismo. */
export function snapshot({ from, to, seeds, mix, angle, axis }: MorphState): Float32Array {
  const out = new Float32Array(from.length);
  const read = (list: Float32Array, i: number): Vec3 => {
    const p: Vec3 = [list[i] ?? 0, list[i + 1] ?? 0, list[i + 2] ?? 0];
    return list[i + 3] === KIND.orbit ? spin(p, axis, angle) : p;
  };
  for (let i = 0; i < from.length; i += 4) {
    const a = read(from, i);
    const b = read(to, i);
    const seed = seeds[i / 4] ?? 0;
    const e = localProgress(mix, seed);
    const arc = Math.sin(Math.PI * e) * SWIRL * (seed * 2 - 0.4);
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    out[i] = a[0] + dx * e - dy * arc;
    out[i + 1] = a[1] + dy * e + dx * arc;
    out[i + 2] = a[2] + (b[2] - a[2]) * e;
    out[i + 3] = e >= 1 && to[i + 3] !== KIND.orbit ? (to[i + 3] ?? 0) : KIND.moving;
  }
  return out;
}
