/** Programas de dibujo (GLSL 3.00). Los colores salen todos de la paleta: negro, rojo, granate y blanco. */
import { GALAXY_SPIN } from './disc';
import { STAGGER, SWIRL } from './morph';
import { ROAD_SPEED, ROAD_TAIL, STOPS } from './road';
import { ASTRO_SPIN } from './shapes';
import { DISK, DISK_SPIN } from './space';

const f = (n: number): string => n.toFixed(4);

export const NOISE = /* glsl */ `
float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}`;

/**
 * Partículas: van de la forma A a la B (la misma cuenta que `morph.ts`). Cada una se dibuja como un trazo
 * entre donde estaba hace un instante y donde está ahora: rápida es una raya; quieta, un punto.
 */
export const POINTS_VERT = /* glsl */ `#version 300 es
precision highp float;
in vec4 from;
in vec4 to;
in float seed;
uniform mat4 modelViewMatrix, projectionMatrix;
uniform mat3 uSpin;
uniform vec2 uRes;
uniform float uMix, uTime, uScale, uBoost, uSolid, uFlash, uBurst, uSeen, uSwirl, uPinch, uBeat, uCalm, uAstro, uSpark, uFlow;
uniform mat3 uTurn;
uniform vec2 uBefore;
uniform vec3 uRoad[5];
uniform float uDone, uGold;
out vec3 vColor;
out vec4 vStroke;
bool is(float w, float k) { return abs(w - k) < 0.5; }
/** Ruta: en qué parte del camino va cada luz, y el sitio de ese punto. */
float along(float x) { return fract(x + uTime * ${f(ROAD_SPEED)}); }
vec3 road(float t) {
  float at = t * ${f(STOPS - 1 + ROAD_TAIL * 2)} - ${f(ROAD_TAIL)};
  int i = clamp(int(floor(at)), 0, 3);
  float k = at - float(i);
  vec3 a = uRoad[max(0, i - 1)], b = uRoad[i], c = uRoad[i + 1], d = uRoad[min(4, i + 2)];
  return 0.5 * (2.0 * b + (c - a) * k + (2.0 * a - 5.0 * b + 4.0 * c - d) * k * k + (3.0 * b - a - 3.0 * c + d) * k * k * k);
}
vec4 look(float k) {
  // tamaño, luz, blancura
  if (is(k, 0.0)) return vec4(1.5, 0.34, 0.5, 0.0);
  if (is(k, 1.0)) return vec4(1.5, 0.15 * (1.0 - 0.9 * uSolid), 0.2, 0.0);
  if (is(k, 2.0)) return vec4(1.8, 1.05 - 0.95 * uSolid, 0.8, 0.0);
  if (is(k, 3.0)) return vec4(1.6, 0.3, 0.12, 0.0);
  if (is(k, 5.0)) return vec4(1.7, mix(0.5, 0.36, uBurst), 0.7, 0.0);
  if (is(k, 6.0)) return vec4(1.7, uSwirl, 0.75, 0.0);
  if (is(k, 7.0)) return vec4(1.5, 0.2, 0.5, 0.0);
  if (is(k, 8.0)) return vec4(3.1 / uBoost, (0.6 + 0.6 * uBeat) / uBoost, 0.45 + 0.4 * uBeat, 0.0);
  if (is(k, 10.0)) return vec4(1.6, 0.25 + 0.25 * uSpark, 0.9, 0.0);
  if (is(k, 11.0) || is(k, 12.0)) return vec4(1.5, 0.22, 0.5, 0.0);
  if (is(k, 13.0) || is(k, 15.0)) {
    // La galaxia: unas pocas estrellas grandes y muchísimas pequeñas.
    float big = pow(fract(seed * 577.3), 18.0);
    return vec4(0.75 + 3.0 * big, 0.36 + 0.7 * big, 0.9, 0.0);
  }
  if (is(k, 14.0)) {
    // Lo que ya has recorrido brilla; lo que queda se intuye.
    float t = along(to.x), ends = smoothstep(0.0, 0.09, t) * smoothstep(1.0, 0.91, t);
    return vec4(1.8, ends * mix(0.3, 1.0, smoothstep(uDone + 0.02, uDone - 0.02, t)), 0.75, 0.0);
  }
  return vec4(1.6, 0.6, 0.4, 0.0);
}
/** Todo es rojo, menos la estrella Público (morada). */
vec3 tint(float k) {
  float v = fract(seed * 13.3);
  if (is(k, 11.0)) return mix(vec3(0.34, 0.07, 0.56), vec3(0.66, 0.30, 0.95), v);
  vec3 red = mix(vec3(0.46, 0.045, 0.075), vec3(0.95, 0.17, 0.21), v);
  // Las estrellas de la galaxia de Orión son doradas.
  return is(k, 13.0) || is(k, 15.0) ? mix(red, mix(vec3(0.50, 0.13, 0.05), vec3(0.98, 0.58, 0.18), v), uGold) : red;
}
vec3 turned(vec4 p) {
  if (is(p.w, 3.0)) return uSpin * p.xyz;
  if (is(p.w, 13.0)) {
    float w = uTime * ${f(GALAXY_SPIN)}, cw = cos(w), sw = sin(w);
    return vec3(p.x * cw + p.z * sw, p.y, p.z * cw - p.x * sw);
  }
  if (is(p.w, 14.0)) return road(along(p.x)) + vec3(0.0, p.y, p.z);
  if (is(p.w, 10.0)) {
    float w = -uFlow * ${f(DISK_SPIN)}, cw = cos(w), sw = sin(w);
    float u = p.x * cw - p.y * sw, v = p.x * sw + p.y * cw;
    const float C = ${f(DISK.cos)}, S = ${f(DISK.sin)}, RC = ${f(DISK.rollCos)}, RS = ${f(DISK.rollSin)};
    return uTurn * vec3(u * RC - v * C * RS + p.z * S * RS, u * RS + v * C * RC - p.z * S * RC, v * S + p.z * C);
  }
  if (is(p.w, 8.0)) {
    vec3 q = p.xyz * (1.0 + 0.045 * sin(uTime * 2.4 - p.y * 9.0)) * (1.0 + 0.1 * uBeat);
    float w = uTime * ${f(ASTRO_SPIN)}, cw = cos(w), sw = sin(w);
    return vec3(q.x * cw + q.z * sw, q.y, q.z * cw - q.x * sw);
  }
  if (!is(p.w, 6.0)) return p.xyz;
  float a = uTime * 0.42 * pow(max(0.5, length(p.xz)), -1.5), c = cos(a), s = sin(a);
  return vec3(p.x * c + p.z * s, p.y, p.z * c - p.x * s);
}
float progress(float mixed) {
  float wait = is(to.w, 2.0) || is(to.w, 5.0) ? seed * 0.55 : is(to.w, 1.0) ? 0.6 + seed * 0.4 : seed;
  float t = clamp(mixed * (1.0 + ${f(STAGGER)}) - wait * ${f(STAGGER)}, 0.0, 1.0);
  return t < 0.5 ? 4.0 * t * t * t : 1.0 - pow(-2.0 * t + 2.0, 3.0) / 2.0;
}
vec3 jump(vec3 p) {
  vec2 d = p.xy + vec2(0.0, 0.3) + (fract(seed * vec2(17.3, 43.7)) - 0.5) * 1.1;
  d *= (0.12 + 1.25 * pow(fract(seed * 71.9), 1.6)) / max(0.2, length(d));
  return vec3(d, (fract(seed * 29.1) - 0.5) * 0.9);
}
vec3 place(float e, float burst) {
  vec3 a = turned(from), b = turned(to);
  vec3 d = b - a;
  float arc = sin(3.14159265 * e) * ${f(SWIRL)} * (seed * 2.0 - 0.4);
  vec3 p = (a + d * e + vec3(-d.y, d.x, 0.0) * arc) * (1.0 - uPinch * sin(3.14159265 * e));
  if (is(to.w, 5.0)) p += jump(b) * burst;
  return p;
}
void main() {
  float e = progress(uMix);
  float loose = is(to.w, 5.0) ? uBurst : is(to.w, 0.0) ? 1.0 : 0.0;
  float drift = mix(is(from.w, 0.0) ? 1.0 : 0.0, loose, e);
  vec3 sway = drift * 0.06 * vec3(sin(uTime * 0.5 + seed * 40.0), cos(uTime * 0.4 + seed * 70.0), 0.0);
  vec4 mv = modelViewMatrix * vec4(place(e, uBurst) + sway, 1.0);
  vec4 now = projectionMatrix * mv;
  vec4 old = projectionMatrix * modelViewMatrix * vec4(place(progress(uBefore.x), uBefore.y) + sway, 1.0);
  vec2 path = (now.xy / now.w - old.xy / old.w) * uRes * 0.5;
  float len = length(path);
  vec2 dir = len > 0.01 ? path / len : vec2(1.0, 0.0);
  len = min(len, uScale * 2.4);
  vec4 l = mix(look(from.w), look(to.w), e);
  float vary = 0.55 + 0.9 * fract(seed * 91.7);
  float wide = max(1.0, l.x * vary * uScale * uBoost / -mv.z);
  gl_PointSize = wide + len;
  now.xy -= dir * len / uRes * now.w;
  gl_Position = now;
  vStroke = vec4(dir.x, -dir.y, len / (wide + len), wide / (wide + len));
  float twinkle = 0.78 + 0.22 * sin(uTime * (1.0 + seed * 2.0) + seed * 60.0);
  float moving = sin(3.14159265 * e);
  float light = uBoost * (l.y * vary + moving * 0.35) * twinkle * (1.0 + uFlash * 0.2) * pow(vStroke.w, 0.75);
  // Mientras viajan solo se ven unas cuantas, para que la nube sea de trazos y no una mancha; todas se
  // encienden al llegar a su sitio.
  if (is(from.w, 0.0)) {
    float seen = step(fract(seed * 977.0), uSeen) * 0.5;
    light *= mix(seen, 1.0, smoothstep(0.985, 1.0, e));
  } else if (is(to.w, 8.0)) {
    // Astro: solo algunas, para que se vean puntos sueltos y no una bola; una onda de luz los recorre.
    float wave = 0.4 + 0.6 * pow(0.5 + 0.5 * sin(to.y * 9.0 - uTime * 2.4), 3.0);
    light *= step(fract(seed * 331.0), uAstro) * mix(1.0, wave, e);
  } else if (uCalm > 0.0 || is(to.w, 6.0) || is(from.w, 6.0)) {
    float shown = max(uSeen * 0.6, uCalm);
    light *= mix(1.0, step(fract(seed * 977.0), shown) * max(0.6, uCalm * 3.0), min(1.0, moving * 1.6));
    if (is(from.w, 8.0)) light *= step(fract(seed * 331.0), max(uAstro, e));
  }
  // Al salir de la galaxia, su centro ya no lo tapa Astro: sin esto, tantas estrellas juntas darían un fogonazo.
  if (is(from.w, 15.0))
    light *= mix(1.0, mix(0.04, 0.55, smoothstep(0.2, 3.0, length(from.xz))), min(1.0, uMix * 14.0) * (1.0 - e));
  vec3 own = mix(tint(from.w), tint(to.w), e);
  vColor = mix(own, vec3(1.0, 0.88, 0.87), clamp(l.z * fract(seed * 7.9) + uFlash * 0.3, 0.0, 1.0)) * light;
}`;

