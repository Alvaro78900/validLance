/** Los dibujos de la esfera de energía, las dos estrellas y las líneas de luz (WebGL 1). */

export const VERTEX = `
attribute vec2 aPos;
uniform vec4 uBox;
uniform vec2 uRes;
varying vec2 vPx;
void main() {
  vPx = uBox.xy + aPos * uBox.zw;
  gl_Position = vec4(vPx / uRes * 2.0 - 1.0, 0.0, 1.0);
}
`;

const COMMON = `
precision mediump float;
varying vec2 vPx;
uniform float uTime;
uniform float uScale;

float hash(vec3 p) {
  p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float noise(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
    f.z);
}
float fbm(vec3 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p *= 2.03;
    a *= 0.5;
  }
  return v / 0.9375;
}
vec3 spin(vec3 p, float a) {
  float c = cos(a);
  float s = sin(a);
  return vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z);
}
`;

/** Capa de energía casi blanca con resplandor celeste: translúcida, borde brillante y filamentos. */
export const ORB = `${COMMON}
uniform vec2 uCenter;
uniform float uR;
uniform float uEnergy;

void main() {
  vec2 q = (vPx - uCenter) / uR;
  float ang = atan(q.y, q.x);
  vec3 dir = vec3(cos(ang), sin(ang), 0.0);
  // El contorno vibra.
  float wob = (noise(dir * 3.0 + vec3(0.0, 0.0, uTime * 1.7)) - 0.5) * (0.07 + 0.07 * uEnergy)
            + (noise(dir * 9.0 - vec3(0.0, 0.0, uTime * 3.1)) - 0.5) * 0.035;
  float r = length(q) / (1.0 + wob);
  vec3 sky = vec3(0.45, 0.82, 1.0);
  vec3 white = vec3(0.94, 0.98, 1.0);
  vec3 col = vec3(0.0);
  float alpha = 0.0;

  if (r < 1.0) {
    float z = sqrt(1.0 - r * r);
    vec3 n = vec3(q / (1.0 + wob), z);
    float rim = pow(1.0 - z, 2.2);
    float lines = 0.0;
    for (int i = 0; i < 2; i++) {
      float fi = float(i);
      // La cara de delante y la de detrás, girando en sentidos opuestos.
      vec3 p = spin(vec3(n.xy, i == 0 ? n.z : -n.z), uTime * (i == 0 ? 0.35 : -0.25));
      vec3 warp = vec3(noise(p * 2.0 + uTime * 0.3), noise(p * 2.0 + 7.0), noise(p * 2.0 - uTime * 0.25));
      float f = 1.0 - abs(fbm(p * 2.6 + warp * 1.6 + fi * 11.0) * 2.0 - 1.0);
      lines += pow(f, 9.0) * (i == 0 ? 1.0 : 0.45);
    }
    col = sky * (0.10 + rim * 0.85) + white * (rim * rim * 0.9 + lines * (0.9 + uEnergy * 0.5));
    col += white * uEnergy * (1.0 - r) * (0.55 + 0.2 * sin(uTime * 4.0));
    alpha = clamp(0.10 + rim * 0.8 + lines * 0.85 + uEnergy * (1.0 - r) * 0.5, 0.0, 1.0);
  }
  // Borde brillante y resplandor celeste por fuera.
  float edge = exp(-abs(r - 1.0) * 26.0);
  col += white * edge * 0.8;
  alpha = max(alpha, edge * 0.9);
  float glow = r > 1.0 ? exp(-(r - 1.0) * 5.0) * (0.55 + 0.35 * uEnergy) : 0.0;
  col += sky * glow;
  alpha = max(alpha, glow * 0.8);
  // Ondas mientras analiza.
  if (uEnergy > 0.01 && r > 1.0) {
    float wave = pow(0.5 + 0.5 * sin((r - uTime * 0.9) * 14.0), 8.0) * exp(-(r - 1.0) * 2.4) * uEnergy;
    col += sky * wave * 0.9;
    alpha = max(alpha, wave * 0.75);
  }
  float fade = smoothstep(1.95, 1.6, length(q));
  gl_FragColor = vec4(col * fade, alpha * fade);
}
`;

/**
 * Una estrella de cinco puntas con aire tecnológico: facetas que dan volumen, borde de neón con un
 * pulso que lo recorre, circuitos por dentro, un núcleo encendido y un anillo de datos que gira.
 */
