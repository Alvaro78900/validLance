/**
 * Dónde va cada punto del universo de Tu proyecto. Cada zona ocupa su esquina, alrededor del agujero negro, y el
 * mismo punto cae siempre en el mismo sitio (sale de su nombre). Función pura.
 */
import type { Vec3 } from './shapes';

export interface UniverseNode {
  readonly id: string;
  /** En qué grupo va (0 a 3). */
  readonly group: number;
  readonly lit: boolean;
  readonly next: boolean;
}

export interface UniverseData {
  readonly nodes: readonly UniverseNode[];
  readonly links: readonly (readonly [string, string])[];
}

/** Hacia dónde queda cada grupo: arriba izquierda, abajo izquierda, arriba derecha, abajo derecha. */
const CORNER: readonly (readonly [number, number])[] = [
  [-1, 1],
  [-1, -1],
  [1, 1],
  [1, -1],
];

/** Un número de 0 a 1 que sale siempre igual del mismo texto. */
export function chance(text: string, salt: number): number {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const STEPS = 90;

/**
 * Los puntos unidos se atraen y los demás se separan, hasta que la red queda desenredada. Cada grupo se queda en
 * su esquina y nadie pisa el agujero negro. `halfW` y `halfH`: del centro al borde, en unidades del universo.
 * `label`: a partir de ahí, en la esquina, va el nombre de la zona y no puede haber puntos.
 */
export function layoutNodes(
  { nodes, links }: UniverseData,
  halfW: number,
  halfH: number,
  label: readonly [number, number] = [Infinity, Infinity],
): Vec3[] {
  const index = new Map(nodes.map((n, i) => [n.id, i]));
  const total = new Map<number, number>();
  for (const n of nodes) total.set(n.group, (total.get(n.group) ?? 0) + 1);
  const seen = new Map<number, number>();
  // Se calcula como si todas las esquinas fueran la de arriba a la derecha, y al final se reflejan.
  const at = nodes.map((n) => {
    const k = seen.get(n.group) ?? 0;
    seen.set(n.group, k + 1);
    const angle = (0.08 + (0.84 * (k + 0.5)) / (total.get(n.group) ?? 1)) * (Math.PI / 2);
    const reach = 0.55 + 0.4 * chance(n.id, 1);
    return { x: Math.cos(angle) * halfW * reach, y: Math.sin(angle) * halfH * reach, group: n.group };
  });
  const same = links.flatMap(([a, b]) => {
    const [p, q] = [at[index.get(a) ?? -1], at[index.get(b) ?? -1]];
    return p && q && p.group === q.group ? [[p, q] as const] : [];
  });
  const room = (halfW - 0.5) * (halfH - 0.5);
  for (let step = 0; step < STEPS; step++) {
    const cool = 0.16 * (1 - step / STEPS);
    at.forEach((p, i) => {
      const gap = Math.sqrt(room / (total.get(p.group) ?? 1)) * 0.95;
      for (let j = i + 1; j < at.length; j++) {
        const q = at[j];
        if (q?.group !== p.group) continue;
        const [dx, dy] = [p.x - q.x || 0.01, p.y - q.y];
        const d = Math.hypot(dx, dy);
        const push = (Math.max(0, gap - d) / d) * cool * 1.6;
        p.x += dx * push;
        p.y += dy * push;
        q.x -= dx * push;
        q.y -= dy * push;
      }
    });
    for (const [p, q] of same) {
      const [dx, dy] = [q.x - p.x, q.y - p.y];
      const pull = Math.min(1, Math.hypot(dx, dy)) * cool * 0.5;
      p.x += dx * pull;
      p.y += dy * pull;
      q.x -= dx * pull;
      q.y -= dy * pull;
    }
    for (const p of at) {
      const core = Math.hypot(p.x / 1.75, p.y / 1.05);
      if (core < 1) {
        p.x /= Math.max(core, 0.3);
        p.y /= Math.max(core, 0.3);
      }
      p.x = Math.min(halfW - 0.18, Math.max(0.3, p.x));
      p.y = Math.min(halfH - 0.18, Math.max(0.22, p.y));
      if (p.x > label[0]) p.y = Math.min(p.y, label[1]);
    }
  }
  return at.map((p, i): Vec3 => {
    const [sx, sy] = CORNER[p.group] ?? [1, 1];
    return [sx * p.x, sy * p.y, (chance(nodes[i]?.id ?? '', 2) - 0.5) * 1.5];
  });
}
