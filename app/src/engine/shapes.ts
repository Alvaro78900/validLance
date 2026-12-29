/**
 * Las formas que dibujan las partículas. Cada una es una lista de puntos `x, y, z, tipo`.
 * Son funciones puras: las mismas semillas dan siempre la misma forma.
 */

/** Qué es cada partícula: decide su tamaño, su luz y si gira con la órbita. */
export const KIND = {
  dust: 0,
  face: 1,
  edge: 2,
  orbit: 3,
  moving: 4,
  spark: 5,
  swirl: 6,
  halo: 7,
  astro: 8,
  spiral: 10,
  violet: 11,
  ember: 12,
  disc: 13,
  flow: 14,
  /** Una estrella que acaba de salir de la galaxia: ya no gira, pero conserva su tamaño y su luz. */
  star: 15,
} as const;

export type Vec3 = readonly [number, number, number];

/** Números al azar con semilla (mulberry32). */
export function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ── La V del logo ─────────────────────────────────────────────── */

type Vec2 = readonly [number, number];

/** Contorno del logo (icon-512.png), centrado y con la mitad de su ancho = 1. */
export const V_OUTLINE: readonly Vec2[] = [
  [-1, 1],
  [-0.4, 0.81],
  [0, 0],
  [0.4, 0.81],
  [1, 1],
  [0, -1],
];

const DEPTH = 0.24;
const BEVEL = 0.06;
const RIDGE = 0.2;
/** La V está girada un poco para que se vea su grosor. */
const TURN_Y = -0.42;
const TURN_X = 0.1;

function turn([x, y, z]: Vec3): Vec3 {
  const x1 = x * Math.cos(TURN_Y) + z * Math.sin(TURN_Y);
  const z1 = z * Math.cos(TURN_Y) - x * Math.sin(TURN_Y);
  return [x1, y * Math.cos(TURN_X) - z1 * Math.sin(TURN_X), y * Math.sin(TURN_X) + z1 * Math.cos(TURN_X)];
}

/** El contorno metido hacia dentro `d`: es el borde de la cara de delante, que deja ver el bisel. */
function inset(points: readonly Vec2[], d: number): Vec2[] {
  const n = points.length;
  const at = (i: number): Vec2 => points[(i + n) % n] ?? [0, 0];
  const line = (a: Vec2, b: Vec2): { p: Vec2; dir: Vec2 } => {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy);
    // El contorno va en el sentido de las agujas del reloj: hacia dentro es a la derecha.
    return { p: [a[0] + (dy / len) * d, a[1] - (dx / len) * d], dir: [dx / len, dy / len] };
  };
  return points.map((_, i) => {
    const l1 = line(at(i - 1), at(i));
    const l2 = line(at(i), at(i + 1));
    const cross = l1.dir[0] * l2.dir[1] - l1.dir[1] * l2.dir[0];
    const t = ((l2.p[0] - l1.p[0]) * l2.dir[1] - (l2.p[1] - l1.p[1]) * l2.dir[0]) / cross;
    return [l1.p[0] + l1.dir[0] * t, l1.p[1] + l1.dir[1] * t];
  });
}

/** Los triángulos de la V maciza: cara con arista en el centro, bisel, lados y espalda. */
export function vTriangles(): Vec3[] {
  const outer = V_OUTLINE;
  const inner = inset(outer, BEVEL);
  // La cara se levanta hacia la línea del centro: por eso cada brazo recibe la luz distinta.
  const lift = (p: Vec2): number => DEPTH + RIDGE * (1 - Math.min(1, Math.abs(p[0])));
  const front = inner.map((p): Vec3 => [p[0], p[1], lift(p)]);
  const rim = outer.map((p): Vec3 => [p[0], p[1], lift(p) - BEVEL * 1.1]);
  const back = outer.map((p): Vec3 => [p[0], p[1], -DEPTH]);
  const out: Vec3[] = [];
  const pick = (list: readonly Vec3[], i: number): Vec3 => list[i % list.length] ?? [0, 0, 0];
  const face = (list: readonly Vec3[], a: number, b: number, c: number): void => {
    out.push(pick(list, a), pick(list, b), pick(list, c));
  };
  for (const list of [front, back]) {
    face(list, 0, 1, 2);
    face(list, 0, 2, 5);
    face(list, 2, 3, 4);
    face(list, 2, 4, 5);
  }
  for (const [a, b] of [
    [front, rim],
    [rim, back],
  ] as const) {
    for (let i = 0; i < outer.length; i++) {
      out.push(pick(a, i), pick(a, i + 1), pick(b, i));
      out.push(pick(a, i + 1), pick(b, i + 1), pick(b, i));
    }
  }
  return out.map(turn);
}

