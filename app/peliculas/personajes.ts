/**
 * Los retratos de Astro y Orión: los mismos personajes de siempre (la cabeza de cristal con la constelación y el
 * traje; el casco negro con el mercado en el visor), con materiales y luz de estudio. Cada rayo de luz se calcula al
 * generarlos; la app solo enseña el resultado.
 */

const COMMON = /* glsl */ `#version 300 es
precision highp float;
in vec2 vUv;
uniform float uLoop;
out vec4 color;
const float TAU = 6.2831853;
struct Mat { vec3 base; vec3 f0; float rough; vec3 glow; };
float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float ell(vec3 p, vec3 r) { float a = length(p / r), b = length(p / (r * r)); return a * (a - 1.0) / b; }
float box(vec3 p, vec3 b, float r) { vec3 q = abs(p) - b; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r; }
float cap(vec3 p, vec3 a, vec3 b, float r) { vec3 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0.0, 1.0)) - r; }
/** Un aro o un cilindro de canto redondo, de pie. */
float ringY(vec3 p, float radius, float wide, float high, float r) { vec2 q = abs(vec2(length(p.xz) - radius, p.y)) - vec2(wide, high); return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
float smin(float a, float b, float k) { float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }
float smax(float a, float b, float k) { return -smin(-a, -b, k); }

/** Un foco rectangular: qué parte de él se ve al mirar hacia r. */
float soft(vec3 r, vec3 at, vec2 size, float blur) {
  vec3 l = normalize(at), t = normalize(cross(vec3(0.0, 1.0, 0.0), l)), u = cross(l, t);
  float d = dot(r, l);
  if (d <= 0.0) return 0.0;
  vec2 q = abs(vec2(dot(r, t), dot(r, u)) / d) - size;
  return (1.0 - smoothstep(-blur, blur, q.x)) * (1.0 - smoothstep(-blur, blur, q.y));
}
/** El estudio que se refleja: foco grande arriba a la izquierda, tira de luz a la derecha, contraluces y la ciudad. */
uniform float uHalf;
vec3 studio(vec3 r, float rough, vec3 rim) {
  float b = 0.05 + rough * 1.3;
  vec3 c = mix(vec3(0.010, 0.006, 0.009), vec3(0.055, 0.050, 0.060), smoothstep(-0.3, 1.0, r.y));
  c += vec3(1.0, 0.97, 0.96) * 5.2 * soft(r, vec3(-0.75, 0.85, 0.75), vec2(0.42, 0.30), b) / (1.0 + rough * 3.0);
  c += vec3(1.0, 0.95, 0.96) * 3.4 * soft(r, vec3(0.95, 0.22, 0.45), vec2(0.07, 0.75), b * 0.7) / (1.0 + rough * 3.0);
  c += rim * RIMS * soft(r, vec3(-0.95, 0.10, -0.55), vec2(0.45, 1.1), b * 1.6);
  c += rim * RIMS * soft(r, vec3(0.90, 0.30, -0.75), vec2(0.50, 1.1), b * 1.6);
  c += vec3(0.85, 0.05, 0.10) * 0.55 * exp(-pow((r.y + 0.16) / (0.10 + rough * 0.3), 2.0));
  return c;
}
vec2 map(vec3 p);
Mat matter(vec3 p, vec3 n, vec3 v, float id);
vec3 inside(vec3 p, vec3 v, vec3 n, float id);
vec3 behind(vec2 uv);
const vec3 KEY = normalize(vec3(-0.60, 0.75, 0.65));

vec3 normalAt(vec3 p) { vec2 e = vec2(0.0007, -0.0007); return normalize(e.xyy * map(p + e.xyy).x + e.yyx * map(p + e.yyx).x + e.yxy * map(p + e.yxy).x + e.xxx * map(p + e.xxx).x); }
float shut(vec3 p, vec3 n) { float o = 0.0, s = 1.0; for (int i = 1; i <= 5; i++) { float h = 0.03 * float(i); o += (h - map(p + n * h).x) * s; s *= 0.65; } return clamp(1.0 - 2.1 * o, 0.0, 1.0); }
float shadow(vec3 p, vec3 l) {
  float k = 1.0, t = 0.02;
  for (int i = 0; i < 28; i++) { float d = map(p + l * t).x; k = min(k, 9.0 * d / t); t += clamp(d, 0.015, 0.12); if (k < 0.01 || t > 1.8) break; }
  k = clamp(k, 0.0, 1.0);
  return k * k * (3.0 - 2.0 * k);
}
const vec3 RIM = RIM_COLOR;
vec3 shade(vec3 p, vec3 v, float id, bool deep) {
  vec3 n = normalAt(p);
  Mat m = matter(p, n, v, id);
  float ao = shut(p, n), see = max(dot(n, -v), 0.0);
  float lit = max(dot(n, KEY), 0.0) * (deep ? shadow(p + n * 0.004, KEY) : 1.0);
  float fill = max(dot(n, normalize(vec3(0.9, 0.2, 0.5))), 0.0);
  vec3 c = m.base * (lit * 2.3 + fill * 0.55 + 0.10 * ao + RIM * 0.35 * pow(1.0 - see, 3.0));
  vec3 fr = m.f0 + (max(vec3(1.0 - m.rough), m.f0) - m.f0) * pow(1.0 - see, 5.0);
  c += studio(reflect(v, n), m.rough, RIM) * fr * mix(0.25, 1.0, ao);
  return c * mix(0.45, 1.0, ao) + m.glow;
}
void main() {
  vec2 uv = vUv - 0.5;
  vec3 ro = vec3(0.0, EYE, 4.6), rd = normalize(vec3(uv * ZOOM, -1.0));
  vec3 c = behind(uv);
  float t = 3.3, id = 0.0;
  bool hit = false;
  for (int i = 0; i < 170; i++) {
    vec2 m = map(ro + rd * t);
    if (m.x < 0.00035) { hit = true; id = m.y; break; }
    t += m.x * 0.75;
    if (t > 6.2) break;
  }
  if (hit) {
    vec3 p = ro + rd * t;
    vec3 n = normalAt(p);
    if (id < 1.5) {
      // Cristal: lo de dentro, el reflejo del estudio y el borde encendido.
      float see = max(dot(n, -rd), 0.0), fr = 0.045 + 0.955 * pow(1.0 - see, 5.0);
      c = inside(p, rd, n, id) * (1.0 - fr);
      c += studio(reflect(rd, n), 0.02, RIM) * (fr + 0.05);
      c += RIM * (1.25 * pow(1.0 - see, 3.6) + 0.05 * pow(1.0 - see, 1.5)) * EDGE;
    } else {
      c = shade(p, rd, id, true);
      // Un segundo rebote en lo pulido: los personajes se reflejan en sí mismos.
      Mat m = matter(p, n, rd, id);
      if (m.rough < 0.3) {
        vec3 r = reflect(rd, n);
        float s = 0.03;
        for (int i = 0; i < 40; i++) {
          vec2 q = map(p + r * s);
          if (q.x < 0.001) { c = mix(c, c * 0.3 + shade(p + r * s, r, max(q.y, 2.0), false) * m.f0, 0.8); break; }
          s += q.x;
          if (s > 1.5) break;
        }
      }
    }
  }
  c = max(c, 0.0);
  c = c * (1.0 + c * 0.04) / (1.0 + c * 0.32);
  c = pow(c, vec3(0.50));
  // Negros profundos y luces limpias.
  c = mix(c, c * c * (3.0 - 2.0 * min(c, vec3(1.0))), 0.62);
  color = vec4(c, 1.0);
}`;

