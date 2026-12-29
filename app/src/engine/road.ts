/**
 * El camino de Ruta: un río de luz que pasa por las 5 paradas. Va por donde estén sus tarjetas en la pantalla. La
 * misma cuenta está escrita en el dibujo (`shaders.ts`). Funciones puras.
 */
import { KIND, gauss, put, random, share, type Vec3 } from './shapes';

/** Cuántas paradas hay. */
export const STOPS = 5;
/** Qué parte del camino recorre cada luz por segundo. */
export const ROAD_SPEED = 0.018;

/** Cuánto sigue el camino antes de la primera parada y después de la última (en tramos). */
export const ROAD_TAIL = 0.45;
/** En qué parte del camino queda lo que llevas hecho (0 a 1, de la primera parada a la última). */
export const roadDone = (done: number): number =>
  (done * (STOPS - 1) + ROAD_TAIL) / (STOPS - 1 + ROAD_TAIL * 2);

export type Road = readonly Vec3[];
export const NO_ROAD: Road = Array.from({ length: STOPS }, (_, i): Vec3 => [(i - 2) * 1.6, 0, 0]);

/** Un punto del camino (0: su principio · 1: su final). Pasa justo por todas las paradas, sin esquinas. */
export function roadAt(road: Road, t: number): Vec3 {
  const at = Math.min(1, Math.max(0, t)) * (STOPS - 1 + ROAD_TAIL * 2) - ROAD_TAIL;
  const i = Math.min(STOPS - 2, Math.max(0, Math.floor(at)));
  const k = at - i;
  const end = (n: number): Vec3 => road[Math.min(STOPS - 1, Math.max(0, n))] ?? [0, 0, 0];
  const [a, b, c, d] = [end(i - 1), end(i), end(i + 1), end(i + 2)];
  const mix = (x: 0 | 1 | 2): number =>
    0.5 *
    (2 * b[x] +
      (c[x] - a[x]) * k +
      (2 * a[x] - 5 * b[x] + 4 * c[x] - d[x]) * k * k +
      (3 * b[x] - a[x] - 3 * c[x] + d[x]) * k * k * k);
  return [mix(0), mix(1), mix(2)];
}

const fract = (x: number): number => x - Math.floor(x);

/** Dónde está ahora una luz del camino: `p` es su salida, y lo que se separa de él. */
export function roadMove(p: Vec3, road: Road, time: number): Vec3 {
  const [x, y, z] = roadAt(road, fract(p[0] + time * ROAD_SPEED));
  return [x, y + p[1], z + p[2]];
}

export function buildRoad(count: number): Float32Array {
  const out = new Float32Array(count * 4);
  const rnd = random(23);
  for (let i = 0; i < count; i++) {
    const part = share(i);
    if (part > 0.7) {
      // El resto queda flotando por toda la pantalla.
      put(out, i, [(rnd() - 0.5) * 18, (rnd() - 0.5) * 11, (rnd() - 0.5) * 5], KIND.dust);
      continue;
    }
    const wide = part < 0.2 ? 0.014 : 0.04 + 0.42 * Math.pow(rnd(), 2.4);
    put(out, i, [rnd(), gauss(rnd) * wide, gauss(rnd) * wide * 1.6], KIND.flow);
  }
  return out;
}