/** Las tres puntas de la V con la dirección de su brazo: de ahí salen los haces de luz. */
export const BEAMS: readonly (readonly [base: Vec3, tip: Vec3])[] = [
  [turn([-0.35, 0.2, DEPTH]), turn([-0.74, 0.92, DEPTH])],
  [turn([0.35, 0.2, DEPTH]), turn([0.74, 0.92, DEPTH])],
  [turn([0, -0.2, DEPTH]), turn([0, -0.98, DEPTH])],
];

/* ── La órbita ─────────────────────────────────────────────────── */

const TILT = (17 * Math.PI) / 180;
const ROLL = (-15 * Math.PI) / 180;
export const ORBIT_RADIUS = 1.5;

/** Los tres ejes de la órbita inclinada: dos dentro de su plano y el que la atraviesa. */
export function orbitAxes(): { readonly u: Vec3; readonly v: Vec3; readonly n: Vec3 } {
  const [cr, sr, ct, st] = [Math.cos(ROLL), Math.sin(ROLL), Math.cos(TILT), Math.sin(TILT)];
  return { u: [cr, sr, 0], v: [sr * st, -cr * st, ct], n: [-sr * ct, cr * ct, st] };
}

/** Un punto de la órbita: ángulo, separación del centro del anillo y altura sobre su plano. */
export function orbitPoint(angle: number, off: number, height: number): Vec3 {
  const { u, v, n } = orbitAxes();
  const a = Math.cos(angle) * (ORBIT_RADIUS + off);
  const b = Math.sin(angle) * (ORBIT_RADIUS + off);
  return [
    a * u[0] + b * v[0] + height * n[0],
    a * u[1] + b * v[1] + height * n[1],
    a * u[2] + b * v[2] + height * n[2],
  ];
}

/** Una piedra: icosaedro (20 caras) con las puntas movidas. Cada fragmento la estira y la gira a su manera. */
export function rockTriangles(): Vec3[] {
  const g = (1 + Math.sqrt(5)) / 2;
  const tips: Vec3[] = [];
  for (const a of [1, -1]) {
    for (const b of [g, -g]) tips.push([0, a, b], [a, b, 0], [b, 0, a]);
  }
  const rnd = random(3);
  const moved = tips.map((p): Vec3 => {
    const k = (0.72 + rnd() * 0.5) / Math.hypot(1, g);
    return [p[0] * k, p[1] * k, p[2] * k];
  });
  const near = (a: number, b: number): boolean => {
    const [p, q] = [tips[a], tips[b]];
    return p !== undefined && q !== undefined && Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 2.01;
  };
  const out: Vec3[] = [];
  for (let i = 0; i < 12; i++)
    for (let j = i + 1; j < 12; j++)
      for (let k = j + 1; k < 12; k++)
        if (near(i, j) && near(j, k) && near(i, k))
          for (const t of [i, j, k]) out.push(moved[t] ?? [0, 0, 0]);
  return out;
}

/* ── Formas completas ──────────────────────────────────────────── */

export type ShapeName = 'dispersas' | 'inicio' | 'polvo' | 'agujero';

/** Reparte los tipos por igual en cualquier trozo de la lista: así, con menos partículas, la forma es la misma. */
export const share = (i: number): number => (i * 0.6180339887498949) % 1;

export function put(out: Float32Array, i: number, p: Vec3, kind: number): void {
  out[i * 4] = p[0];
  out[i * 4 + 1] = p[1];
  out[i * 4 + 2] = p[2];
  out[i * 4 + 3] = kind;
}

/** Nube desordenada, más densa hacia el centro cuanto mayor es `pull`. */
function cloud(rnd: () => number, spread: number, pull = 0.62): Vec3 {
  const angle = rnd() * Math.PI * 2;
  const r = spread * Math.pow(rnd(), pull);
  return [Math.cos(angle) * r, Math.sin(angle) * r * 1.15, (rnd() - 0.5) * spread * 0.9];
}

function inTriangle(a: Vec3, b: Vec3, c: Vec3, rnd: () => number): Vec3 {
  let s = rnd();
  let t = rnd();
  if (s + t > 1) [s, t] = [1 - s, 1 - t];
  const mix = (k: 0 | 1 | 2): number => a[k] + (b[k] - a[k]) * s + (c[k] - a[k]) * t;
  return [mix(0), mix(1), mix(2)];
}

