/**
 * El fondo de Agentes: rascacielos como los de Nueva York, de noche, vistos desde el río. Es una ciudad en 3D:
 * los edificios conocidos (Empire State, Chrysler, One World Trade, 432 Park…) con sus medidas de verdad
 * (1 unidad = 100 metros) y, alrededor, manzanas de relleno que salen siempre igual. En el ordenador se dibuja en directo (algunas ventanas se
 * encienden y se apagan, y la vista se mueve con el ratón); para el móvil, `peliculas/` guarda una imagen.
 */
import { Geometry, Mesh, Program, RenderTarget, Transform, Triangle, type OGLRenderingContext } from 'ogl';
import type { Renderer } from 'ogl';
import { freeTarget } from './painted';
import { SCREEN_VERT } from './shaders';
import { random } from './shapes';

type Flat = readonly (readonly [x: number, z: number])[];
/** Qué es cada pared: con ventanas, lisa o encendida entera. */
const WALL = { windows: 0, plain: 1, light: 2 } as const;

interface Style {
  /** Cuántas ventanas hay encendidas (0 a 1). */
  readonly lit: number;
  /** Ancho y alto de cada ventana, con su marco. */
  readonly pitch?: readonly [number, number];
  /** Focos que iluminan la fachada desde abajo de cada tramo. */
  readonly flood?: number;
}

class Builder {
  readonly position: number[] = [];
  readonly normal: number[] = [];
  readonly wall: number[] = [];
  readonly style: number[] = [];
  readonly pitch: number[] = [];
  private id = 1;

  next(): void {
    this.id++;
  }

  private triangle(
    points: readonly (readonly [number, number, number])[],
    uv: readonly (readonly [number, number])[],
    kind: number,
    base: number,
    { lit, pitch = [0.04, 0.044], flood = 0 }: Style,
  ): void {
    const [a, b, c] = points.map((p) => [...p]) as [number[], number[], number[]];
    const [p, q] = [b.map((v, i) => v - (a[i] ?? 0)), c.map((v, i) => v - (a[i] ?? 0))];
    const [px = 0, py = 0, pz = 0] = p;
    const [qx = 0, qy = 0, qz = 0] = q;
    const n = [py * qz - pz * qy, pz * qx - px * qz, px * qy - py * qx];
    const len = Math.hypot(...n) || 1;
    points.forEach((point, i) => {
      this.position.push(...point);
      this.normal.push(...n.map((v) => v / len));
      this.wall.push(...(uv[i] ?? [0, 0]), kind, base);
      this.style.push(this.id, lit, flood);
      this.pitch.push(...pitch);
    });
  }

  /** Un tramo de edificio: de una planta a otra, que puede ser más estrecha o estar girada. */
  prism(bottom: Flat, top: Flat, y0: number, y1: number, style: Style, kind: number = WALL.windows): void {
    let u = 0;
    bottom.forEach((a, i) => {
      const j = (i + 1) % bottom.length;
      const [b, c, d] = [bottom[j] ?? a, top[j] ?? a, top[i] ?? a];
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const [A, B, C, D] = [
        [a[0], y0, a[1]],
        [b[0], y0, b[1]],
        [c[0], y1, c[1]],
        [d[0], y1, d[1]],
      ] as const;
      this.triangle([A, B, C], [[u, y0], [u + long, y0], [u + long, y1]], kind, y0, style); // prettier-ignore
      this.triangle([A, C, D], [[u, y0], [u + long, y1], [u, y1]], kind, y0, style); // prettier-ignore
      u += long;
    });
    for (let i = 1; i < top.length - 1; i++) {
      const [a, b, c] = [top[0], top[i], top[i + 1]];
      if (a && b && c)
        this.triangle(
          [
            [a[0], y1, a[1]],
            [b[0], y1, b[1]],
            [c[0], y1, c[1]],
          ],
          [[0, y1], [0, y1], [0, y1]], // prettier-ignore
          kind === WALL.light ? kind : WALL.plain,
          y0,
          style,
        );
    }
  }

  box(x: number, z: number, w: number, d: number, y0: number, y1: number, style: Style, kind?: number): void {
    const plan = rect(x, z, w, d);
    this.prism(plan, plan, y0, y1, style, kind);
  }

