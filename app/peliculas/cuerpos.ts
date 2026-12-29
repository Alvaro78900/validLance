/**
 * Los cuerpos del móvil que se dibujan punto a punto: la espiral de Compite, Astro,
 * Orión, la reunión de Comunidad y las estrellas Público y Precio. El tiempo solo entra dando vueltas en
 * círculo dentro del ruido: el final del bucle es exactamente el principio.
 */
import { STAR } from '../src/engine/bodies';
import { ORION, PAINT as COMMON, PEOPLE } from '../src/engine/worlds';
import { random } from '../src/engine/shapes';

/** Lo que va detrás de las estrellas de la espiral: el gas de los brazos, muy tenue. */
const SPIRAL_GAS = /* glsl */ `${COMMON}
void main() {
  vec2 s = at();
  // Del plano de la pantalla al del disco, inclinado.
  float cr = 0.966, sr = 0.259;
  vec2 q = vec2(s.x * cr + s.y * sr, (-s.x * sr + s.y * cr) / 0.5);
  float r = length(q);
  float a = atan(q.y, q.x);
  float lr = log(r + 0.03);
  float warp = fbm(vec3(q * 2.2, 0.5) + walk(0.12, 0.0), 4) - 0.5;
  float wave = a + lr * 2.8 + warp * 0.9;
  float arm = pow(0.5 + 0.5 * cos(2.0 * wave), 2.2);
  vec2 fold = q * 5.4 + (vec2(fbm(vec3(q * 3.1, 4.0), 3), fbm(vec3(q * 3.1, 9.0), 3)) - 0.5) * 3.0;
  float knot = fbm(vec3(fold, 1.7) + walk(0.12, 2.0), 6);
  float lane = pow(0.5 + 0.5 * cos(2.0 * wave - 1.5), 7.0) * smoothstep(0.15, 0.4, r);
  float gas = arm * smoothstep(0.34, 0.78, knot) * exp(-r * r * 1.7) * (1.0 - 0.85 * lane);
  vec3 c = mix(vec3(0.34, 0.012, 0.05), vec3(0.86, 0.07, 0.15), smoothstep(0.4, 0.75, knot)) * gas * 1.15;
  // El corazón: la luz de las estrellas, cada vez más juntas. Sin borde y achatado como el disco: no es una bola.
  float bulge = length(vec2(q.x, q.y * 0.66));
  c += vec3(0.95, 0.20, 0.24) * exp(-bulge * 7.5) * 0.62 + vec3(0.40, 0.015, 0.05) * exp(-r * r * 4.5) * 0.30;
  c += vec3(1.0, 0.80, 0.77) * exp(-bulge * 16.0) * 1.15;
  color = vec4(c, 1.0);
}`;

