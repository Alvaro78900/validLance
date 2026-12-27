/**
 * Tus competidores como grupos de puntos: tú en el centro y cada uno a tu alrededor, con un punto por cada dato
 * que has apuntado. El sitio de cada grupo solo sirve para que quepan todos: no dice nada de ellos.
 */
import type { UniverseData } from './layout';
import { KIND, gauss, put, random, share, type Vec3 } from './shapes';

/** El grupo del centro: tú. */
export const ME_GROUP = 0;

const line = (n: number, y: number): (readonly [number, number])[] =>
  Array.from({ length: n }, (_, i) => [n === 1 ? 0 : -1 + (2 * i) / (n - 1), y] as const);

/** Dónde va cada competidor, de −1 a 1 a lo ancho y a lo alto. */
export function clusterSpots(n: number): readonly (readonly [number, number])[] {
  if (n > 6) {
    const top = Math.ceil((n - 2) / 2);
    return [...line(top, 1), [1, 0], ...line(n - 2 - top, -1).reverse(), [-1, 0]];
  }
  const start = Math.PI / 2 + (n % 2 ? 0 : Math.PI / Math.max(1, n));
  return Array.from({ length: n }, (_, i) => {
    const a = start - (i * Math.PI * 2) / n;
    return [Math.cos(a), Math.sin(a)] as const;
  });
}

/** Cuánto del hueco ocupan (el resto es para los nombres). */
export const CLUSTER_FIT = { x: 0.72, y: 0.56, up: 0.08 } as const;
const SATELLITE = 0.36;

export function clusterNodes({ nodes }: UniverseData, halfW: number, halfH: number): Vec3[] {
  const groups = Math.max(0, ...nodes.map((n) => n.group));
  const spots = clusterSpots(groups);
  const seen = new Map<number, number>();
  const total = new Map<number, number>();
  for (const n of nodes) total.set(n.group, (total.get(n.group) ?? 0) + 1);
  return nodes.map((n): Vec3 => {
    const k = seen.get(n.group) ?? 0;
    seen.set(n.group, k + 1);
    const spot = (n.group === ME_GROUP ? undefined : spots[n.group - 1]) ?? ([0, 0] as const);
    const x = spot[0] * CLUSTER_FIT.x * halfW;
    const y = (spot[1] * CLUSTER_FIT.y + CLUSTER_FIT.up) * halfH;
    // El primero de cada grupo es el competidor; los demás, sus datos, alrededor.
    if (k === 0) return [x, y, 0];
    const a = Math.PI / 2 + n.group + ((k - 1) * Math.PI * 2) / Math.max(1, (total.get(n.group) ?? 2) - 1);
    return [x + Math.cos(a) * SATELLITE, y + Math.sin(a) * SATELLITE, Math.sin(k * 2.4) * 0.12];
  });
}

const CLUSTER_SHARE = 0.07;

/** La nube de cada competidor, y polvo suelto por el resto. */
export function buildClusters(count: number, data: UniverseData, positions: readonly Vec3[]): Float32Array {
  const out = new Float32Array(count * 4);
  const cores = new Map<number, Vec3>();
  data.nodes.forEach((n, i) => {
    const at = positions[i];
    if (at && !cores.has(n.group)) cores.set(n.group, at);
  });
  const rnd = random(57);
  for (let i = 0; i < count; i++) {
    const core = cores.get(Math.floor(share(i) / CLUSTER_SHARE));
    if (core) {
      const r = 0.04 + 0.46 * Math.pow(rnd(), 1.7);
      const a = rnd() * Math.PI * 2;
      put(
        out,
        i,
        [core[0] + Math.cos(a) * r, core[1] + Math.sin(a) * r, core[2] + gauss(rnd) * r * 0.7],
        KIND.halo,
      );
      continue;
    }
    const a = rnd() * Math.PI * 2;
    const r = 0.8 + 5 * Math.pow(rnd(), 0.6);
    put(out, i, [Math.cos(a) * r, Math.sin(a) * r * 1.3, (rnd() - 0.5) * 2.4], KIND.dust);
  }
  return out;
}
