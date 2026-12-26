/** Los dibujos de la espiral cósmica, las dos estrellas y las líneas de luz (WebGL 1). */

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
`;

/**
 * La espiral cósmica, el centro de la pantalla (lo que se toca): una galaxia inclinada en granate,
 * rojo y blanco, con un núcleo pequeño y encendido, brazos de nebulosa con polvo oscuro, estrellas
 * que titilan y líneas de datos que van hacia dentro. Gira despacio; al analizar acelera, la
 * recorre un haz de radar y salen ondas.
 */
export const GALAXY = `${COMMON}
uniform vec2 uCenter;
uniform float uR;
uniform float uEnergy;
uniform float uDim;

const float PI = 3.14159265;

void main() {
  vec2 d = (vPx - uCenter) / uR;
  // El disco, girado 15 grados e inclinado (como una galaxia vista de lado).
  vec2 q = vec2(0.966 * d.x + 0.259 * d.y, -0.259 * d.x + 0.966 * d.y);
  q.y *= 1.6;
  float r = length(q);
  if (r > 1.25) discard;
  float a = atan(q.y, q.x);
  float turn = uTime * 0.16;
  float c = cos(turn);
  float sn = sin(turn);
  // Coordenadas que giran con la galaxia (polvo y estrellas).
  vec2 p = mat2(c, sn, -sn, c) * q;
  float lr = log(r + 0.03);
  // Brazos en espiral logarítmica, algo revueltos para que parezcan nebulosa.
  float s = a - lr * 2.8 + turn + (noise(vec3(p * 2.2, 0.5)) - 0.5) * 0.8;
  float arm = pow(0.5 + 0.5 * cos(2.0 * s), 2.5);
  float knot = fbm(vec3(p * 4.5, 1.7));
  float grain = noise(vec3(p * 17.0, 3.1));
  float lane = pow(0.5 + 0.5 * cos(2.0 * s + 1.7), 8.0) * smoothstep(0.12, 0.35, r);
  float neb = arm * (smoothstep(0.25, 0.75, knot) * 1.5 + grain * 0.55);
  neb *= 1.0 - 0.75 * lane;
  float disk = exp(-r * r * 1.8);
  vec3 granate = vec3(0.45, 0.03, 0.12);
  vec3 red = vec3(0.92, 0.12, 0.24);
  vec3 pink = vec3(1.0, 0.6, 0.68);
  vec3 white = vec3(1.0, 0.95, 0.94);
  vec3 tone = mix(granate, red, smoothstep(0.35, 0.7, knot));
  tone = mix(tone, pink, smoothstep(0.5, 0.08, r));
  vec3 col = tone * neb * disk * 1.9 + granate * disk * 0.16;
  // Línea de datos por el centro de cada brazo, con impulsos que van hacia el núcleo.
  float ds = abs(mod(s + PI * 0.5, PI) - PI * 0.5);
  float line = smoothstep(1.6 * uScale, 0.2 * uScale, ds * r * uR / 2.97);
  float dash = step(0.45, fract(lr * 7.0 + uTime * 0.7));
  float packet = pow(0.5 + 0.5 * sin(lr * 8.0 + uTime * 3.0), 24.0);
  float reach = smoothstep(0.1, 0.28, r) * smoothstep(1.05, 0.6, r);
  col += (pink * line * dash * 0.5 + white * line * packet * 1.2) * reach;
  // Núcleo pequeño y encendido.
  float core = exp(-r * r * 60.0);
  col += white * core * (1.2 + 0.35 * uEnergy * sin(uTime * 6.0));
  col += mix(red, pink, 0.5) * exp(-r * r * 12.0) * 0.6;
  // Estrellas en dos tamaños, más juntas sobre los brazos.
  for (int i = 0; i < 2; i++) {
    float fi = float(i);
    vec2 g = p * (17.0 + fi * 21.0);
    vec2 cell = floor(g);
    float pick = hash(vec3(cell, 7.0 + fi));
    if (pick > 0.9 - arm * 0.3) {
      vec2 at = vec2(hash(vec3(cell, 1.0 + fi)), hash(vec3(cell, 2.0 + fi))) * 0.6 + 0.2;
      float tw = 0.6 + 0.4 * sin(uTime * (1.5 + fi) + pick * 60.0);
      float pt = smoothstep(0.18, 0.0, length(fract(g) - at));
      col += white * pt * tw * (0.2 + arm * 1.1) * smoothstep(1.15, 0.2, r) * (1.0 - 0.35 * fi);
    }
  }
  // Marco de datos: una órbita a trazos alrededor.
  float ring = smoothstep(0.016, 0.004, abs(r - 1.1)) * step(0.5, fract(a * 9.0 / PI - uTime * 0.25));
  col += red * ring * 0.45;
  // Al analizar: haz de radar y ondas que salen del núcleo.
  if (uEnergy > 0.01) {
    float sweep = pow(max(cos(a + uTime * 1.6), 0.0), 26.0) * smoothstep(1.15, 0.1, r);
    col += vec3(1.0, 0.75, 0.78) * sweep * (0.2 + arm * 0.6) * uEnergy;
    float wave = pow(0.5 + 0.5 * sin((r - uTime * 0.7) * 15.0), 12.0) * smoothstep(1.2, 0.2, r);
    col += red * wave * 0.6 * uEnergy;
    col += white * core * uEnergy * 0.8;
    col *= 1.0 + 0.25 * uEnergy;
  }
  col *= smoothstep(1.25, 0.8, r) * uDim;
  // Brillo suave, sin quemar los blancos.
  col = vec3(1.0) - exp(-col * 1.4);
  gl_FragColor = vec4(col, max(col.r, max(col.g, col.b)));
}
`;

/**
 * Una estrella de cinco puntas con aire tecnológico: facetas que dan volumen, borde de neón con un
 * pulso que lo recorre, circuitos por dentro, un núcleo encendido y un anillo de datos que gira.
 * `uReveal` (0 a 1) la hace aparecer: se traza el contorno, una línea de escaneo la rellena y se
 * enciende. Con 1 es la estrella de siempre.
 */
export const STAR = `${COMMON}
uniform vec2 uCenter;
uniform float uR;
uniform vec3 uDark;
uniform vec3 uMid;
uniform vec3 uHot;
uniform float uReveal;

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

  // Aparición: contorno (0–0,45), escaneo de abajo arriba (0,3–0,8) y encendido (0,7–1).
  float trace = clamp(uReveal / 0.45, 0.0, 1.0);
  float fill = clamp((uReveal - 0.3) / 0.5, 0.0, 1.0);
  float ignite = clamp((uReveal - 0.7) / 0.3, 0.0, 1.0);
  float turnAt = fract(ang / TAU + 1.0);
  float traced = step(turnAt, trace);
  float front = mix(-1.25, 1.25, fill);
  float filled = step(q.y, front);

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
    col *= ignite;
    alpha *= ignite;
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
    col *= filled;
    alpha = filled;
  }
  // La línea de escaneo, mientras rellena.
  if (fill > 0.0 && fill < 1.0 && sd <= 0.0) {
    float scan = exp(-abs(q.y - front) * 30.0);
    col += mix(uHot, vec3(1.0), 0.5) * scan;
    alpha = max(alpha, scan);
  }

  // Borde de neón con un pulso de luz que da la vuelta.
  float edge = exp(-abs(sd) * 34.0);
  float pulse = pow(0.5 + 0.5 * cos(ang - uTime * 1.8), 10.0);
  col += (uHot * edge * (0.85 + pulse) + vec3(1.0) * edge * pulse * 0.6) * traced;
  alpha = max(alpha, edge * traced);
  if (trace < 1.0) {
    float head = exp(-abs(turnAt - trace) * 60.0) * edge;
    col += vec3(1.0) * head * 1.5;
    alpha = max(alpha, head);
  }

  // Núcleo encendido.
  float core = exp(-r * r * 22.0);
  col += mix(uHot, vec3(1.0), 0.6) * core * (0.85 + 0.15 * sin(uTime * 3.0)) * ignite;
  float halo = exp(-abs(r - 0.27) * 60.0);
  col += uHot * halo * 0.7 * ignite;
  alpha = max(alpha, max(core, halo) * ignite);

  // Anillo de datos: trazos que giran y un punto en órbita.
  float turn = fract((ang - uTime * 0.45) / TAU);
  float dash = step(0.45, fract(turn * 26.0));
  float ring = smoothstep(0.022, 0.006, abs(r - 1.2)) * dash * (0.35 + 0.65 * turn);
  vec2 dotAt = 1.2 * vec2(sin(uTime * 0.9), cos(uTime * 0.9));
  float sat = exp(-dot(q - dotAt, q - dotAt) * 420.0);
  col += (uHot * ring * 0.9 + mix(uHot, vec3(1.0), 0.7) * sat * 1.4) * fill;
  alpha = max(alpha, max(ring * 0.9, sat) * fill);

  float fade = smoothstep(1.75, 1.35, r);
  gl_FragColor = vec4(col * fade, alpha * fade);
}
`;

/** Línea de luz recta con puntos brillantes que van del núcleo de la espiral (A) a la estrella (B). */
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
  vec3 col = mix(vec3(1.0, 0.86, 0.88), uHot, t) * line + vec3(1.0) * dots;
  float alpha = clamp(line + dots, 0.0, 1.0);
  gl_FragColor = vec4(col, alpha);
}
`;
