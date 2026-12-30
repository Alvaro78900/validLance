/**
 * Las galaxias de los agentes: un disco enorme visto casi desde dentro, con su luz en el centro (ahí están ellos). El gas se
 * calcula una sola vez en una textura y después solo gira, así cuesta muy poco. No se parece a la espiral de
 * Compite: la de Astro tiene tres brazos finos y se ve de lado, saliéndose de la pantalla; la de Orión son anillos
 * dorados y granates.
 */
import { Geometry, Mat4, Mesh, Program, RenderTarget, Triangle, type Camera, type OGLRenderingContext, type Transform } from 'ogl'; // prettier-ignore
import type { Renderer } from 'ogl';
import { ARMS, CURL, GALAXY_RADIUS, GALAXY_SPIN, RINGS, onDisc, onRings, type GalaxyKind } from './disc';
import { SCREEN_VERT } from './shaders';
import { random } from './shapes';
import { PAINT } from './worlds';

const f = (n: number): string => n.toFixed(4);

/** El gas del disco visto desde arriba. */
const GAS = /* glsl */ `${PAINT}
void main() {
  vec2 q = vUv * 2.0 - 1.0;
  float r = length(q), a = atan(q.y, q.x);
  float warp = fbm(vec3(q * 2.4, 3.0), 4) - 0.5;
  float s = a + log(r + 0.05) * ${f(CURL)} + warp * 1.1;
  float arm = pow(0.5 + 0.5 * cos(${f(ARMS)} * s), 2.6);
  float spur = pow(0.5 + 0.5 * cos(${f(ARMS * 2)} * s + 1.4 + warp * 5.0), 5.0) * 0.45;
  vec2 fold = q * 6.0 + (vec2(fbm(vec3(q * 3.6, 4.0), 3), fbm(vec3(q * 3.6, 9.0), 3)) - 0.5) * 3.4;
  float knot = fbm(vec3(fold, 1.7), 6);
  float fine = fbm(vec3(fold * 3.3, 7.0), 4);
  // El polvo oscuro va por dentro de cada brazo.
  float lane = pow(0.5 + 0.5 * cos(${f(ARMS)} * s - 1.25), 5.0) * smoothstep(0.10, 0.28, r) * smoothstep(0.25, 0.6, fine + 0.15);
  float fall = exp(-r * 2.3) * 1.25 * smoothstep(1.0, 0.45, r);
  float gas = (arm + spur) * smoothstep(0.32, 0.74, knot) * (0.55 + 0.9 * fine);
  vec3 c = mix(vec3(0.30, 0.012, 0.040), vec3(0.88, 0.075, 0.15), smoothstep(0.36, 0.72, knot)) * gas * 1.25;
  // Zonas donde nacen estrellas: puntos claros sueltos sobre los brazos.
  float birth = smoothstep(0.66, 0.80, fbm(vec3(q * 15.0, 2.0), 4)) * arm;
  c += vec3(1.0, 0.52, 0.54) * birth * 0.75;
  c += vec3(0.20, 0.010, 0.026) * (0.5 + 0.5 * knot);
  // Anillos finísimos, como las vueltas de un disco.
  float ring = pow(0.5 + 0.5 * cos(r * 95.0 + warp * 9.0), 8.0);
  c += vec3(0.62, 0.07, 0.12) * ring * 0.10 * (0.3 + arm);
  c *= (1.0 - 0.88 * lane) * fall;
  c += vec3(1.0, 0.45, 0.42) * exp(-r * 9.0) * 0.55;
  color = vec4(c, 1.0);
}`;