  /** Una antena, con su luz roja en la punta. */
  mast(x: number, z: number, y0: number, y1: number, wide: number): void {
    const dark = { lit: 0 };
    this.prism(
      rect(x, z, wide, wide),
      rect(x, z, wide * 0.35, wide * 0.35),
      y0,
      y1,
      { ...dark, flood: -1 },
      WALL.plain,
    );
    this.box(x, z, 0.03, 0.03, y1, y1 + 0.03, { lit: -1 }, WALL.light);
  }
}

/** Una planta rectangular, en el orden que deja las paredes mirando hacia fuera. */
const rect = (x: number, z: number, w: number, d: number): Flat => [
  [x - w / 2, z + d / 2],
  [x + w / 2, z + d / 2],
  [x + w / 2, z - d / 2],
  [x - w / 2, z - d / 2],
];

/* ── Los conocidos ─────────────────────────────────────────────── */

function empireState(b: Builder, x: number, z: number): void {
  b.next();
  const s = { lit: 0.42, pitch: [0.042, 0.05], flood: 0.1 } as const;
  b.box(x, z, 1.25, 0.62, 0, 0.32, s);
  b.box(x, z, 1.02, 0.56, 0.32, 1.02, s);
  b.box(x, z, 0.8, 0.52, 1.02, 1.3, s);
  b.box(x, z, 0.58, 0.46, 1.3, 2.86, s);
  b.box(x, z, 0.66, 0.34, 1.3, 2.7, s);
  // La corona, con sus focos.
  b.box(x, z, 0.48, 0.38, 2.86, 3.04, { ...s, lit: 0.3, flood: 1.5 });
  b.box(x, z, 0.36, 0.3, 3.04, 3.2, { ...s, lit: 0.2, flood: 1.7 });
  b.prism(rect(x, z, 0.17, 0.17), rect(x, z, 0.13, 0.13), 3.2, 3.62, { lit: 0, flood: 2.2 }, WALL.plain);
  b.prism(rect(x, z, 0.13, 0.13), rect(x, z, 0.05, 0.05), 3.62, 3.76, { lit: 0, flood: 2 }, WALL.plain);
  b.mast(x, z, 3.76, 4.43, 0.035);
}

function chrysler(b: Builder, x: number, z: number): void {
  b.next();
  const s = { lit: 0.4, pitch: [0.04, 0.05], flood: 0.05 } as const;
  b.box(x, z, 0.92, 0.7, 0, 0.55, s);
  b.box(x, z, 0.7, 0.6, 0.55, 0.95, s);
  b.box(x, z, 0.46, 0.46, 0.95, 2.32, s);
  // Los arcos de acero, cada uno dentro del anterior.
  let [y, w] = [2.32, 0.44];
  for (const [up, next] of [
    [0.13, 0.38],
    [0.12, 0.31],
    [0.11, 0.24],
    [0.1, 0.17],
    [0.1, 0.1],
  ] as const) {
    b.prism(
      rect(x, z, w, w),
      rect(x, z, next + 0.03, next + 0.03),
      y,
      y + up,
      { lit: 0, flood: 1.9 },
      WALL.plain,
    );
    b.box(x, z, w * 0.92, w + 0.006, y + 0.012, y + 0.03, { lit: 1 }, WALL.light);
    y += up;
    w = next;
  }
  b.prism(rect(x, z, 0.09, 0.09), rect(x, z, 0.006, 0.006), y, 3.24, { lit: 0, flood: 1.6 }, WALL.plain);
}

function oneWorldTrade(b: Builder, x: number, z: number): void {
  b.next();
  const s = { lit: 0.5, pitch: [0.036, 0.044], flood: 0.02 } as const;
  const h = 0.31;
  b.box(x, z, h * 2, h * 2, 0, 0.56, { ...s, lit: 0.2, flood: 0.5 });
  // Ocho triángulos: la planta de arriba está girada 45 grados.
  const low: Flat = [[x - h, z + h], [x, z + h], [x + h, z + h], [x + h, z], [x + h, z - h], [x, z - h], [x - h, z - h], [x - h, z]]; // prettier-ignore
  const k = h * 0.52;
  const high: Flat = [[x - k, z + k], [x, z + h], [x + k, z + k], [x + h, z], [x + k, z - k], [x, z - h], [x - k, z - k], [x - h, z]]; // prettier-ignore
  b.prism(low, high, 0.56, 4.1, s);
  b.prism(high, high, 4.1, 4.17, { lit: 0.8 }, WALL.light);
  b.mast(x, z, 4.17, 5.41, 0.05);
}