export const STAR = `${COMMON}
uniform vec2 uCenter;
uniform float uR;
uniform vec3 uDark;
uniform vec3 uMid;
uniform vec3 uHot;

const float SECTOR = 1.2566371; // 72 grados
const float TAU = 6.2831853;

void main() {
  vec2 q = (vPx - uCenter) / uR;
  float r = length(q);
  float ang = atan(q.x, q.y); // 0 arriba
  // Se pliega el plano sobre media punta y se mide la distancia a su lado.
  float side = mod(ang + SECTOR * 0.5, SECTOR) - SECTOR * 0.5;
  vec2 p = r * vec2(cos(side), abs(sin(side)));
  vec2 tip = vec2(1.18, 0.0);
  vec2 notch = 0.55 * vec2(cos(SECTOR * 0.5), sin(SECTOR * 0.5));
  vec2 e = notch - tip;
  vec2 w = p - tip;
  float along = clamp(dot(w, e) / dot(e, e), 0.0, 1.0);
  float d = length(w - e * along);
  float sd = (e.x * w.y - e.y * w.x) > 0.0 ? -d : d; // negativo dentro

  vec3 col = vec3(0.0);
  float alpha = 0.0;

  // Resplandor alrededor de la estrella.
  if (sd > 0.0) {
    float glow = exp(-sd * 7.0);
    col = uMid * glow * 1.1;
    alpha = glow * 0.75;
    // Destellos finos en las cinco puntas.
    float ray = exp(-abs(sin(side)) * r * 38.0) * exp(-max(r - 1.18, 0.0) * 3.5) * step(1.0, r);
    ray *= 0.6 + 0.4 * sin(uTime * 2.0 + floor((ang + SECTOR * 0.5) / SECTOR) * 1.7);
    col += uHot * ray;
    alpha = max(alpha, ray);
  } else {
    // Volumen: cada punta tiene una cara con luz y otra en sombra.
    float facet = side > 0.0 ? 1.0 : 0.55;
    float depth = clamp(-sd * 3.2, 0.0, 1.0);
    col = mix(uMid * 0.95, uDark * 1.5, depth * 0.55) * facet + uDark * 0.5;
    // Arista central de cada punta.
    col += uHot * exp(-abs(sin(side)) * r * 46.0) * 0.45 * smoothstep(0.18, 0.4, r);
    // Circuitos: pistas en ángulo recto con puntos de unión por los que pasa la luz.
    vec2 g = q * 6.5;
    vec2 cell = floor(g);
    vec2 f = fract(g) - 0.5;
    float pick = hash(vec3(cell, 3.0));
    float wire = pick < 0.34 ? abs(f.y) : (pick < 0.68 ? abs(f.x) : 9.0);
    float track = smoothstep(0.09, 0.02, wire);
    float node = smoothstep(0.2, 0.12, length(f)) * step(0.82, hash(vec3(cell, 8.0)));
    float flow = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(uTime * 2.4 - r * 9.0 + pick * 6.0), 3.0);
    col += uHot * (track * 0.32 + node * 0.8) * flow;
    alpha = 1.0;
  }

  // Borde de neón con un pulso de luz que da la vuelta.
  float edge = exp(-abs(sd) * 34.0);
  float pulse = pow(0.5 + 0.5 * cos(ang - uTime * 1.8), 10.0);
  col += uHot * edge * (0.85 + pulse) + vec3(1.0) * edge * pulse * 0.6;
  alpha = max(alpha, edge);

  // Núcleo encendido.
  float core = exp(-r * r * 22.0);
  col += mix(uHot, vec3(1.0), 0.6) * core * (0.85 + 0.15 * sin(uTime * 3.0));
  float halo = exp(-abs(r - 0.27) * 60.0);
  col += uHot * halo * 0.7;
  alpha = max(alpha, max(core, halo));

  // Anillo de datos: trazos que giran y un punto en órbita.
  float turn = fract((ang - uTime * 0.45) / TAU);
  float dash = step(0.45, fract(turn * 26.0));
  float ring = smoothstep(0.022, 0.006, abs(r - 1.2)) * dash * (0.35 + 0.65 * turn);
  vec2 dotAt = 1.2 * vec2(sin(uTime * 0.9), cos(uTime * 0.9));
  float sat = exp(-dot(q - dotAt, q - dotAt) * 420.0);
  col += uHot * ring * 0.9 + mix(uHot, vec3(1.0), 0.7) * sat * 1.4;
  alpha = max(alpha, max(ring * 0.9, sat));

  float fade = smoothstep(1.75, 1.35, r);
  gl_FragColor = vec4(col * fade, alpha * fade);
}
`;

/** Línea de luz recta con puntos brillantes que van de la esfera (A) a la estrella (B). */
export const BEAM = `${COMMON}
uniform vec2 uA;
uniform vec2 uB;
uniform vec3 uHot;

void main() {
  vec2 ab = uB - uA;
  float len = max(length(ab), 1.0);
  float t = clamp(dot(vPx - uA, ab) / (len * len), 0.0, 1.0);
  float d = length(vPx - uA - ab * t) / uScale;
  float line = exp(-d * d * 0.9) * 0.75 + exp(-d * 0.45) * 0.22;
  float dots = 0.0;
  for (int i = 0; i < 3; i++) {
    float at = fract(uTime * 0.55 + float(i) / 3.0);
    float dd = length(vPx - (uA + ab * at)) / uScale;
    dots += exp(-dd * dd * 0.16);
  }
  vec3 col = mix(vec3(0.75, 0.92, 1.0), uHot, t) * line + vec3(1.0) * dots;
  float alpha = clamp(line + dots, 0.0, 1.0);
  gl_FragColor = vec4(col, alpha);
}
`;
