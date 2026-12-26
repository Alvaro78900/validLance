/** Programas de dibujo (GLSL 3.00). Los colores salen todos de la paleta: negro, rojo, granate y blanco. */
import { STAGGER, SWIRL } from './morph';

const f = (n: number): string => n.toFixed(4);

const NOISE = /* glsl */ `
float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}`;

/** Partículas: van de la forma A a la B (la misma cuenta que `morph.ts`). */
export const POINTS_VERT = /* glsl */ `#version 300 es
precision highp float;
in vec4 from;
in vec4 to;
in float seed;
uniform mat4 modelViewMatrix, projectionMatrix;
uniform mat3 uSpin;
uniform float uMix, uTime, uScale, uBoost, uSolid, uFlash;
out vec3 vColor;
vec4 look(float k) {
  // tamaño, luz, blancura
  if (k < 0.5) return vec4(1.5, 0.34, 0.5, 0.0);
  if (k < 1.5) return vec4(1.5, 0.62 * (1.0 - 0.97 * uSolid), 0.35, 0.0);
  if (k < 2.5) return vec4(1.8, 1.0 - 0.9 * uSolid, 0.75, 0.0);
  if (k < 3.5) return vec4(1.6, 0.3, 0.12, 0.0);
  return vec4(1.6, 0.6, 0.4, 0.0);
}
void main() {
  vec3 a = from.w > 2.5 && from.w < 3.5 ? uSpin * from.xyz : from.xyz;
  vec3 b = to.w > 2.5 && to.w < 3.5 ? uSpin * to.xyz : to.xyz;
  float t = clamp(uMix * (1.0 + ${f(STAGGER)}) - seed * ${f(STAGGER)}, 0.0, 1.0);
  float e = t < 0.5 ? 4.0 * t * t * t : 1.0 - pow(-2.0 * t + 2.0, 3.0) / 2.0;
  float arc = sin(3.14159265 * e) * ${f(SWIRL)} * (seed * 2.0 - 0.4);
  vec3 d = b - a;
  vec3 p = a + d * e + vec3(-d.y, d.x, 0.0) * arc;
  vec4 l = mix(look(from.w), look(to.w), e);
  float drift = mix(from.w < 0.5 ? 1.0 : 0.0, to.w < 0.5 ? 1.0 : 0.0, e);
  p += drift * 0.06 * vec3(sin(uTime * 0.5 + seed * 40.0), cos(uTime * 0.4 + seed * 70.0), 0.0);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float vary = 0.55 + 0.9 * fract(seed * 91.7);
  gl_PointSize = max(1.0, l.x * vary * uScale * uBoost / -mv.z);
  float twinkle = 0.78 + 0.22 * sin(uTime * (1.0 + seed * 2.0) + seed * 60.0);
  float moving = sin(3.14159265 * e);
  float light = uBoost * (l.y * vary + moving * 0.35) * twinkle * (1.0 + uFlash * 0.7);
  vec3 red = mix(vec3(0.46, 0.045, 0.075), vec3(0.95, 0.17, 0.21), fract(seed * 13.3));
  vColor = mix(red, vec3(1.0, 0.88, 0.87), clamp(l.z * fract(seed * 7.9) + uFlash * 0.3, 0.0, 1.0)) * light;
}`;

export const POINTS_FRAG = /* glsl */ `#version 300 es
precision mediump float;
in vec3 vColor;
uniform float uFade;
out vec4 color;
void main() {
  float r = length(gl_PointCoord - 0.5) * 2.0;
  float a = smoothstep(1.0, 0.1, r);
  color = vec4(vColor * a * uFade, 0.0);
}`;

export const SOLID_VERT = /* glsl */ `#version 300 es
precision highp float;
in vec3 position;
uniform mat4 modelViewMatrix, projectionMatrix;
out vec3 vPos;
out vec3 vView;
void main() {
  vPos = position;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vView = mv.xyz;
  gl_Position = projectionMatrix * mv;
}`;