function park432(b: Builder, x: number, z: number): void {
  b.next();
  b.box(x, z, 0.3, 0.3, 0, 4.26, { lit: 0.36, pitch: [0.05, 0.05] });
}

function citigroup(b: Builder, x: number, z: number): void {
  b.next();
  const s = { lit: 0.55, pitch: [0.07, 0.044] } as const;
  b.box(x, z, 0.52, 0.52, 0, 2.38, s);
  // El tejado en rampa.
  const h = 0.26;
  b.prism(rect(x, z, 0.52, 0.52), [[x - h, z + h], [x - h + 0.05, z + h], [x - h + 0.05, z - h], [x - h, z - h]], 2.38, 2.79, { lit: 0, flood: 1.3 }, WALL.plain); // prettier-ignore
}

function rockefeller(b: Builder, x: number, z: number): void {
  b.next();
  const s = { lit: 0.46, pitch: [0.04, 0.05], flood: 0.25 } as const;
  b.box(x, z, 0.98, 0.4, 0, 1.9, s);
  b.box(x + 0.05, z, 0.8, 0.36, 1.9, 2.3, s);
  b.box(x + 0.1, z, 0.62, 0.32, 2.3, 2.6, { ...s, flood: 0.7 });
}

function woolworth(b: Builder, x: number, z: number): void {
  b.next();
  const s = { lit: 0.38, pitch: [0.038, 0.05], flood: 0.2 } as const;
  b.box(x, z, 0.9, 0.6, 0, 1.15, s);
  b.box(x, z, 0.4, 0.4, 1.15, 1.9, s);
  b.box(x, z, 0.32, 0.32, 1.9, 2.06, { ...s, flood: 1.4 });
  b.prism(rect(x, z, 0.3, 0.3), rect(x, z, 0.03, 0.03), 2.06, 2.41, { lit: 0, flood: 1.7 }, WALL.plain);
}

function bankTower(b: Builder, x: number, z: number): void {
  b.next();
  const s = { lit: 0.6, pitch: [0.045, 0.044] } as const;
  b.prism(rect(x, z, 0.72, 0.6), rect(x + 0.08, z, 0.46, 0.44), 0, 2.88, s);
  b.mast(x + 0.02, z, 2.88, 3.66, 0.05);
}

/** Las torres finísimas junto al parque. */
function needle(b: Builder, x: number, z: number, high: number): void {
  b.next();
  const s = { lit: 0.42, pitch: [0.05, 0.05] } as const;
  b.box(x, z, 0.2, 0.3, 0, high * 0.72, s);
  b.box(x + 0.02, z, 0.15, 0.24, high * 0.72, high * 0.88, s);
  b.box(x + 0.045, z, 0.09, 0.16, high * 0.88, high, { ...s, flood: 1 });
}

/* ── Y las manzanas de alrededor ───────────────────────────────── */

const KNOWN: readonly (readonly [build: (b: Builder, x: number, z: number) => void, x: number, z: number])[] =
  [
    [empireState, 0.05, -4.2],
    [chrysler, 2.75, -5],
    [oneWorldTrade, -4, -8.6],
    [park432, 4.35, -6.6],
    [citigroup, 1.55, -7],
    [rockefeller, -1.75, -6.4],
    [bankTower, -5.7, -5.2],
    [woolworth, 6.1, -3.6],
    [(b, x, z) => { needle(b, x, z, 4.35); }, -7.2, -7.6], // prettier-ignore
    [(b, x, z) => { needle(b, x, z, 3.9); }, 8.3, -7.4], // prettier-ignore
  ];