const ASTRO = /* glsl */ `
vec3 gHead, gBody;
void locals(vec3 p) {
  float s = sin(uLoop * TAU);
  gBody = p; gBody.xz = rot(-0.05) * gBody.xz;
  vec3 q = p; q.xz = rot(-0.16 + 0.07 * s) * q.xz; q.yz = rot(0.03 + 0.015 * cos(uLoop * TAU)) * q.yz;
  gHead = q;
}
const vec3 MID = vec3(0.0, 0.44, 0.0);
float bulb(vec3 h) {
  vec3 q = h - MID;
  float k = 1.0 - 0.20 * smoothstep(0.12, -0.48, q.y);
  float head = ell(vec3(q.x / k, q.y, q.z / k), vec3(0.395, 0.445, 0.405)) * 0.9;
  return smin(head, cap(h, vec3(0.0, -0.02, 0.0), vec3(0.0, 0.10, 0.0), 0.165), 0.17);
}
float bust(vec3 b) {
  float sh = box(b - vec3(0.0, -0.93, -0.04), vec3(0.60, 0.36, 0.10), 0.25);
  float ch = ell(b - vec3(0.0, -0.68, 0.02), vec3(0.54, 0.46, 0.33));
  float slope = cap(vec3(abs(b.x), b.yz), vec3(0.10, -0.26, -0.05), vec3(0.62, -0.60, -0.05), 0.14);
  return smin(smin(sh, ch, 0.16), slope, 0.14);
}
/** Media abertura de la chaqueta a cada altura. */
float opening(float y) { return clamp((y + 1.12) / 0.92, 0.0, 1.0) * 0.255; }
vec2 map(vec3 p) {
  locals(p);
  vec2 r = vec2(max(bulb(gHead), 0.015 - gHead.y), 1.0);
  // El casquillo: aros de metal y un hilo de luz.
  float metal = min(ringY(gHead - vec3(0.0, -0.005, 0.0), 0.0, 0.178, 0.016, 0.008), ringY(gHead - vec3(0.0, -0.075, 0.0), 0.0, 0.168, 0.014, 0.008));
  metal = min(metal, ringY(gHead - vec3(0.0, -0.13, 0.0), 0.0, 0.180, 0.016, 0.010));
  metal = min(metal, ringY(gHead - vec3(0.0, -0.10, 0.0), 0.0, 0.135, 0.12, 0.0));
  if (metal < r.x) r = vec2(metal, 2.0);
  float led = ringY(gHead - vec3(0.0, -0.041, 0.0), 0.0, 0.166, 0.007, 0.004);
  if (led < r.x) r = vec2(led, 8.0);
  vec3 b = gBody;
  float body = bust(b), ax = abs(b.x), y = b.y, w = opening(y), front = -b.z + 0.03;
  float gap = max(max((ax - w) * 0.95, y + 0.17), front);
  float jacket = smax(body, -gap, 0.012);
  if (jacket < r.x) r = vec2(jacket, 3.0);
  // Las solapas: una capa de tela encima, con su muesca.
  float wide = 0.045 + 0.125 * smoothstep(-1.05, -0.45, y);
  float notch = max(abs(y + 0.415 + (ax - w) * 0.55) - 0.011, w + wide * 0.42 - ax);
  float lapel = smax(body - 0.022, max(max(w - ax, ax - w - wide), max(front, y + 0.20)), 0.012);
  lapel = smax(lapel, -notch, 0.006);
  if (lapel < r.x) r = vec2(lapel, 4.0);
  float shirt = max(body + 0.022, y + 0.13);
  if (shirt < r.x) r = vec2(shirt, 5.0);
  float stand = ringY(vec3(b.x, b.y + 0.225 - b.z * 0.10, b.z), 0.200, 0.008, 0.038, 0.010);
  float wing = smax(body - 0.004, max(max(abs(y + 0.285 + ax * 0.10) - 0.082 + abs(ax - 0.10) * 0.55, 0.030 + (-0.20 - y) * 0.32 - ax), max(front, ax - 0.20)), 0.010);
  float neck = min(stand, wing);
  if (neck < r.x) r = vec2(neck, 5.0);
  float knot = smoothstep(-0.415, -0.395, y), blade = mix(0.050 + 0.036 * smoothstep(-0.42, -0.90, y), 0.062 - 0.05 * (-0.28 - y), knot);
  float tie = smax(body + 0.004 - 0.030 * knot, max(max(ax - blade, front), y + 0.262), 0.022);
  if (tie < r.x) r = vec2(tie, 6.0);
  float pin = length(vec3(b.x - 0.285, y + 0.53, max(body - 0.026, 0.0))) - 0.021;
  if (pin < r.x) r = vec2(pin, 7.0);
  return r;
}
Mat matter(vec3 p, vec3 n, vec3 v, float id) {
  locals(p);
  vec3 b = gBody;
  float ax = abs(b.x), see = max(dot(n, -v), 0.0);
  if (id < 2.5) return Mat(vec3(0.012), vec3(0.62, 0.58, 0.60), 0.16, vec3(0.0));
  if (id < 3.5) {
    // Paño oscuro, con un brillo suave de canto y una costura de luz en el hombro.
    float weave = 0.85 + 0.15 * sin((b.x + b.y) * 260.0) * sin((b.x - b.y) * 260.0);
    float seam = abs(ax - 0.50 - 0.10 * (b.y + 0.6));
    float run = 0.55 + 0.45 * sin(TAU * (uLoop + b.y * 0.8));
    vec3 line = vec3(1.0, 0.10, 0.20) * exp(-seam * seam / 0.000018) * 1.5 * run * smoothstep(0.1, 0.4, n.z);
    return Mat(vec3(0.020, 0.017, 0.022) * weave + vec3(0.030, 0.020, 0.028) * pow(1.0 - see, 2.0), vec3(0.030), 0.62, line);
  }
  if (id < 4.5) {
    float w = opening(b.y), wide = 0.045 + 0.125 * smoothstep(-1.05, -0.45, b.y);
    float edge = abs(ax - w - wide + 0.006);
    return Mat(vec3(0.012, 0.010, 0.014), vec3(0.075), 0.30, vec3(1.0, 0.10, 0.20) * exp(-edge * edge / 0.00002) * 0.8);
  }
  if (id < 5.5) return Mat(vec3(0.45, 0.48, 0.53), vec3(0.02), 0.85, vec3(0.0));
  if (id < 6.5) {
    float s = smoothstep(0.35, 0.5, abs(fract((b.x * 0.8 + b.y) * 13.0) - 0.5));
    return Mat(mix(vec3(0.30, 0.006, 0.022), vec3(0.56, 0.018, 0.050), s), vec3(0.09, 0.05, 0.05), 0.34, vec3(0.0));
  }
  if (id < 7.5) return Mat(vec3(0.05, 0.03, 0.01), vec3(1.0, 0.74, 0.34), 0.14, vec3(0.10, 0.06, 0.02));
  return Mat(vec3(0.0), vec3(0.04), 0.3, vec3(1.0, 0.16, 0.26) * (2.2 + 0.7 * sin(TAU * uLoop * 2.0)));
}
const int NODES = 26;
vec3 node(int i) {
  float f = float(i), y = 1.0 - 2.0 * (f + 0.5) / float(NODES), a = f * 2.3999632, r = sqrt(max(1.0 - y * y, 0.0));
  float in_ = 0.80 + 0.12 * sin(f * 12.9);
  vec3 q = vec3(cos(a) * r, y, sin(a) * r) * in_;
  q.x *= 1.0 - 0.14 * smoothstep(0.1, -0.9, q.y); q.z *= 1.0 - 0.14 * smoothstep(0.1, -0.9, q.y);
  return q * vec3(0.355, 0.40, 0.365) + vec3(0.0, 0.015, 0.0);
}
/** Lo cerca que pasa la mirada de un segmento: distancia, a qué altura del segmento y a qué profundidad. */
vec3 pass(vec3 o, vec3 d, vec3 a, vec3 b) {
  vec3 u = b - a, w = o - a;
  float uu = dot(u, u), ud = dot(u, d), uw = dot(u, w), dw = dot(d, w), den = uu - ud * ud;
  float s = clamp((uw - ud * dw) / max(den, 1e-5), 0.0, 1.0);
  float t = s * ud - dw;
  return vec3(length(o + d * t - a - u * s), s, t);
}
vec3 inside(vec3 p, vec3 v, vec3 n, float id) {
  locals(p);
  vec3 o = gHead - MID;
  // La mirada se dobla un poco al entrar en el cristal.
  vec3 d = normalize(v - n * 0.10);
  float s = sin(uLoop * TAU);
  d.xz = rot(-0.16 + 0.07 * s) * d.xz; d.yz = rot(0.03 + 0.015 * cos(uLoop * TAU)) * d.yz;
  float sway = 0.16 * sin(uLoop * TAU + 0.6);
  o.xz = rot(sway) * o.xz; d.xz = rot(sway) * d.xz;
  float core = length(cross(o - vec3(0.0, 0.02, 0.0), d));
  vec3 c = vec3(0.010, 0.001, 0.003) + vec3(0.30, 0.010, 0.040) * exp(-core * core / 0.030) * 0.42;
  vec3 light = vec3(0.0);
  for (int i = 0; i < NODES; i++) {
    vec3 a = node(i);
    float deep = dot(a - o, d), near = smoothstep(0.85, 0.05, deep);
    float gap = length(o + d * deep - a), big = hash(float(i) + 3.0);
    float beat = 0.75 + 0.25 * sin(TAU * (uLoop * (1.0 + floor(big * 2.99)) + big * 7.0));
    float size = mix(0.0085, 0.0185, big * big) * mix(0.65, 1.0, near);
    light += vec3(1.0, 0.90, 0.92) * smoothstep(size, size * 0.45, gap) * 5.0 * beat * mix(0.25, 1.0, near);
    light += vec3(1.0, 0.16, 0.28) * 0.00017 * (0.6 + 2.4 * big * big) / (gap * gap + 0.00022) * beat * mix(0.2, 1.0, near);
    for (int k = 0; k < 3; k++) {
      int j = i + (k == 0 ? 5 : k == 1 ? 8 : 3);
      if (j >= NODES || (k == 2 && i % 3 != 0)) continue;
      vec3 q = pass(o, d, a, node(j));
      float side = smoothstep(0.85, 0.05, q.z), h = hash(float(i * 7 + k));
      float line = smoothstep(0.0040, 0.0014, q.x);
      light += (vec3(1.0, 0.42, 0.50) * line * 0.85 + vec3(1.0, 0.10, 0.20) * 0.000013 / (q.x * q.x + 0.00004)) * mix(0.16, 0.9, side);
      // Los datos que corren por las líneas.
      float at = fract(h + uLoop * (h > 0.5 ? 1.0 : 2.0)), far = (q.y - at) * length(node(j) - a);
      light += vec3(1.0, 0.86, 0.88) * exp(-far * far / 0.00030) * smoothstep(0.0085, 0.002, q.x) * 2.6 * mix(0.3, 1.0, side) * step(0.35, h);
    }
  }
  c += light;
  // Cerca del casquillo, el cristal se apaga.
  return c * mix(0.35, 1.0, smoothstep(-0.44, -0.26, o.y));
}
vec3 behind(vec2 uv) {
  float r = length(uv), a = atan(uv.y, uv.x);
  vec3 c = mix(vec3(0.150, 0.006, 0.022), vec3(0.008, 0.002, 0.004), smoothstep(0.05, 0.50, length(uv - vec2(0.0, 0.10))));
  float tick = step(0.90, fract(a / TAU * 72.0)) * smoothstep(0.004, 0.002, abs(r - 0.452) - 0.006);
  float arc = smoothstep(0.0022, 0.0008, abs(r - 0.425)) * smoothstep(0.0, 0.25, sin(a * 2.0 + TAU * uLoop));
  c += vec3(1.0, 0.14, 0.24) * (tick * 0.10 + arc * 0.32);
  vec2 g = floor(uv * 34.0);
  float star = step(0.955, hash2(g)) * smoothstep(0.10, 0.02, length(fract(uv * 34.0) - 0.5));
  return c + vec3(1.0, 0.75, 0.80) * star * 0.35;
}
`;