/** Un punto al azar en las líneas que dibujan la V (contorno y arista del centro). */
function onEdge(rnd: () => number): Vec3 {
  const lines: (readonly [Vec2, Vec2])[] = V_OUTLINE.map((p, i) => [
    p,
    V_OUTLINE[(i + 1) % V_OUTLINE.length] ?? p,
  ]);
  lines.push([
    [0, 0],
    [0, -1],
  ]);
  const lengths = lines.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]));
  let at = rnd() * lengths.reduce((x, y) => x + y, 0);
  let k = 0;
  while (k < lines.length - 1 && at > (lengths[k] ?? 0)) at -= lengths[k++] ?? 0;
  const [a, b] = lines[k] ?? [
    [0, 0],
    [0, 0],
  ];
  const t = Math.min(1, at / (lengths[k] ?? 1));
  const x = a[0] + (b[0] - a[0]) * t;
  const y = a[1] + (b[1] - a[1]) * t;
  const blur = (): number => (rnd() - 0.5) * 0.012;
  return turn([
    x + blur(),
    y + blur(),
    DEPTH + RIDGE * (1 - Math.abs(x)) - (k < V_OUTLINE.length ? BEVEL * 1.1 : 0) + 0.012,
  ]);
}

/** Las chispas esperan en el contorno, sobre todo en las puntas, hasta que la V se enciende. */
function onSpark(rnd: () => number): Vec3 {
  if (rnd() < 0.6) return onEdge(rnd);
  const [, tip] = BEAMS[Math.floor(rnd() * BEAMS.length)] ?? [];
  const blur = (): number => (rnd() + rnd() - 1) * 0.018;
  return tip ? [tip[0] + blur(), tip[1] + blur(), tip[2]] : onEdge(rnd);
}

export const gauss = (rnd: () => number): number => (rnd() + rnd() + rnd() - 1.5) / 1.5;

/** Polvo que gira alrededor del agujero negro: casi todo en el plano del disco y algo en una nube a su alrededor. */
function aroundHole(rnd: () => number, part: number): Vec3 {
  const a = rnd() * Math.PI * 2;
  if (part < 0.62) {
    const r = 0.75 + 1.5 * Math.pow(rnd(), 1.3);
    return [Math.cos(a) * r, gauss(rnd) * 0.05 * r, Math.sin(a) * r];
  }
  const r = 0.95 + 1.35 * Math.pow(rnd(), 1.6);
  const y = rnd() * 2 - 1;
  const flat = Math.sqrt(1 - y * y);
  return [Math.cos(a) * flat * r, y * r * 0.8, Math.sin(a) * flat * r];
}

/** Cuánto ha girado el polvo a esa distancia: cuanto más cerca, más deprisa. */
export const swirlAngle = (x: number, z: number, time: number): number =>
  time * 0.42 * Math.pow(Math.max(0.5, Math.hypot(x, z)), -1.5);

/** La esfera de puntos de Astro: gira despacio y la recorren ondas. */
export const ASTRO_SPIN = 0.35;
export const astroWave = (y: number, time: number): number => 1 + 0.045 * Math.sin(time * 2.4 - y * 9);

export function buildShape(name: ShapeName, count: number, seed = 7): Float32Array {
  const out = new Float32Array(count * 4);
  const rnd = random(seed + name.length);
  if (name === 'dispersas') {
    for (let i = 0; i < count; i++) put(out, i, cloud(rnd, 2.7, 0.72), KIND.dust);
    return out;
  }
  if (name === 'polvo') {
    for (let i = 0; i < count; i++) put(out, i, cloud(rnd, 6), KIND.dust);
    return out;
  }
  if (name === 'agujero') {
    for (let i = 0; i < count; i++) put(out, i, aroundHole(rnd, share(i)), KIND.swirl);
    return out;
  }
  const front = vTriangles().slice(0, 12);
  for (let i = 0; i < count; i++) {
    const part = share(i);
    if (part < 0.05) put(out, i, cloud(rnd, 3.4), KIND.dust);
    else if (part < 0.17) put(out, i, onSpark(rnd), KIND.spark);
    else if (part < 0.42) {
      const k = Math.floor(rnd() * 4) * 3;
      const [a, b, c] = [front[k], front[k + 1], front[k + 2]];
      if (a && b && c) put(out, i, inTriangle(a, b, c, rnd), KIND.face);
    } else if (part < 0.62) put(out, i, onEdge(rnd), KIND.edge);
    else put(out, i, orbitPoint(rnd() * Math.PI * 2, gauss(rnd) * 0.26, gauss(rnd) * 0.075), KIND.orbit);
  }
  return out;
}