function block(b: Builder, rnd: () => number, x: number, z: number, high: number): void {
  b.next();
  const w = 0.42 + 0.4 * rnd();
  const d = 0.42 + 0.3 * rnd();
  const wide = rnd() < 0.3;
  const s: Style = {
    lit: 0.2 + 0.55 * rnd() * rnd() + (rnd() < 0.14 ? 0.3 : 0),
    pitch: wide ? [0.058, 0.038] : [0.032 + 0.012 * rnd(), 0.038 + 0.008 * rnd()],
  };
  const kind = rnd();
  if (kind < 0.42 || high < 0.6) b.box(x, z, w, d, 0, high, s);
  else if (kind < 0.8) {
    // Con escalones, como los de los años 30.
    const [a, c] = [high * (0.42 + 0.2 * rnd()), high * (0.74 + 0.12 * rnd())];
    b.box(x, z, w, d, 0, a, s);
    b.box(x, z, w * 0.76, d * 0.8, a, c, s);
    b.box(x, z, w * 0.5, d * 0.6, c, high, { ...s, flood: rnd() < 0.35 ? 0.8 : 0 });
  } else {
    b.box(x, z, w * 0.8, d * 0.8, 0, high * 0.9, s);
    b.prism(rect(x, z, w * 0.8, d * 0.8), rect(x, z, w * 0.12, d * 0.12), high * 0.9, high * 1.06, { lit: 0, flood: rnd() < 0.5 ? 1 : 0.2 }, WALL.plain); // prettier-ignore
  }
  // En las azoteas: casetas, depósitos de agua y alguna antena.
  if (kind < 0.42) {
    b.box(x + (rnd() - 0.5) * w * 0.4, z, w * 0.34, d * 0.4, high, high + 0.07 + 0.05 * rnd(), { lit: 0 }, WALL.plain); // prettier-ignore
    if (rnd() < 0.5) {
      const at = x + (rnd() - 0.5) * w * 0.6;
      b.box(at, z + d * 0.2, 0.06, 0.06, high + 0.04, high + 0.11, { lit: 0 }, WALL.plain);
      b.prism(rect(at, z + d * 0.2, 0.07, 0.07), rect(at, z + d * 0.2, 0.01, 0.01), high + 0.11, high + 0.15, { lit: 0 }, WALL.plain); // prettier-ignore
    }
  }
  if (high > 1.9 && rnd() < 0.3) b.mast(x, z, high, high + 0.3 + 0.35 * rnd(), 0.025);
}

/** Torres altas sin nombre, para los lados: cada una sale distinta. */
const TALL = [
  [-9.7, -4.8, 2.5],
  [-10.9, -7, 3.1],
  [-12.6, -5.6, 2.2],
  [9.9, -5, 2.35],
  [11.2, -7, 3],
  [12.8, -5.4, 2.1],
] as const;

function city(): Builder {
  const b = new Builder();
  const rnd = random(1931);
  for (const [build, x, z] of KNOWN) build(b, x, z);
  for (const [x, z, high] of TALL) block(b, rnd, x, z, high);
  for (let row = 0; row < 15; row++) {
    const z = -0.5 - row * 0.86;
    for (let col = -30; col <= 30; col++) {
      const x = col * 0.84 + (rnd() - 0.5) * 0.14 + (row % 2) * 0.42;
      const [a, c, tall] = [rnd(), rnd(), rnd()];
      // Los conocidos no se tapan: delante de ellos, solo casas bajas.
      const hides = KNOWN.some(([, kx, kz]) => Math.abs(kx - x) < 0.95 && z > kz + 0.5);
      if (KNOWN.some(([, kx, kz]) => Math.abs(kx - x) < 0.85 && Math.abs(kz - z) < 0.62)) continue;
      const hill = 0.62 + 0.38 * Math.sin(x * 0.75 + 1.1) * Math.cos(x * 0.31);
      let high = 0.34 + (0.3 + Math.min(row, 7) * 0.15) * (0.4 + a * hill) + (tall > 0.86 ? 0.7 * c : 0);
      if (row > 8) high += 0.45 * c;
      if (hides) high = Math.min(high, 0.3 + 0.55 * a);
      block(b, rnd, x, z, high);
    }
  }
  return b;
}

/* ── Cómo se ve ────────────────────────────────────────────────── */