export const POINTS_FRAG = /* glsl */ `#version 300 es
precision mediump float;
in vec3 vColor;
in vec4 vStroke;
uniform float uFade;
out vec4 color;
void main() {
  vec2 q = (gl_PointCoord - 0.5) * 2.0;
  float along = max(abs(dot(q, vStroke.xy)) - vStroke.z, 0.0);
  float across = q.x * vStroke.y - q.y * vStroke.x;
  float a = smoothstep(1.0, 0.1, length(vec2(along, across)) / vStroke.w);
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
  // Se enciende al blanco y se enfría a manchas, como el metal: blanco, rojo y, al final, piedra oscura.
  float heat = clamp(uFlash * 1.35 - (1.0 - uFlash) * noise(vPos * 4.0) * 0.5, 0.0, 1.0);
  vec3 hot = mix(vec3(0.85, 0.05, 0.08), vec3(1.0, 0.88, 0.86), smoothstep(0.35, 0.85, heat));
  c = mix(c, hot, smoothstep(0.0, 0.5, heat));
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
uniform float uAspect, uTime, uFlash, uRays, uFade, uSolid, uHalo, uHole, uIce;
uniform vec4 uBeam0, uBeam1, uBeam2;
out vec4 color;
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y);
}
/** Haz de luz que sale de una punta de la V y se abre en la niebla. */
float beam(vec4 b, vec2 at, float fog) {
  vec2 r = (at - b.xy) * vec2(uAspect, 1.0);
  float a = dot(r, b.zw);
  float side = abs(r.x * b.w - r.y * b.z);
  float wide = 0.012 + max(a, 0.0) * 0.2;
  return exp(-pow(side / wide, 2.0)) * smoothstep(-0.03, 0.05, a) * exp(-max(a, 0.0) * 3.4) * (0.45 + 0.75 * fog);
}
void main() {
  vec3 c = texture(tNear, vUv).rgb * (0.5 - uFlash * 0.15) + texture(tFar, vUv).rgb * (0.9 - uFlash * 0.3);
  c *= uHalo;
  if (uRays > 0.0) {
    vec2 d = (vUv - uCenter) * 0.055;
    vec2 at = vUv;
    vec3 r = vec3(0.0);
    float w = 1.0;
    for (int i = 0; i < 12; i++) { at -= d; r += texture(tFar, at).rgb * w; w *= 0.86; }
    c += r * vec3(1.0, 0.6, 0.6) * uHalo * uRays * (0.07 + uFlash * 0.02);
  }
  vec2 q = (vUv - uCenter) * vec2(uAspect, 1.0);
  float fog = n2(q * 3.0 + vec2(uTime * 0.03, 0.0)) * 0.6 + n2(q * 7.0 - vec2(0.0, uTime * 0.04)) * 0.4;
  float lit = uSolid * (0.32 + uFlash * 0.6);
  c += vec3(0.30, 0.02, 0.04) * fog * exp(-dot(q, q) * 4.0) * (0.35 + lit * 1.3);
  // En Tu proyecto, el polvo deja nubes oscuras por todo el cielo.
  if (uHole > 0.0) {
    vec2 w = q * 1.7 + vec2(uTime * 0.008, 3.0);
    float cloud = n2(w + n2(w * 1.9) * 0.9) * 0.55 + n2(w * 3.1 + 5.0) * 0.3 + n2(w * 7.3) * 0.15;
    // Muy tenues y más lejos del centro: el negro tiene que seguir siendo negro.
    c += vec3(0.062, 0.010, 0.017) * smoothstep(0.46, 0.95, cloud) * uHole;
  }
  float beams = beam(uBeam0, vUv, fog) + beam(uBeam1, vUv, fog) + beam(uBeam2, vUv, fog) * 0.6;
  c += mix(vec3(0.62, 0.06, 0.09), vec3(1.0, 0.62, 0.6), uFlash) * beams * lit;
  // Al saturarse, el rojo tira a rosa: se frena el azul para no salir de la paleta (salvo en Compite, que
  // tiene su morado).
  c.b = min(c.b, c.g * 1.12 + uIce);
  // Un grano mínimo evita que se vean escalones en los degradados oscuros.
  c += (h(vUv * 917.0 + uTime) - 0.5) / 255.0;
  color = vec4(c * uFade, 0.0);
}`;