/** La V maciza: piedra negra rojiza pulida, que aparece por granos a medida que se solidifica. */
export const SOLID_FRAG = /* glsl */ `#version 300 es
precision highp float;
in vec3 vPos;
in vec3 vView;
uniform float uSolid, uFlash;
out vec4 color;
${NOISE}
void main() {
  float grain = noise(vPos * 26.0) * 0.6 + noise(vPos * 7.0) * 0.4;
  float cover = uSolid * 1.25 - grain;
  if (cover < 0.0) discard;
  vec3 n = normalize(cross(dFdx(vView), dFdy(vView)));
  n = normalize(n + (noise(vPos * 60.0) - 0.5) * 0.025 + (noise(vPos * 3.0) - 0.5) * 0.14);
  vec3 v = normalize(-vView);
  if (dot(n, v) < 0.0) n = -n;
  // Piedra oscura: casi todo lo que se ve son reflejos de focos alargados, como en un plató.
  vec3 r = reflect(-v, n);
  float key = exp(-pow((dot(r, vec3(-0.66, 0.62, 0.42)) - 0.86) / 0.2, 2.0));
  float side = exp(-pow((dot(r, vec3(0.93, 0.1, 0.35)) - 0.9) / 0.16, 2.0));
  float low = exp(-pow((dot(r, vec3(0.1, -0.88, 0.46)) - 0.9) / 0.24, 2.0));
  float edge = pow(1.0 - max(dot(n, v), 0.0), 2.6);
  float vein = smoothstep(0.52, 0.6, noise(vPos * vec3(5.0, 3.0, 5.0) + noise(vPos * 11.0)));
  float shade = 0.55 + 0.45 * smoothstep(-1.1, 0.9, vPos.y);
  vec3 c = mix(vec3(0.028, 0.005, 0.009), vec3(0.075, 0.009, 0.018), vein);
  c += vec3(0.30, 0.022, 0.05) * max(dot(n, normalize(vec3(-0.6, 0.6, 0.55))), 0.0) * 0.3;
  c += mix(vec3(0.95, 0.30, 0.38), vec3(1.0, 0.84, 0.86), key) * key * 0.62;
  c += vec3(0.86, 0.09, 0.18) * side * 0.6;
  c += vec3(0.45, 0.03, 0.08) * low * 0.4;
  c += vec3(0.80, 0.07, 0.15) * edge * 0.5;
  c *= shade * (0.92 + 0.16 * noise(vPos * 34.0));
  // Mientras se forma, el borde de cada grano está al rojo.
  c += vec3(1.0, 0.25, 0.32) * smoothstep(0.14, 0.0, cover) * (1.0 - smoothstep(0.85, 1.0, uSolid));
  c *= 1.0 + uFlash * 0.7;
  color = vec4(c, 1.0);
}`;

/** Fragmentos de la órbita: piedras de verdad, cada una con su giro. */
export const ROCK_VERT = /* glsl */ `#version 300 es
precision highp float;
in vec3 position;
in vec4 place;
in float size;
uniform mat4 modelViewMatrix, projectionMatrix;
uniform mat3 uSpin;
uniform float uTime, uSolid;
out vec3 vView;
out float vTone;
void main() {
  float k = place.w;
  vec3 axis = normalize(vec3(sin(k * 91.0), cos(k * 57.0), sin(k * 23.0) + 0.3));
  float ang = k * 40.0 + uTime * (0.25 + fract(k * 11.0) * 0.6);
  float c = cos(ang), s = sin(ang);
  vec3 q = position * (0.65 + 0.7 * fract(k * vec3(7.0, 13.0, 19.0)));
  q = q * c + cross(axis, q) * s + axis * dot(axis, q) * (1.0 - c);
  float grow = smoothstep(fract(k * 5.0) * 0.6, fract(k * 5.0) * 0.6 + 0.4, uSolid);
  vec4 mv = modelViewMatrix * vec4(uSpin * place.xyz + q * size * grow, 1.0);
  vView = mv.xyz;
  vTone = fract(k * 31.0);
  gl_Position = projectionMatrix * mv;
}`;

export const ROCK_FRAG = /* glsl */ `#version 300 es
precision highp float;
in vec3 vView;
in float vTone;
uniform float uFlash;
out vec4 color;
void main() {
  vec3 n = normalize(cross(dFdx(vView), dFdy(vView)));
  float k = max(dot(n, normalize(vec3(-0.62, 0.55, 0.62))), 0.0);
  float r = max(dot(n, normalize(vec3(0.7, 0.2, -0.3))), 0.0);
  vec3 base = mix(vec3(0.10, 0.010, 0.022), vec3(0.34, 0.032, 0.07), vTone * vTone);
  vec3 c = base * (0.22 + 1.5 * k) + vec3(0.8, 0.10, 0.18) * r * 0.4 + vec3(1.0, 0.66, 0.70) * pow(k, 10.0) * 0.4;
  color = vec4(c * (1.0 + uFlash), 1.0);
}`;