/** El de Orión: anillos de oro con vetas a lo largo y polvo oscuro entre uno y otro. */
const RING_GAS = /* glsl */ `${PAINT}
void main() {
  vec2 q = vUv * 2.0 - 1.0;
  float r = length(q) + 1e-4;
  vec2 way = q / r;
  r += (fbm(vec3(q * 2.2, 5.0), 3) - 0.5) * 0.045;
  // Las vetas siguen la vuelta: cambian deprisa hacia fuera y despacio a lo largo.
  float vein = fbm(vec3(r * 34.0, way * 2.6), 5);
  float fine = fbm(vec3(r * 90.0, way * 5.0), 4);
  float clump = fbm(vec3(r * 5.0, way * 4.5 + 3.0), 5);
  vec3 c = vec3(0.0);
${RINGS.map(
  ({ at, wide, part }, i) =>
    `  { float d = (r - ${f(at)}) / ${f(wide * 1.5)}; float body = exp(-d * d) * ${f(0.55 + part)} * (0.35 + 1.1 * smoothstep(0.3, 0.7, vein)) * (0.5 + 0.8 * clump);
    c += mix(vec3(0.50, 0.030, 0.060), vec3(0.92, 0.58, 0.20), smoothstep(0.35, 0.75, fine * 0.5 + clump * 0.5 + ${f(0.12 - i * 0.12)})) * body; }`,
).join('\n')}
  // Entre los anillos, granate muy apagado con polvo oscuro.
  c *= 0.62;
  c += vec3(0.13, 0.007, 0.018) * exp(-r * 1.7) * (0.35 + 0.9 * vein) * smoothstep(1.0, 0.6, r);
  c *= 1.0 - 0.7 * smoothstep(0.56, 0.74, fine) * smoothstep(0.2, 0.34, r);
  float birth = smoothstep(0.64, 0.78, fbm(vec3(q * 17.0, 6.0), 4));
  c += vec3(1.0, 0.80, 0.50) * birth * 0.4 * exp(-pow((r - ${f(RINGS[0].at)}) / 0.07, 2.0));
  c += vec3(1.0, 0.66, 0.30) * exp(-r * 9.0) * 0.4;
  color = vec4(c, 1.0);
}`;

/** De cada píxel sale una mirada que corta el disco; en el centro, la luz de millones de estrellas juntas. */
const DISC = /* glsl */ `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D tGas;
uniform mat4 uBack;
uniform float uSpinAt, uShow, uGold;
out vec4 color;
vec3 gas(vec3 eye, vec3 d, float h) {
  float t = (h - eye.y) / d.y;
  if (t < 0.0) return vec3(0.0);
  vec2 p = (eye + d * t).xz / ${f(GALAXY_RADIUS)};
  if (dot(p, p) > 1.0) return vec3(0.0);
  float c = cos(uSpinAt), s = sin(uSpinAt);
  return texture(tGas, (mat2(c, s, -s, c) * p) * 0.5 + 0.5).rgb;
}
void main() {
  vec2 n = vUv * 2.0 - 1.0;
  vec4 a = uBack * vec4(n, -1.0, 1.0), b = uBack * vec4(n, 1.0, 1.0);
  vec3 eye = a.xyz / a.w, d = normalize(b.xyz / b.w - eye);
  // Tres láminas muy juntas: el gas tiene grosor.
  vec3 c = gas(eye, d, 0.0) * 0.6 + gas(eye, d, 0.045) * 0.25 + gas(eye, d, -0.045) * 0.25;
  // El corazón, achatado como el disco y sin borde.
  vec3 squash = vec3(1.0, 1.7, 1.0);
  vec3 e = eye * squash, v = normalize(d * squash);
  float near = length(e - v * dot(e, v));
  c += mix(vec3(1.0, 0.30, 0.30), vec3(1.0, 0.50, 0.16), uGold) * exp(-near * 3.6) * 0.34 + mix(vec3(1.0, 0.74, 0.68), vec3(1.0, 0.82, 0.55), uGold) * exp(-near * 8.5) * 0.5;
  color = vec4(c * uShow, 0.0);
}`;

const STAR_VERT = /* glsl */ `#version 300 es
precision highp float;
in vec4 star;
uniform mat4 modelViewMatrix, projectionMatrix;
uniform float uSpinAt, uSize, uGold;
out vec3 vColor;
void main() {
  float c = cos(uSpinAt), s = sin(uSpinAt), k = fract(star.w * 7.31), big = pow(star.w, 26.0);
  vec4 mv = modelViewMatrix * vec4(star.x * c + star.z * s, star.y, star.z * c - star.x * s, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = max(1.0, (0.0052 + mix(0.026, 0.013, uGold) * big) * uSize / -mv.z);
  vColor = mix(mix(vec3(0.85, 0.10, 0.15), vec3(0.92, 0.42, 0.12), uGold), mix(vec3(1.0, 0.86, 0.83), vec3(1.0, 0.90, 0.70), uGold), k * k + big) * mix(0.3, 1.0, smoothstep(0.0, 1.0, length(star.xz))) * (0.13 + 0.25 * k + 1.5 * big) * mix(1.0, 0.34, uGold);
}`;
const STAR_FRAG = /* glsl */ `#version 300 es
precision mediump float;
in vec3 vColor;
out vec4 color;
void main() { color = vec4(vColor * smoothstep(1.0, 0.0, length(gl_PointCoord * 2.0 - 1.0)), 0.0); }`;

