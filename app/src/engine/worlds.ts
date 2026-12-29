/**
 * Los mundos que se dibujan punto a punto: el planeta de Orión y el mundo de noche de Comunidad. En el ordenador
 * giran en directo (`uTurn`); para el móvil, `peliculas/` guarda una imagen. El tiempo solo entra dando vueltas en
 * círculo dentro del ruido: el final del bucle es exactamente el principio.
 */
export const PAINT = /* glsl */ `#version 300 es
precision highp float;
in vec2 vUv;
uniform float uLoop, uAspect, uHalf, uTurn;
uniform vec2 uMove;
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
vec2 at() { return (vUv * 2.0 - 1.0) * vec2(uHalf, uHalf / uAspect) + uMove; }
`;

/** Orión: un planeta con franjas y un anillo de verdad, con su sombra sobre él y la de él sobre el anillo. */
export const ORION = /* glsl */ `${PAINT}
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
    float lon = atan(dot(n, e), dot(n, cross(e, up))) + uTurn;
    // Cerca de los polos las franjas se cierran: sin esto saldría una estrella dibujada.
    float round1 = 0.55 * min(1.0, sqrt(1.0 - lat * lat) * 1.8);
    vec3 s = vec3(lat * 7.0, cos(lon) * round1, sin(lon) * round1);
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
  color = vec4(c, clamp(max(r < 1.0 ? 1.0 : 0.0, f * 1.4), 0.0, 1.0));
}`;

/** Comunidad: un mundo de noche con las luces de la gente encendidas y unas pocas señales que van de unas a otras. */
export const PEOPLE = /* glsl */ `${PAINT}
uniform float uPulse;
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
    vec3 p = tilt(0.42, 2.3 + uTurn) * n;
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
    float lit = 0.12 + 0.88 * pow(t, 2.2) + uPulse * 2.2 * exp(-pow((t - fract(uLoop * 5.0 + float(i) * 0.37) * 1.3) * 16.0, 2.0));
    c += mix(vec3(1.0, 0.13, 0.2), vec3(1.0, 0.86, 0.84), pow(t, 3.0)) * exp(-d * 340.0) * 0.62 * lit + vec3(0.9, 0.08, 0.14) * exp(-d * 60.0) * 0.07 * lit;
    for (int e = 0; e < 2; e++) {
      vec2 end = e == 0 ? WAY[i].xy : WAY[i].zw;
      float far = length((q - end) * vec2(1.0, 1.7));
      c += vec3(1.0, 0.84, 0.82) * exp(-far * far * 9000.0) + vec3(1.0, 0.12, 0.18) * exp(-far * 42.0) * 0.30;
    }
  }
  color = vec4(c, r < 1.0 ? 1.0 : 0.0);
}`;
