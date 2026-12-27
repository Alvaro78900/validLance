/**
 * Los cuerpos del móvil que se dibujan punto a punto: la esfera de energía y la espiral de Compite, Astro,
 * Orión, la reunión de Comunidad y las estrellas Público y Precio. El tiempo solo entra dando vueltas en
 * círculo dentro del ruido: el final del bucle es exactamente el principio.
 */
import { STAR } from '../src/engine/bodies';
import { random } from '../src/engine/shapes';

const COMMON = /* glsl */ `#version 300 es
precision highp float;
in vec2 vUv;
uniform float uLoop, uAspect, uHalf;
out vec4 color;
const float TAU = 6.2831853;
float hash(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}
float noise(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(
    mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
    f.z);
}
float fbm(vec3 p, int n) {
  float v = 0.0, a = 0.5, all = 0.0;
  for (int i = 0; i < n; i++) { v += a * noise(p); all += a; p = p * 2.03 + 17.1; a *= 0.5; }
  return v / all;
}
/** Un paseo en círculo: vuelve al mismo sitio al acabar el bucle. */
vec3 walk(float r, float phase) { float a = uLoop * TAU + phase; return r * vec3(cos(a), sin(a), 0.6 * sin(a + 1.3)); }
vec3 bend(vec3 p, float r, float ph) {
  return vec3(fbm(p + walk(r, ph), 3), fbm(p + 11.7 + walk(r, ph + 2.1), 3), fbm(p + 23.4 + walk(r, ph + 4.2), 3)) - 0.5;
}
float ridge(float f, float k) { return pow(max(1.0 - abs(f * 2.0 - 1.0), 0.0), k); }
mat3 tilt(float x, float y) {
  float a = cos(x), b = sin(x), c = cos(y), d = sin(y);
  return mat3(c, 0.0, -d, 0.0, 1.0, 0.0, d, 0.0, c) * mat3(1.0, 0.0, 0.0, 0.0, a, b, 0.0, -b, a);
}
vec2 at() { return (vUv * 2.0 - 1.0) * vec2(uHalf, uHalf / uAspect); }
`;

/** `pace`: lo deprisa que se mueve. Plasma celeste: hilos de luz en varias capas, unas dentro de otras, para que se note el fondo. */
const plasma = (pace: number): string => /* glsl */ `
const float PACE = ${pace.toFixed(2)};
float threads(vec3 n, float seed) {
  vec3 p = tilt(0.35, 0.5) * n + seed;
  vec3 w = bend(p * 1.35, 0.17 * PACE, seed);
  vec3 w2 = bend(p * 3.1 + w * 1.6, 0.15 * PACE, seed + 1.0);
  float f = fbm(p * 1.55 + w * 2.5 + w2 * 0.5 + walk(0.12 * PACE, seed), 4);
  float g = fbm(p * 3.4 + w * 3.2 + w2 * 1.1, 3);
  return ridge(f, 22.0) + 0.24 * ridge(g, 18.0) + 0.07 * ridge(f, 4.0);
}
vec3 plasma(vec2 q) {
  float r = length(q);
  vec3 deep = vec3(0.02, 0.16, 0.44), sky = vec3(0.10, 0.52, 1.0), pale = vec3(0.60, 0.88, 1.0), white = vec3(0.95, 0.99, 1.0);
  vec3 c = vec3(0.0);
  if (r < 1.0) {
    for (int k = 0; k < 3; k++) {
      float size = 1.0 - float(k) * 0.24;
      if (r >= size) continue;
      vec2 s = q / size;
      float z = sqrt(1.0 - dot(s, s));
      float t = threads(vec3(s, z), float(k) * 3.7);
      float thick = min(1.0 / max(z, 0.30), 2.2);
      c += mix(sky, white, clamp(t * 0.95, 0.0, 1.0)) * t * thick * (k == 0 ? 0.74 : 0.24 / float(k));
    }
    float z = sqrt(1.0 - r * r);
    c += sky * threads(vec3(q, -z), 9.1) * 0.14;
    float rim = pow(1.0 - z, 2.6);
    c += mix(sky, pale, rim) * rim * 0.62 + deep * (0.05 + 0.50 * rim);
  }
  float a = atan(q.y, q.x);
  vec3 dir = vec3(cos(a), sin(a), 0.0);
  float tongue = fbm(dir * 2.6 + walk(0.3 * PACE, 0.5), 4);
  float fine = ridge(fbm(dir * 7.0 + vec3(0.0, 0.0, r * 2.5) + walk(0.22 * PACE, 3.0), 3), 4.0);
  float out1 = max(r - 1.0, 0.0);
  float halo = r > 1.0 ? exp(-out1 * (17.0 - 13.0 * tongue)) * (0.20 + 0.34 * fine * exp(-out1 * 9.0)) : 0.0;
  c += mix(sky, pale, exp(-out1 * 24.0)) * halo;
  c += white * exp(-abs(r - 1.0) * 95.0) * 0.55;
  return c;
}
`;