/** Astro: un mundo oscuro con la lava asomando por las grietas, iluminado desde arriba a la izquierda. */
const ASTRO = /* glsl */ `${COMMON}
float ground(vec3 p) {
  vec3 w = bend(p * 1.5, 0.07, 0.0);
  return fbm(p * 2.3 + w * 1.5, 6);
}
void main() {
  vec2 q = at();
  float r = length(q);
  vec3 c = vec3(0.0);
  vec3 key = normalize(vec3(-0.62, 0.66, 0.44));
  if (r < 1.0) {
    vec3 n = vec3(q, sqrt(1.0 - r * r));
    vec3 p = tilt(0.25, 0.7) * n;
    float h = ground(p);
    // El relieve sale de cómo cambia la altura alrededor.
    vec3 g = vec3(ground(p + vec3(0.012, 0.0, 0.0)), ground(p + vec3(0.0, 0.012, 0.0)), ground(p + vec3(0.0, 0.0, 0.012))) - h;
    vec3 m = normalize(n - transpose(tilt(0.25, 0.7)) * (g - dot(g, p) * p) * 14.0);
    float lit = max(dot(m, key), 0.0), soft = max(dot(n, key), 0.0);
    vec3 w = bend(p * 1.9 + 4.0, 0.12, 1.0);
    float crack = ridge(fbm(p * 1.75 + w * 1.9 + walk(0.06, 2.0), 5), 16.0);
    float vein = ridge(fbm(p * 4.3 + w * 2.6 + walk(0.08, 4.0), 4), 14.0);
    float pulse = 0.72 + 0.28 * sin(uLoop * TAU + fbm(p * 1.4, 2) * 14.0);
    vec3 rock = mix(vec3(0.050, 0.005, 0.010), vec3(0.42, 0.030, 0.060), smoothstep(0.36, 0.70, h));
    c = rock * (0.05 + 1.65 * lit * (0.35 + 0.65 * soft));
    float heat = (crack + vein * 0.42) * pulse * smoothstep(0.66, 0.40, h);
    c += mix(vec3(0.95, 0.05, 0.10), vec3(1.0, 0.74, 0.66), clamp(heat * 0.9, 0.0, 1.0)) * heat * 1.55;
    vec3 half1 = normalize(key + vec3(0.0, 0.0, 1.0));
    c += vec3(1.0, 0.62, 0.62) * pow(max(dot(m, half1), 0.0), 28.0) * 0.20;
    float rim = pow(1.0 - n.z, 3.2);
    c += vec3(1.0, 0.16, 0.22) * rim * (0.30 + 0.95 * smoothstep(-0.5, 0.8, dot(n, key)));
  }
  float out1 = max(r - 1.0, 0.0);
  float side = 0.35 + 0.65 * smoothstep(-0.9, 0.9, dot(normalize(q + 1e-5), key.xy));
  float a = atan(q.y, q.x);
  float tongue = fbm(vec3(cos(a), sin(a), 0.0) * 2.4 + walk(0.22, 0.0), 4);
  if (r > 1.0) c += vec3(0.95, 0.09, 0.15) * exp(-out1 * (15.0 - 9.0 * tongue)) * 0.42 * side;
  c += vec3(1.0, 0.48, 0.48) * exp(-abs(r - 1.0) * 110.0) * 0.42 * side;
  color = vec4(c, 1.0);
}`;

/** Las dos estrellas de Compite, con el dibujo del motor. */
const star = (dark: string, mid: string, hot: string): string =>
  STAR.replace('in vec2 vPx;', 'in vec2 vUv;\nuniform float uLoop, uAspect, uHalf;')
    .replace(/uniform vec2 uCenter;[\s\S]*?uniform float uReveal, uShow, uPower;/, '')
    .replace('uniform float uTime, uFlow, uScale;', '')
    .replace(
      'const float SECTOR',
      `const vec3 uDark = ${dark}, uMid = ${mid}, uHot = ${hot};\nconst float uReveal = 1.0, uShow = 1.0, uPower = 0.8, uTime = 2.2;\nconst float SECTOR`,
    )
    .replace('(vPx - uCenter) / uR', '(vUv * 2.0 - 1.0) * vec2(uHalf, uHalf / uAspect)');

export interface Layer {
  readonly fragment: string;
  /** Cómo se suma a lo que hay debajo. */
  readonly over?: boolean;
}

export const BODIES = {
  espiral: { layers: [{ fragment: SPIRAL_GAS }] },
  astro: { layers: [{ fragment: ASTRO }] },
  orion: { layers: [{ fragment: ORION }] },
  comunidad: { layers: [{ fragment: PEOPLE }] },
  publico: {
    layers: [{ fragment: star('vec3(0.16,0.02,0.30)', 'vec3(0.46,0.12,0.72)', 'vec3(0.93,0.70,1.0)') }],
  },
  precio: {
    layers: [{ fragment: star('vec3(0.24,0.01,0.03)', 'vec3(0.72,0.06,0.10)', 'vec3(1.0,0.66,0.62)') }],
  },
} as const satisfies Record<string, { readonly layers: readonly Layer[]; readonly top?: readonly Layer[] }>;
export type BodyName = keyof typeof BODIES;
export const isBody = (name: string): name is BodyName => name in BODIES;