export interface GalaxySpec {
  /** Lado de la textura del gas. */
  readonly pixels: number;
  /** Estrellas propias (las películas); en directo las ponen las partículas del motor. */
  readonly stars?: number;
  readonly kind?: GalaxyKind;
}

export class Galaxy {
  private readonly disc: Mesh;
  private readonly gas: Mesh;
  private readonly texture: RenderTarget;
  private readonly stars: Mesh | null = null;
  private painted = false;

  constructor(
    gl: OGLRenderingContext,
    parent: Transform,
    { pixels, stars = 0, kind = 'brazos' }: GalaxySpec,
  ) {
    const uGold = { value: kind === 'anillos' ? 1 : 0 };
    const triangle = new Triangle(gl);
    const values = { uLoop: 0, uAspect: 1, uHalf: 1, uTurn: 0, uMove: [0, 0] };
    this.texture = new RenderTarget(gl, { width: pixels, height: pixels, depth: false });
    this.gas = new Mesh(gl, {
      geometry: triangle,
      program: new Program(gl, {
        vertex: SCREEN_VERT,
        fragment: kind === 'anillos' ? RING_GAS : GAS,
        uniforms: Object.fromEntries(Object.entries(values).map(([name, value]) => [name, { value }])),
        depthTest: false,
        depthWrite: false,
      }),
    });
    const add = { transparent: true, depthTest: false, depthWrite: false, cullFace: false } as const;
    const program = new Program(gl, {
      vertex: SCREEN_VERT,
      fragment: DISC,
      uniforms: {
        tGas: { value: this.texture.texture },
        uBack: { value: new Mat4() },
        uSpinAt: { value: 0 },
        uShow: { value: 1 },
        uGold,
      },
      ...add,
    });
    program.setBlendFunc(gl.ONE, gl.ONE);
    this.disc = new Mesh(gl, { frustumCulled: false, renderOrder: -1, geometry: triangle, program });
    this.disc.setParent(parent);
    if (!stars) return;
    const rnd = random(77);
    const inside = kind === 'anillos' ? onRings : onDisc;
    const data = new Float32Array(stars * 4);
    for (let i = 0; i < stars; i++) data.set([...inside(rnd), rnd()], i * 4);
    const dots = new Program(gl, {
      vertex: STAR_VERT,
      fragment: STAR_FRAG,
      uniforms: { uSpinAt: { value: 0 }, uSize: { value: 1 }, uGold },
      ...add,
    });
    dots.setBlendFunc(gl.ONE, gl.ONE);
    const geometry = new Geometry(gl, { star: { size: 4, data } });
    this.stars = new Mesh(gl, { mode: gl.POINTS, frustumCulled: false, geometry, program: dots });
    this.stars.setParent(parent);
  }

  set visible(on: boolean) {
    this.disc.visible = on;
  }

  /** `size`: el alto del dibujo en píxeles (para el tamaño de las estrellas propias). */
  update(
    renderer: Renderer,
    camera: Camera,
    { time, show, size = 0 }: { readonly time: number; readonly show: number; readonly size?: number },
  ): void {
    if (!this.painted) {
      renderer.render({ scene: this.gas, target: this.texture });
      this.painted = true;
    }
    const { uniforms } = this.disc.program;
    uniforms['uBack'] = { value: new Mat4().inverse(camera.projectionViewMatrix) };
    uniforms['uSpinAt'] = { value: time * GALAXY_SPIN };
    uniforms['uShow'] = { value: show };
    if (!this.stars) return;
    const [half = 1] = [camera.projectionMatrix[5]];
    this.stars.program.uniforms['uSpinAt'] = { value: time * GALAXY_SPIN };
    this.stars.program.uniforms['uSize'] = { value: size * half * 0.5 };
  }
}