/** Perspectiva hecha a mano: la cámara mira de frente (las torres salen rectas) y la imagen se desplaza. */
const VERT = /* glsl */ `#version 300 es
precision highp float;
in vec3 position, normal, style;
in vec4 wall;
in vec2 pitch;
uniform vec2 uHalfAt, uEye;
uniform float uShore;
out vec3 vAt, vNormal, vStyle;
out vec4 vWall;
out vec2 vPitch;
void main() {
  vAt = position;
  vNormal = normal;
  vWall = wall;
  vStyle = style;
  vPitch = pitch;
  const float FAR = 21.0, EYE = 0.34;
  float w = (FAR - position.z) / FAR;
  // Al moverse la vista, lo que está a la altura del Empire State se queda en su sitio: se mueve lo de delante y lo de detrás.
  const float STAY = 1.0 / 1.2;
  float high = (position.y - EYE - uEye.y) / w + EYE + uEye.y * STAY;
  gl_Position = vec4(((position.x - uEye.x) / w + uEye.x * STAY) / uHalfAt.x * w, (high / uHalfAt.y * 2.0 * (1.0 - uShore) + uShore * 2.0 - 1.0) * w, (w - 1.4) * 0.9 * w, w);
}`;

const FRAG = /* glsl */ `#version 300 es
precision highp float;
in vec3 vAt, vNormal, vStyle;
in vec4 vWall;
in vec2 vPitch;
uniform float uTime;
out vec4 color;
float band(float f, float a, float b, float w) { return smoothstep(a - w, a + w, f) * (1.0 - smoothstep(b - w, b + w, f)); }
float hash(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}
void main() {
  vec3 n = normalize(vNormal);
  float id = vStyle.x, lit = vStyle.y, flood = vStyle.z, y = vWall.y;
  float tone = hash(vec3(id, 2.0, 5.0));
  // Piedra casi negra: la cara de la izquierda recibe la luz del cielo; la de la derecha queda en sombra.
  float face = 0.55 + 0.45 * max(-n.x, 0.0) - 0.30 * max(n.x, 0.0) + 0.5 * max(n.y, 0.0);
  vec3 c = mix(vec3(0.030, 0.006, 0.009), vec3(0.105, 0.017, 0.026), tone) * face;
  // La luz de las calles sube desde abajo.
  c += vec3(0.62, 0.050, 0.075) * (exp(-y * 3.0) * 0.55 + exp(-y * 0.7) * 0.07) * (0.45 + 0.55 * tone) * face;
  // El canto izquierdo, dibujado por la luna: separa cada torre de la de detrás.
  if (n.z > 0.5) c += vec3(0.85, 0.20, 0.23) * exp(-vWall.x * 60.0) * 0.30 * smoothstep(0.1, 1.2, y);
  if (vWall.z < 0.5) {
    vec2 g = vWall.xy / vPitch, cell = floor(g), f = fract(g);
    // Lo que mide un píxel dentro de una ventana: de lejos se funden, y así no parpadean al mover la vista.
    vec2 px = fwidth(g);
    float far1 = smoothstep(0.45, 1.1, max(px.x, px.y));
    float pane = band(f.x, 0.20, 0.80, min(px.x, 0.4) * 0.6) * band(f.y, 0.24, 0.80, min(px.y, 0.4) * 0.6);
    pane = mix(pane, 0.34, far1);
    float pick = hash(vec3(cell, id));
    // Unas pocas ventanas se encienden o se apagan de vez en cuando, cada una a su hora.
    if (hash(vec3(cell, id + 21.0)) < 0.10) pick = fract(pick + floor(uTime * 0.06 + pick * 40.0) * 0.381);
    // Las luces van por zonas: oficinas enteras encendidas y otras a oscuras.
    float zone = hash(vec3(floor(cell * vec2(0.24, 0.42)), id + 9.0));
    float floor1 = step(0.93, hash(vec3(cell.y, id, 3.0))) * 0.6;
    float on = step(pick, lit * (0.25 + 1.5 * zone * zone) + floor1 * lit);
    float power = 0.45 + 1.25 * pow(hash(vec3(cell, id + 4.0)), 2.2);
    float warm = hash(vec3(cell, id + 7.0));
    vec3 lamp = mix(vec3(1.0, 0.42, 0.36), vec3(1.0, 0.86, 0.80), smoothstep(0.2, 0.8, warm));
    if (warm < 0.10) lamp = vec3(1.0, 0.10, 0.14);
    c += lamp * pane * on * power * (0.72 + 0.28 * face);
    c += vec3(0.050, 0.008, 0.013) * pane * (1.0 - on) * face;
    // Los pilares, de abajo arriba: dan altura.
    c *= 0.80 + 0.36 * step(0.80, f.x);
  } else if (vWall.z > 1.5) {
    // Las luces de las antenas, que avisan a los aviones, laten despacio.
    c = lit < 0.0 ? vec3(1.0, 0.05, 0.08) * (1.5 + 0.9 * cos(uTime * 2.1 + id)) : vec3(1.0, 0.72, 0.66) * 1.25;
  }
  // Las antenas, encendidas de arriba abajo.
  if (flood < 0.0) c = vec3(0.62, 0.13, 0.15);
  // Los focos de las coronas: más fuertes abajo de cada tramo.
  c += mix(vec3(0.95, 0.10, 0.14), vec3(1.0, 0.62, 0.56), 0.45) * max(flood, 0.0) * exp(-(y - vWall.w) * 5.0) * (0.35 + 0.65 * face) * 0.62;
  // Aire: lo de detrás se pierde en una bruma granate, más densa abajo.
  float far = clamp(-vAt.z / 13.0, 0.0, 1.0);
  float air = 1.0 - exp(-far * far * 2.1 - far * 0.42);
  vec3 haze = vec3(0.245, 0.020, 0.037) * (0.22 + 0.95 * exp(-y * 0.55));
  color = vec4(mix(c, haze, air * 0.80), 1.0);
}`;