export const STARS_VERT = /* glsl */ `#version 300 es
precision highp float;
in vec4 star;
uniform float uTime, uDpr;
uniform vec2 uShift;
out float vLight;
void main() {
  gl_Position = vec4(star.xy + uShift, 0.999, 1.0);
  gl_PointSize = star.z * uDpr * 1.5;
  vLight = star.w * (0.8 + 0.2 * sin(uTime * 0.7 + star.x * 80.0));
}`;

export const STARS_FRAG = /* glsl */ `#version 300 es
precision mediump float;
in float vLight;
uniform float uFade;
out vec4 color;
void main() {
  float a = smoothstep(0.5, 0.05, length(gl_PointCoord - 0.5));
  color = vec4(vec3(1.0, 0.9, 0.91) * a * vLight * uFade, 0.0);
}`;

export const LINES_VERT = /* glsl */ `#version 300 es
precision highp float;
in vec2 end;
uniform vec2 uShift;
void main() { gl_Position = vec4(end + uShift, 0.999, 1.0); }`;

export const LINES_FRAG = /* glsl */ `#version 300 es
precision mediump float;
uniform float uFade;
out vec4 color;
void main() { color = vec4(vec3(0.85, 0.35, 0.42) * 0.2 * uFade, 0.0); }`;

export const SCREEN_VERT = /* glsl */ `#version 300 es
in vec2 position;
in vec2 uv;
out vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position, 0.0, 1.0); }`;

export const BLUR_FRAG = /* glsl */ `#version 300 es
precision mediump float;
in vec2 vUv;
uniform sampler2D tMap;
uniform vec2 uStep;
uniform float uCut;
out vec4 color;
void main() {
  vec3 c = texture(tMap, vUv).rgb * 0.227;
  c += (texture(tMap, vUv + uStep * 1.385).rgb + texture(tMap, vUv - uStep * 1.385).rgb) * 0.316;
  c += (texture(tMap, vUv + uStep * 3.231).rgb + texture(tMap, vUv - uStep * 3.231).rgb) * 0.0703;
  // En la primera pasada solo pasa lo que de verdad brilla: así lo negro sigue negro.
  color = vec4(max(c - uCut, 0.0) * (1.0 + uCut * 2.0), 1.0);
}`;

/** Suma el brillo, los rayos que salen de la V y una niebla granate muy suave. */
export const GLOW_FRAG = /* glsl */ `#version 300 es
precision mediump float;
in vec2 vUv;
uniform sampler2D tNear, tFar;
uniform vec2 uCenter;
uniform float uAspect, uTime, uFlash, uRays, uFade;
out vec4 color;
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y);
}
void main() {
  vec3 c = texture(tNear, vUv).rgb * 0.5 + texture(tFar, vUv).rgb * (0.9 + uFlash * 0.8);
  if (uRays > 0.0) {
    vec2 d = (vUv - uCenter) * 0.055;
    vec2 at = vUv;
    vec3 r = vec3(0.0);
    float w = 1.0;
    for (int i = 0; i < 12; i++) { at -= d; r += texture(tFar, at).rgb * w; w *= 0.86; }
    c += r * uRays * (0.07 + uFlash * 0.14);
  }
  vec2 q = (vUv - uCenter) * vec2(uAspect, 1.0);
  float fog = n2(q * 3.0 + vec2(uTime * 0.03, 0.0)) * 0.6 + n2(q * 7.0 - vec2(0.0, uTime * 0.04)) * 0.4;
  c += vec3(0.30, 0.02, 0.05) * fog * exp(-dot(q, q) * 5.0) * 0.5;
  // Al saturarse, el rojo tira a rosa: se frena el azul para no salir de la paleta.
  c.b = min(c.b, c.g * 1.12);
  // Un grano mínimo evita que se vean escalones en los degradados oscuros.
  c += (h(vUv * 917.0 + uTime) - 0.5) / 255.0;
  color = vec4(c * uFade, 0.0);
}`;
