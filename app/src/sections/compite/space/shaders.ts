/** Los dibujos de la esfera de energía, los dos soles y las líneas de luz (WebGL 1). */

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

/** Un sol: manchas que giran, borde oscurecido, corona de llamas y destellos finos por detrás. */
export const SUN = `${COMMON}
uniform vec2 uCenter;
uniform float uR;
uniform vec3 uDark;
uniform vec3 uMid;
uniform vec3 uHot;

void main() {
  vec2 q = (vPx - uCenter) / uR;
  float r = length(q);
  float ang = atan(q.y, q.x);
  vec3 dir = vec3(cos(ang), sin(ang), 0.0);
  vec3 col = vec3(0.0);
  float alpha = 0.0;

  // Destellos finos, por detrás de todo.
  float ray = pow(noise(dir * 16.0 + vec3(0.0, 0.0, uTime * 0.35)), 7.0) * exp(-(r - 1.0) * 2.2);
  // Corona de llamas.
  float flame = fbm(dir * 3.5 + vec3(0.0, 0.0, r * 3.0 - uTime * 0.9));
  float corona = exp(-max(r - 1.0, 0.0) * (7.5 - flame * 5.5)) * (0.45 + flame);
  if (r > 0.96) {
    col = mix(uMid, uHot, clamp(corona - 0.55, 0.0, 1.0)) * corona + uHot * ray * 1.6;
    alpha = clamp(corona * 0.9 + ray, 0.0, 1.0);
  }
  if (r < 1.02) {
    float z = sqrt(max(1.0 - r * r, 0.0));
    vec3 p = spin(vec3(q, z), uTime * 0.22);
    float gran = fbm(p * 6.0 + vec3(0.0, 0.0, uTime * 0.18));
    float big = fbm(p * 2.2 + 4.0);
    float heat = gran * 1.35 + big * 0.5 - 0.55;
    vec3 surf = mix(uDark, uMid, smoothstep(0.1, 0.55, heat));
    surf = mix(surf, uHot, smoothstep(0.5, 0.92, heat));
    surf *= 1.0 - 0.6 * smoothstep(0.62, 0.78, noise(p * 3.3 + 9.0));
    surf *= 0.34 + 0.86 * pow(z, 0.55);
    surf += uMid * pow(1.0 - z, 3.0) * 0.55;
    float inside = smoothstep(1.02, 0.97, r);
    col = mix(col, surf, inside);
    alpha = mix(alpha, 1.0, inside);
  }
  float fade = smoothstep(2.1, 1.55, r);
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