/** La ciudad y, desde la orilla hacia abajo, su reflejo en el agua. */
const WATER = /* glsl */ `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D tCity;
uniform float uShore, uWide, uTall, uTime, uShow;
/** En directo: sin estrellas propias (las pone el motor) y con menos pasadas en el reflejo. */
uniform bool uLive;
out vec4 color;
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
void main() {
  vec4 city = texture(tCity, vUv);
  float x = (vUv.x - 0.5) * uWide;
  // El resplandor de la ciudad en el cielo.
  float up = max(vUv.y - uShore, 0.0) / (1.0 - uShore);
  vec3 sky = vec3(0.250, 0.018, 0.036) * exp(-up * 4.0) * (1.0 - smoothstep(0.55, 0.95, up)) * (0.75 + 0.25 * noise(vec2(x * 0.35, up * 3.0)));
  // Las estrellas, detrás de las torres: pocas grandes y muchas pequeñas.
  for (int k = 0; k < (uLive ? 0 : 2); k++) {
    vec2 g = vec2(x, (vUv.y - uShore) * uWide * uTall) * (k == 0 ? 3.4 : 1.5);
    vec2 cell = floor(g) + float(k) * 57.0;
    vec2 at = vec2(hash(cell), hash(cell + 7.7)) * 0.8 + 0.1;
    float power = hash(cell + 3.1), size = (k == 0 ? 0.030 : 0.020) * (0.6 + 0.6 * power);
    float d = length(fract(g) - at);
    sky += vec3(1.0, 0.90, 0.90) * exp(-d * d / (size * size)) * step(0.45, power) * power * smoothstep(0.16, 0.42, up) * (1.0 - smoothstep(0.52, 0.70, up)) * (k == 0 ? 0.75 : 1.3);
  }
  vec3 c = mix(sky, city.rgb, city.a);
  float solid = city.a;
  if (vUv.y < uShore) {
    float deep = (uShore - vUv.y) / uShore;
    vec3 sum = vec3(0.0);
    float all = 0.0;
    float row = 1.0 / (deep * 0.9 + 0.05);
    float wave = noise(vec2(x * 1.6 * row * 0.35, row * 9.0 + uTime * 0.5)) - 0.5;
    int steps = uLive ? 14 : 40;
    for (int i = 0; i < steps; i++) {
      float t = float(i) / float(steps - 1);
      float reach = deep * uShore * (1.0 + 1.6 * t) + t * 0.05;
      float side = (wave * 0.020 + (noise(vec2(x * 3.0, deep * 46.0 + t * 3.0 + uTime * 0.7)) - 0.5) * 0.010) * deep;
      vec4 s = texture(tCity, vec2(vUv.x + side, uShore + reach));
      float w = 1.0 - t * 0.7;
      sum += (s.a > 0.5 ? s.rgb : vec3(0.02, 0.002, 0.004)) * w;
      all += w;
    }
    float glint = 0.62 + 0.76 * smoothstep(0.35, 0.75, noise(vec2(x * 5.0 * (0.4 + row * 0.12), row * 16.0)));
    c = sum / all * vec3(1.0, 0.55, 0.56) * glint * (1.0 - smoothstep(0.15, 1.0, deep)) * 1.15;
    // La orilla: una línea de luz muy fina.
    c += vec3(0.9, 0.20, 0.22) * exp(-deep * 60.0) * 0.35;
    solid = 1.0;
  }
  if (!uLive) { color = vec4(c, 1.0); return; }
  // En directo, el cielo deja pasar las estrellas del motor, y las torres las tapan.
  gl_FragDepth = solid > 0.5 ? 0.99 : 1.0;
  color = vec4(c, solid) * uShow;
}`;