const ENERGY = /* glsl */ `${COMMON}${plasma(0.42)}
void main() { color = vec4(plasma(at()), 1.0); }`;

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
  c += vec3(0.95, 0.30, 0.32) * exp(-r * r * 20.0) * 0.34 + vec3(0.40, 0.015, 0.05) * exp(-r * r * 4.5) * 0.30;
  color = vec4(c, 1.0);
}`;

/** El núcleo de la espiral: la misma esfera de energía, pequeña. */
const SPIRAL_CORE = /* glsl */ `${COMMON}${plasma(1)}
void main() {
  vec2 q = at() / 0.155;
  float r = length(q);
  if (r > 2.4) discard;
  vec3 c = plasma(q) * 1.1 + vec3(0.05, 0.30, 0.62) * exp(-r * r * 1.6) * 0.55;
  color = vec4(c * smoothstep(2.4, 1.5, r), smoothstep(1.5, 0.98, r));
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

/** Orión: un planeta con franjas y un anillo de verdad, con su sombra sobre él y la de él sobre el anillo. */
const ORION = /* glsl */ `${COMMON}
const vec3 UP = vec3(-0.30, 0.90, 0.32);
float rings(float d) {
  if (d < 1.38 || d > 2.32) return 0.0;
  float f = 0.42 + 0.58 * noise(vec3(d * 26.0, 0.0, 0.0));
  f *= 0.55 + 0.45 * noise(vec3(d * 95.0, 5.0, 0.0));
  f *= 1.0 - 0.94 * smoothstep(0.035, 0.012, abs(d - 1.93));
  f *= 1.0 - 0.55 * smoothstep(0.05, 0.0, abs(d - 1.60));
  return f * smoothstep(1.38, 1.46, d) * smoothstep(2.32, 2.24, d);
}
void main() {
  vec2 q = at();
  vec3 up = normalize(UP), key = normalize(vec3(-0.70, 0.52, 0.50));
  float r = length(q);
  vec3 c = vec3(0.0);
  float zs = -9.0;
  if (r < 1.0) {
    vec3 n = vec3(q, sqrt(1.0 - r * r));
    zs = n.z;
    float lat = dot(n, up);
    vec3 e = normalize(cross(up, vec3(0.0, 0.0, 1.0)));
    float lon = atan(dot(n, e), dot(n, cross(e, up)));
    vec3 s = vec3(lat * 7.0, cos(lon) * 0.55, sin(lon) * 0.55);
    float swirl = fbm(s * vec3(1.0, 2.2, 2.2) + 3.0, 5);
    float band = fbm(vec3(lat * 6.5 + (swirl - 0.5) * 0.95, 0.0, 2.0), 4);
    float fine = noise(vec3(lat * 34.0 + swirl * 3.2, 1.0, 0.0));
    vec3 base = mix(vec3(0.16, 0.008, 0.022), vec3(0.72, 0.055, 0.105), smoothstep(0.30, 0.66, band));
    base = mix(base, vec3(0.98, 0.60, 0.58), smoothstep(0.60, 0.80, band) * 0.75);
    base *= 0.82 + 0.30 * fine;
    float d = max(dot(n, key), 0.0);
    // La sombra del anillo: hacia la luz, ¿se cruza con él?
    float t = -dot(n, up) / dot(key, up);
    float shade = t > 0.0 ? 1.0 - 0.80 * rings(length(n + key * t)) : 1.0;
    c = base * (0.012 + 1.30 * pow(d, 0.85) * shade);
    float rim = pow(1.0 - n.z, 3.4);
    c += vec3(1.0, 0.22, 0.27) * rim * (0.05 + 0.95 * smoothstep(-0.15, 0.8, dot(n, key)));
    c *= smoothstep(1.0, 0.994, r);
  } else c += vec3(0.95, 0.10, 0.16) * exp(-(r - 1.0) * 11.0) * 0.26 * smoothstep(-0.4, 1.0, dot(q / r, key.xy));
  // El anillo: donde el plano corta la mirada.
  float zr = -(q.x * up.x + q.y * up.y) / up.z;
  vec3 p = vec3(q, zr);
  float f = rings(length(p));
  if (f > 0.0 && zr > zs) {
    float b = dot(p, key);
    float dark = b < 0.0 ? smoothstep(0.90, 1.04, length(p - key * b)) : 1.0;
    vec3 tone = mix(vec3(0.62, 0.05, 0.10), vec3(1.0, 0.74, 0.72), smoothstep(0.25, 0.85, f));
    vec3 ice = tone * f * (0.04 + 0.96 * dark) * (0.62 + 0.38 * smoothstep(-2.0, 1.4, dot(p, key)));
    c = mix(c, ice, clamp(0.30 + f * 1.05, 0.0, 0.96));
  }
  color = vec4(c, 1.0);
}`;

/** Comunidad: un mundo de noche con las luces de la gente encendidas y unas pocas señales que van de unas a otras. */
const PEOPLE = /* glsl */ `${COMMON}
const vec2 MID = vec2(0.10, -2.12);
const float R = 2.46;
float line(vec2 q, vec2 a, vec2 b, float lift, out float along) {
  float d = 9.0;
  vec2 last = a;
  along = 0.0;
  for (int i = 1; i <= 40; i++) {
    float t = float(i) / 40.0;
    vec2 p = mix(a, b, t) + vec2(0.0, lift * 4.0 * t * (1.0 - t));
    vec2 e = p - last, w = q - last;
    float k = clamp(dot(w, e) / dot(e, e), 0.0, 1.0), now = length(w - e * k);
    if (now < d) { d = now; along = t - (1.0 - k) / 40.0; }
    last = p;
  }
  return d;
}
/** Luces sueltas en una rejilla, más juntas donde hay ciudad. */
float lights(vec3 p, float size, float city) {
  vec3 g = p * size, cell = floor(g);
  float all = 0.0;
  for (int k = 0; k < 8; k++) {
    vec3 c = cell + vec3(k & 1, (k >> 1) & 1, k >> 2) + floor(fract(g) - 0.5);
    float pick = hash(c + 3.0);
    if (pick > city) continue;
    vec3 spot = normalize(c + 0.5 + (vec3(hash(c), hash(c + 5.0), hash(c + 9.0)) - 0.5) * 0.8);
    all += exp(-dot(p - spot, p - spot) * size * size * 26.0) * (0.25 + 0.75 * hash(c + 13.0));
  }
  return all;
}
void main() {
  vec2 q = at();
  vec2 s = (q - MID) / R;
  float r = length(s);
  vec3 c = vec3(0.0);
  vec2 up = s / r;
  float day = smoothstep(-0.75, 0.55, dot(up, normalize(vec2(-0.55, 0.85))) - 0.35);
  if (r < 1.0) {
    vec3 n = vec3(s, sqrt(1.0 - r * r));
    vec3 p = tilt(0.42, 2.3) * n;
    float land = fbm(p * 3.1 + 2.0 + (fbm(p * 5.0, 3) - 0.5) * 0.9, 6);
    float ground = smoothstep(0.47, 0.53, land);
    float town = fbm(p * 9.0 + 5.0, 4);
    float city = ground * smoothstep(0.44, 0.74, town) * 0.95 + ground * 0.05;
    c += mix(vec3(0.010, 0.001, 0.003), vec3(0.075, 0.009, 0.016), ground) * (0.35 + 1.3 * day * smoothstep(0.55, 1.0, r));
    float glow = lights(p, 74.0, city) * 0.9 + lights(p, 140.0, city * 1.05) * 0.75;
    c += mix(vec3(1.0, 0.22, 0.22), vec3(1.0, 0.80, 0.74), clamp(glow * 0.8, 0.0, 1.0)) * glow * 1.25;
    c += vec3(0.80, 0.055, 0.10) * city * 0.16;
    float air = pow(1.0 - n.z, 5.0);
    c += vec3(0.95, 0.075, 0.14) * air * (0.10 + 0.72 * day);
  }
  float out1 = max(r - 1.0, 0.0) * R;
  if (r >= 1.0) c += vec3(0.95, 0.07, 0.13) * (exp(-out1 * 13.0) * 0.46 + exp(-out1 * 4.2) * 0.13) * (0.08 + 0.92 * day);
  c += vec3(1.0, 0.70, 0.68) * exp(-abs(r - 1.0) * R * 120.0) * (0.10 + 0.85 * day);
  // Las señales: un arco finísimo que se enciende hacia un extremo.
  const vec4 WAY[3] = vec4[3](vec4(-0.62, -0.20, 0.42, -0.02), vec4(0.42, -0.02, 0.98, -0.34), vec4(-0.62, -0.20, 0.10, -0.58));
  for (int i = 0; i < 3; i++) {
    float t;
    float d = line(q, WAY[i].xy, WAY[i].zw, i == 0 ? 0.30 : (i == 1 ? 0.17 : 0.10), t);
    float lit = 0.12 + 0.88 * pow(t, 2.2);
    c += mix(vec3(1.0, 0.13, 0.2), vec3(1.0, 0.86, 0.84), pow(t, 3.0)) * exp(-d * 340.0) * 0.62 * lit + vec3(0.9, 0.08, 0.14) * exp(-d * 60.0) * 0.07 * lit;
    for (int e = 0; e < 2; e++) {
      vec2 end = e == 0 ? WAY[i].xy : WAY[i].zw;
      float far = length((q - end) * vec2(1.0, 1.7));
      c += vec3(1.0, 0.84, 0.82) * exp(-far * far * 9000.0) + vec3(1.0, 0.12, 0.18) * exp(-far * 42.0) * 0.30;
    }
  }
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
  energia: { layers: [{ fragment: ENERGY }] },
  espiral: { layers: [{ fragment: SPIRAL_GAS }], top: [{ fragment: SPIRAL_CORE, over: true }] },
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
    const radius = 0.13 + 1.0 * Math.pow(rnd(), 0.72);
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
  float size = 0.0011 + 0.0052 * big + 0.0007 * tone;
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