const ORION = /* glsl */ `
vec3 gHead, gBody;
void locals(vec3 p) {
  gBody = p; gBody.xz = rot(0.10) * gBody.xz;
  vec3 q = p; q.xz = rot(0.30 + 0.06 * sin(uLoop * TAU)) * q.xz; q.yz = rot(0.02 + 0.012 * cos(uLoop * TAU)) * q.yz;
  gHead = q;
}
const vec3 MID = vec3(0.0, 0.36, 0.0);
float slot(vec3 h) { return box(h - vec3(0.0, 0.005, 0.52), vec3(0.355, 0.098, 0.24), 0.078); }
vec2 map(vec3 p) {
  locals(p);
  vec3 h = gHead - MID;
  float ax = abs(h.x), shell = ell(h, vec3(0.50, 0.525, 0.505)), cut = slot(h);
  float helm = smax(shell, -cut, 0.020);
  // Las juntas de las placas, grabadas.
  float seam = min(max(abs(ax - 0.205) - 0.004, 0.16 - h.y), max(abs(h.y - 0.155 - 0.10 * h.z) - 0.004, h.z - 0.22));
  seam = min(seam, max(abs(h.y + 0.205) - 0.004, h.z - 0.26));
  helm = smax(helm, -max(seam, -shell - 0.014), 0.006);
  float jaw = box(h - vec3(0.0, -0.355, 0.19), vec3(0.185, 0.066, 0.19), 0.085);
  float vents = max(max(abs(h.y + 0.350) - 0.052, ax - 0.125), abs(fract(h.x * 24.0) - 0.5) / 24.0 - 0.0085);
  jaw = smax(jaw, -max(vents, 0.43 - h.z), 0.004);
  helm = smin(helm, jaw, 0.055);
  vec2 r = vec2(helm, 3.0);
  float glass = max(ell(h, vec3(0.474, 0.498, 0.479)), cut - 0.010);
  if (glass < r.x) r = vec2(glass, 1.0);
  // El oro: la cresta y el marco del visor.
  float crest = max(max(ell(h, vec3(0.522, 0.548, 0.527)), ax - 0.030), max(0.215 - h.y, -h.z - 0.42));
  float frame = max(abs(cut - 0.006) - 0.0085, abs(shell) - 0.010);
  float gold = min(smax(crest, crest, 0.01), frame);
  vec3 e = vec3(ax - 0.500, h.y + 0.02, h.z);
  float ear = max(length(e.yz) - 0.142, abs(e.x) - 0.050) - 0.012;
  ear = smax(ear, -(max(length(e.yz) - 0.098, 0.034 - e.x)), 0.006);
  if (ear < r.x) r = vec2(ear, 3.5);
  float lamp = length(vec2(length(e.yz) - 0.080, e.x - 0.040)) - 0.0125;
  if (lamp < r.x) r = vec2(lamp, 8.0);
  float hub = max(length(e.yz) - 0.046, abs(e.x - 0.030) - 0.032) - 0.006;
  gold = min(gold, hub);
  float ant = cap(h, vec3(0.33, 0.36, -0.05), vec3(0.40, 0.535, -0.06), 0.012);
  if (ant < r.x) r = vec2(ant, 3.5);
  float tip = length(h - vec3(0.404, 0.548, -0.06)) - 0.024;
  if (tip < r.x) r = vec2(tip, 9.0);
  float neck = ringY(gHead - vec3(0.0, -0.12, 0.0), 0.0, 0.135, 0.14, 0.0);
  for (int i = 0; i < 4; i++) neck = min(neck, ringY(gHead - vec3(0.0, -0.03 - 0.052 * float(i), 0.0), 0.0, 0.158, 0.010, 0.008));
  if (neck < r.x) r = vec2(neck, 3.5);
  vec3 b = gBody;
  float bx = abs(b.x);
  float ch = ell(b - vec3(0.0, -0.80, 0.0), vec3(0.60, 0.47, 0.36));
  float body = smin(ch, box(b - vec3(0.0, -1.00, -0.02), vec3(0.58, 0.30, 0.12), 0.22), 0.14);
  float line = min(max(abs(bx - 0.355 - 0.10 * (b.y + 0.8)) - 0.004, b.y + 0.44), max(abs(b.y + 0.47 - bx * 0.22) - 0.004, bx - 0.36));
  body = smax(body, -max(line, -body - 0.014), 0.006);
  if (body < r.x) r = vec2(body, 4.0);
  vec3 s = vec3(bx - 0.70, b.y + 0.57, b.z);
  float pad = smax(ell(s, vec3(0.27, 0.215, 0.27)), -max(abs(s.y + 0.075) - 0.005, -ell(s, vec3(0.255, 0.20, 0.255))), 0.006);
  if (pad < r.x) r = vec2(pad, 3.0);
  gold = min(gold, max(abs(ell(s, vec3(0.273, 0.218, 0.273))) - 0.004, abs(s.y + 0.105) - 0.010));
  float coll = ringY(b - vec3(0.0, -0.315, 0.0), 0.235, 0.034, 0.030, 0.018);
  if (coll < r.x) r = vec2(coll, 3.5);
  gold = min(gold, ringY(b - vec3(0.0, -0.268, 0.0), 0.235, 0.022, 0.004, 0.005));
  // En el pecho: el núcleo y los galones.
  vec2 q = vec2(bx, b.y + 0.605);
  float hex = max(q.x * 0.866 + abs(q.y) * 0.5, abs(q.y));
  float relief = b.z > 0.0 ? body : 1.0;
  gold = min(gold, max(relief - 0.014, abs(hex - 0.074) - 0.009));
  float heart = max(relief - 0.008, hex - 0.058);
  float v1 = max(abs(b.y + 0.775 + bx * 0.70) - 0.017, bx - 0.185), v2 = max(abs(b.y + 0.865 + bx * 0.70) - 0.017, bx - 0.135);
  gold = min(gold, max(relief - 0.012, min(v1, v2) * 0.8));
  if (gold < r.x) r = vec2(gold, 7.0);
  if (heart < r.x) r = vec2(heart, 8.5);
  return r;
}
Mat matter(vec3 p, vec3 n, vec3 v, float id) {
  locals(p);
  if (id < 3.2) return Mat(vec3(0.0065, 0.0065, 0.0080), vec3(0.105, 0.10, 0.105), 0.055, vec3(0.0));
  if (id < 3.7) return Mat(vec3(0.010), vec3(0.42, 0.41, 0.43), 0.20, vec3(0.0));
  if (id < 4.5) {
    // Fibra de carbono.
    vec2 g = gBody.xy * 34.0;
    float w = mod(floor(g.x) + floor(g.y), 2.0) * 0.5 + 0.5 * sin((mod(floor(g.x) + floor(g.y), 2.0) > 0.5 ? g.x : g.y) * 18.0);
    return Mat(vec3(0.008) + 0.006 * w, vec3(0.085 + 0.05 * w), 0.17, vec3(0.0));
  }
  if (id < 7.5) return Mat(vec3(0.035, 0.020, 0.006), vec3(1.0, 0.70, 0.29), 0.15, vec3(0.0));
  if (id < 8.2) return Mat(vec3(0.0), vec3(0.04), 0.3, vec3(1.0, 0.07, 0.15) * (2.3 + 0.8 * sin(TAU * uLoop * 2.0)));
  if (id < 8.8) return Mat(vec3(0.0), vec3(0.05), 0.2, vec3(1.0, 0.07, 0.15) * (1.3 + 0.5 * sin(TAU * uLoop * 2.0 + 1.0)));
  return Mat(vec3(0.0), vec3(0.05), 0.2, vec3(1.0, 0.70, 0.28) * (2.0 + 0.9 * sin(TAU * uLoop * 3.0)));
}
/** La cotización inventada del visor: es un dibujo, no un dato. Se repite cada 6 velas. */
float price(float i) { float a = i * TAU / 6.0; return 0.52 + 0.20 * sin(a) + 0.12 * sin(a * 2.0 + 1.3) + 0.04 * sin(a * 3.0 + 0.4); }
vec3 inside(vec3 p, vec3 v, vec3 n, float id) {
  locals(p);
  vec3 h = gHead - MID;
  // La pantalla está un poco por detrás del cristal.
  vec3 d = v; d.xz = rot(0.30 + 0.06 * sin(uLoop * TAU)) * d.xz;
  h += d * (0.035 / max(-d.z, 0.3));
  vec2 u = vec2(asin(clamp(h.x / 0.47, -1.0, 1.0)) / 0.98, (h.y - 0.005) / 0.165);
  vec3 c = vec3(0.001, 0.010, 0.014) + vec3(0.0, 0.050, 0.060) * exp(-dot(u, u) * 1.6);
  vec2 g = abs(fract(vec2(u.x * 6.0, u.y * 2.5)) - 0.5);
  c += vec3(0.0, 0.10, 0.11) * smoothstep(0.482, 0.496, max(g.x, g.y)) * 0.55;
  float x = (u.x * 0.5 + 0.5) * 11.0 + uLoop * 6.0, k = floor(x), f = fract(x) - 0.5, y = u.y * 0.5 + 0.5;
  float a = price(k), b = price(k + 1.0), top = max(a, b), low = min(a, b);
  float m = mod(k, 6.0);
  float wick = smoothstep(0.075, 0.045, abs(f)) * step(low - 0.05 - 0.05 * hash(m), y) * step(y, top + 0.05 + 0.05 * hash(m + 9.0));
  float candle = smoothstep(0.33, 0.29, abs(f)) * smoothstep(low - 0.024, low - 0.010, y) * smoothstep(top + 0.024, top + 0.010, y);
  vec3 tone = b >= a ? vec3(0.06, 0.95, 0.60) : vec3(1.0, 0.02, 0.08);
  c += tone * max(candle * 1.5, wick * 0.9) + tone * 0.16 * exp(-abs(f) * 4.0) * exp(-abs(y - (a + b) * 0.5) * 7.0);
  float at = x - 0.5, mean = (price(at - 1.0) + 2.0 * price(at) + price(at + 1.0)) / 4.0 + 0.16, gap = abs(y - mean);
  c += vec3(1.0, 0.66, 0.20) * (smoothstep(0.024, 0.010, gap) * 1.7 + 0.10 * exp(-gap * 16.0));
  // Los números de los lados y el barrido.
  float bars = step(0.86, abs(u.x)) * step(abs(u.x), 0.93) * step(0.45, fract(u.y * 6.0)) * step(abs(u.y), 0.62);
  c += vec3(0.10, 0.80, 0.80) * bars * 0.45;
  c += vec3(0.10, 0.75, 0.75) * exp(-pow((fract(uLoop) * 2.6 - 1.3 - u.x) / 0.05, 2.0)) * 0.30;
  return c * (0.86 + 0.14 * sin(u.y * 95.0)) * (1.0 - smoothstep(0.75, 1.12, length(u * vec2(0.95, 0.80)))) * 1.25;
}
vec3 behind(vec2 uv) {
  float r = length(uv), a = atan(uv.y, uv.x);
  vec3 c = mix(vec3(0.060, 0.034, 0.008), vec3(0.004, 0.003, 0.002), smoothstep(0.05, 0.50, length(uv - vec2(0.0, 0.08))));
  float tick = step(0.90, fract(a / TAU * 72.0)) * smoothstep(0.004, 0.002, abs(r - 0.452) - 0.006);
  float arc = smoothstep(0.0022, 0.0008, abs(r - 0.425)) * smoothstep(0.0, 0.25, sin(a * 2.0 - TAU * uLoop));
  c += vec3(1.0, 0.66, 0.22) * (tick * 0.10 + arc * 0.32);
  vec2 g = floor(uv * 34.0);
  float star = step(0.955, hash2(g + 5.0)) * smoothstep(0.10, 0.02, length(fract(uv * 34.0) - 0.5));
  return c + vec3(1.0, 0.92, 0.75) * star * 0.3;
}
`;

const shot = (body: string, rim: string, rims: string, edge: string, eye: string, zoom: string): string =>
  COMMON.replace('RIM_COLOR', rim)
    .replaceAll('RIMS', rims)
    .replace('EDGE', edge)
    .replace('EYE', eye)
    .replace('ZOOM', zoom)
    .replace('void main() {', `${body}\nvoid main() {`);

export type PortraitName = 'retrato-astro' | 'retrato-orion';

export const PORTRAITS: Readonly<Record<PortraitName, string>> = {
  'retrato-astro': shot(ASTRO, 'vec3(1.0, 0.085, 0.17)', '2.6', '1.0', '0.015', '0.425'),
  'retrato-orion': shot(ORION, 'vec3(1.0, 0.62, 0.22)', '1.5', '0.35', '0.29', '0.345'),
};

export const isPortrait = (name: string): name is PortraitName => name in PORTRAITS;