/** Lo que hace falta para dibujarla en directo. */
export interface CityLive {
  readonly width: number;
  readonly height: number;
  /** Medio ancho de lo que se ve y altura de la orilla (0 a 1). */
  readonly half: number;
  readonly shore: number;
  /** Desde dónde se mira: de lado y de alto. */
  readonly eye: readonly [number, number];
  readonly time: number;
  readonly show: number;
}

const flat = (gl: OGLRenderingContext, live: boolean): object => ({
  depthTest: false,
  depthWrite: live,
  transparent: live,
  cullFace: false,
  ...(live && { depthFunc: gl.ALWAYS, depthTest: true }),
});

export class City {
  private readonly scene = new Transform();
  private target: RenderTarget | null = null;
  private readonly uniforms = {
    uHalfAt: { value: [1, 1] },
    uEye: { value: [0, 0] },
    uShore: { value: 0.2 },
    uTime: { value: 0 },
    uShow: { value: 1 },
    uWide: { value: 2 },
    uTall: { value: 1 },
    uLive: { value: false },
    tCity: { value: null as unknown },
  };
  private readonly water: Mesh;

  constructor(
    private readonly gl: OGLRenderingContext,
    parent: Transform,
    private readonly live = false,
  ) {
    const b = city();
    this.uniforms.uLive.value = live;
    new Mesh(gl, {
      frustumCulled: false,
      geometry: new Geometry(gl, {
        position: { size: 3, data: new Float32Array(b.position) },
        normal: { size: 3, data: new Float32Array(b.normal) },
        wall: { size: 4, data: new Float32Array(b.wall) },
        style: { size: 3, data: new Float32Array(b.style) },
        pitch: { size: 2, data: new Float32Array(b.pitch) },
      }),
      program: new Program(gl, { vertex: VERT, fragment: FRAG, uniforms: this.uniforms, cullFace: false }),
    }).setParent(this.scene);
    const program = new Program(gl, {
      vertex: SCREEN_VERT,
      fragment: WATER,
      uniforms: this.uniforms,
      ...flat(gl, live),
    });
    if (live) program.setBlendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.water = new Mesh(gl, { frustumCulled: false, renderOrder: -1, geometry: new Triangle(gl), program });
    this.water.setParent(parent);
  }

  /** El tamaño del dibujo, lo que abarca y dónde queda la orilla. */
  frame(width: number, height: number, half: number, shore: number): void {
    const { gl, uniforms } = this;
    uniforms.uHalfAt.value = [half, ((half * height) / width) * 2 * (1 - shore)];
    uniforms.uShore.value = shore;
    uniforms.uWide.value = half * 2;
    uniforms.uTall.value = height / width;
    if (this.target?.width === width && this.target.height === height) return;
    if (this.target) freeTarget(gl, this.target);
    const two = gl as unknown as WebGL2RenderingContext;
    this.target = new RenderTarget(gl, {
      width,
      height,
      // Las películas guardan más luz de la que cabe en la pantalla; en directo no hace falta.
      ...(!this.live && { type: two.HALF_FLOAT, internalFormat: two.RGBA16F, format: gl.RGBA }),
      minFilter: gl.LINEAR,
      magFilter: gl.LINEAR,
    });
    uniforms.tCity.value = this.target.texture;
  }

  set visible(on: boolean) {
    this.water.visible = on;
  }

  /** Coloca la vista y la dibuja. */
  play(renderer: Renderer, { width, height, half, shore, eye, time, show }: CityLive): void {
    this.frame(width, height, half, shore);
    this.uniforms.uEye.value = [...eye];
    this.uniforms.uTime.value = time;
    this.uniforms.uShow.value = show;
    this.update(renderer);
  }

  update(renderer: Renderer): void {
    if (!this.target) return;
    this.gl.clearColor(0, 0, 0, 0);
    renderer.render({ scene: this.scene, target: this.target });
  }
}