/* ── La espiral: miles de estrellas que giran, con unos brazos que no se mueven del sitio ── */

const TURNS = 18;
const ROWS = 12000;

/** Cada estrella acaba el bucle donde, y como, empezó la siguiente de su fila (igual que las piedras de la V). */
export const SPIRAL_COUNT = TURNS * ROWS;
export function spiralData(): { readonly from: Float32Array; readonly to: Float32Array } {
  const rnd = random(41);
  const from = new Float32Array(SPIRAL_COUNT * 4);
  const to = new Float32Array(SPIRAL_COUNT * 4);
  let i = 0;
  for (let row = 0; row < ROWS; row++) {
    const at = rnd();
    const radius = 0.02 + 1.11 * Math.pow(rnd(), 0.8);
    const big = Math.pow(rnd(), 26);
    const all = Array.from({ length: TURNS }, () => [
      at + (rnd() - 0.5) * 0.4,
      radius * (1 + (rnd() - 0.5) * 0.09),
      (rnd() + rnd() - 1) * 0.045 * (1.2 - radius * 0.6),
      Math.floor(rnd() * 64) + Math.min(0.99, big * (0.5 + rnd())),
    ]);
    for (let s = 0; s < TURNS; s++, i++) {
      const [a, b] = [all[s], all[(s + 1) % TURNS]];
      if (!a || !b) continue;
      const step = (Math.PI * 2) / TURNS;
      from.set([(s + (a[0] ?? 0)) * step, a[1] ?? 0, a[2] ?? 0, a[3] ?? 0], i * 4);
      to.set([(s + 1 + (b[0] ?? 0)) * step, b[1] ?? 0, b[2] ?? 0, b[3] ?? 0], i * 4);
    }
  }
  return { from, to };
}

export const DUST_VERT = /* glsl */ `#version 300 es
precision highp float;
in vec2 corner;
in vec4 from, to;
uniform float uLoop, uAspect, uHalf;
out vec2 vAt;
out vec3 vLight;
void main() {
  float a = mix(from.x, to.x, uLoop), r = mix(from.y, to.y, uLoop), h = mix(from.z, to.z, uLoop);
  float big = mix(fract(from.w), fract(to.w), uLoop);
  float tone = mix(floor(from.w), floor(to.w), uLoop) / 64.0;
  // Los brazos son una zona con más luz: las estrellas los cruzan, como en una galaxia de verdad.
  float wave = a + log(r + 0.03) * 2.8;
  float arm = pow(0.5 + 0.5 * cos(2.0 * wave), 3.2);
  float light = (0.10 + 1.0 * arm) * smoothstep(1.16, 0.55, r) * (0.35 + 0.65 * tone);
  vec2 d = vec2(cos(a), sin(a)) * r;
  vec2 s = vec2(d.x * 0.966 - d.y * 0.5 * 0.259 + h * 0.2, d.x * 0.259 + d.y * 0.5 * 0.966 + h * 0.85);
  // Hacia el centro, más pequeñas y más juntas.
  float size = (0.0011 + 0.0052 * big + 0.0007 * tone) * mix(0.42, 1.0, smoothstep(0.02, 0.5, r));
  vAt = corner;
  vec3 warm = mix(vec3(0.80, 0.045, 0.10), vec3(1.0, 0.50, 0.50), smoothstep(0.55, 0.95, tone));
  warm = mix(warm, vec3(1.0, 0.92, 0.90), smoothstep(0.62, 0.14, r) * 0.62 + big * 0.7);
  vLight = warm * light * (0.075 + 1.9 * big);
  gl_Position = vec4((s + corner * size * 2.2) / vec2(uHalf, uHalf / uAspect), 0.0, 1.0);
}`;
export const DUST_FRAG = /* glsl */ `#version 300 es
precision highp float;
in vec2 vAt;
in vec3 vLight;
out vec4 color;
void main() { color = vec4(vLight * exp(-dot(vAt, vAt) * 4.8), 0.0); }`;
