/**
 * El agujero negro. No es una imagen: para cada punto se sigue el camino de la luz, que se curva al pasar cerca,
 * y por eso el disco de atrás se ve por encima y por debajo. Se calcula una vez por fotograma en una textura
 * pequeña y de ahí se pinta (y se usa para el brillo).
 */
import {
  Mesh,
  Plane,
  Program,
  RenderTarget,
  Triangle,
  type Camera,
  type OGLRenderingContext,
  type Renderer,
  type Transform,
} from 'ogl';
import { SCREEN_VERT } from './shaders';

/** Medio lado del cuadro donde se dibuja, en unidades del universo. */
export const HOLE_SIZE = 1.8;
/** Radio del disco de luz, por fuera. */
export const DISC_OUTER = 1.62;

const marchFrag = (steps: number, light: number): string => /* glsl */ `#version 300 es
precision highp float;
in vec2 vUv;
uniform vec3 uEye, uRight, uUp;
uniform float uTime;
out vec4 color;
const float RS = 0.19, INNER = 0.5, OUTER = ${DISC_OUTER.toFixed(2)}, EDGE = ${HOLE_SIZE.toFixed(2)};
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
/** Ruido que se cierra al dar la vuelta (x se repite cada 'wrap'). */
float ring(vec2 p, float wrap) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = mod(i.x, wrap), b = mod(i.x + 1.0, wrap);
  return mix(mix(hash(vec2(a, i.y)), hash(vec2(b, i.y)), f.x), mix(hash(vec2(a, i.y + 1.0)), hash(vec2(b, i.y + 1.0)), f.x), f.y);
}
float threads(float rho, float turn, float phase) {
  // Lo de dentro gira más deprisa: el giro va por tramos que se funden, para que no se enrede sin fin.
  float w = turn - phase * 0.16 * pow(rho, -1.5);
  float bend = w + log(rho) * 0.42;
  float fine = ring(vec2(bend * 18.0, rho * 46.0), 18.0);
  float wide = ring(vec2(bend * 7.0, rho * 13.0 + 7.0), 7.0);
  float hair = ring(vec2(bend * 30.0, rho * 110.0 + 3.0), 30.0);
  return fine * 0.45 + wide * 0.35 + hair * 0.35;
}
vec4 disc(vec3 at, float rho, vec3 dir) {
  float turn = atan(at.z, at.x) / 6.2831853 + 0.5;
  float a = fract(uTime / 9.0), b = fract(uTime / 9.0 + 0.5);
  float n = mix(threads(rho, turn, a * 9.0), threads(rho, turn, b * 9.0), abs(a * 2.0 - 1.0));
  n = smoothstep(0.26, 0.92, n);
  float heat = pow(INNER / rho, 1.35);
  float body = smoothstep(INNER, INNER + 0.05, rho) * (1.0 - smoothstep(OUTER * 0.55, OUTER, rho + (n - 0.5) * 0.35));
  // El lado que viene hacia ti brilla más.
  float toward = dot(normalize(vec3(-at.z, 0.0, at.x)), -dir);
  float power = heat * (0.34 + 1.55 * n) * pow(1.0 + 0.3 * toward, 2.2);
  vec3 c = mix(vec3(0.30, 0.012, 0.03), vec3(0.93, 0.07, 0.10), smoothstep(0.03, 0.42, power));
  c = mix(c, vec3(1.0, 0.42, 0.36), smoothstep(0.42, 0.85, power));
  c = mix(c, vec3(1.0, 0.93, 0.9), smoothstep(0.8, 1.45, power));
  float cover = body * clamp(0.12 + n * 1.05 + heat * 0.35, 0.0, 1.0);
  return vec4(c * (0.35 + power * 1.15), cover);
}
void main() {
  vec2 q = vUv * 2.0 - 1.0;
  vec3 plane = (uRight * q.x + uUp * q.y) * EDGE;
  float off = dot(plane, plane);
  color = vec4(0.0);
  if (off >= EDGE * EDGE) return;
  vec3 dir = normalize(plane - uEye);
  vec3 p = plane - dir * sqrt(EDGE * EDGE - off);
  vec3 spin = cross(p, dir);
  float h2 = dot(spin, spin);
  vec3 light = vec3(0.0);
  float cover = 0.0, nearest = 9.0;
  bool fell = false;
  for (int i = 0; i < ${String(steps)}; i++) {
    float r = length(p);
    nearest = min(nearest, r);
    if (r < RS) { fell = true; break; }
    if ((r > EDGE + 0.02 && dot(p, dir) > 0.0) || cover > 0.985) break;
    float dt = clamp((r - RS * 0.8) * ${(steps > 60 ? 0.2 : steps > 36 ? 0.28 : 0.36).toFixed(2)}, 0.012, 0.3);
    dir -= 1.5 * RS * h2 * p / pow(r, 5.0) * dt;
    vec3 next = p + dir * dt;
    if (p.y * next.y < 0.0) {
      vec3 at = mix(p, next, p.y / (p.y - next.y));
      float rho = length(at.xz);
      if (rho > INNER && rho < OUTER) {
        vec4 d = disc(at, rho, normalize(dir));
        light += (1.0 - cover) * d.rgb * d.a;
        cover += (1.0 - cover) * d.a;
      }
    }
    p = next;
  }
  // El anillo fino de luz que da vueltas al borde de la sombra.
  float halo = exp(-pow((nearest - RS * 1.5) / 0.03, 2.0));
  light += (1.0 - cover) * mix(vec3(1.0, 0.3, 0.28), vec3(1.0, 0.92, 0.9), halo) * halo * 0.9;
  if (fell) cover = 1.0;
  cover = max(cover, halo * 0.8);
  color = vec4(min(light * ${light.toFixed(2)}, vec3(1.0)), cover);
}`;

const SHOW_VERT = /* glsl */ `#version 300 es
precision highp float;
in vec2 position;
uniform vec3 uRight, uUp;
uniform mat4 viewMatrix, projectionMatrix;
out vec2 vUv;
void main() {
  vUv = position + 0.5;
  vec3 p = (uRight * position.x + uUp * position.y) * ${(HOLE_SIZE * 2).toFixed(2)};
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;

const SHOW_FRAG = /* glsl */ `#version 300 es
precision mediump float;
in vec2 vUv;
uniform sampler2D tHole;
uniform float uHole, uFade;
out vec4 color;
void main() {
  vec4 c = texture(tHole, vUv) * uHole * uFade;
  if (c.a < 0.01) discard;
  color = c;
}`;

export interface HoleSpec {
  /** Lado de la textura, en píxeles. */
  readonly pixels: number;
  readonly steps: number;
  /** Para las películas: baja la luz para que lo más brillante conserve su dibujo (1 si no se dice). */
  readonly light?: number;
}

export class Hole {
  private readonly basis = {
    uEye: { value: [0, 0, 8] },
    uRight: { value: [1, 0, 0] },
    uUp: { value: [0, 1, 0] },
  };
  private readonly show: Mesh;
  private march: Mesh | null = null;
  private target: RenderTarget | null = null;
  private key = '';

  constructor(
    private readonly gl: OGLRenderingContext,
    parent: Transform,
    private readonly shared: Record<string, { value: unknown }>,
  ) {
    this.show = new Mesh(gl, {
      frustumCulled: false,
      renderOrder: 0,
      geometry: new Plane(gl),
      program: new Program(gl, {
        vertex: SHOW_VERT,
        fragment: SHOW_FRAG,
        uniforms: { ...shared, ...this.basis, tHole: { value: null } },
        transparent: true,
        cullFace: false,
      }),
    });
    this.show.program.setBlendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.show.visible = false;
    this.show.setParent(parent);
  }

  private prepare({ pixels, steps, light = 1 }: HoleSpec): void {
    const key = [pixels, steps, light].join('/');
    if (key === this.key) return;
    this.key = key;
    this.march?.program.remove();
    if (this.target) {
      this.gl.deleteTexture(this.target.texture.texture);
      this.gl.deleteFramebuffer(this.target.buffer);
    }
    this.target = new RenderTarget(this.gl, { width: pixels, height: pixels, depth: false });
    this.march = new Mesh(this.gl, {
      geometry: new Triangle(this.gl),
      program: new Program(this.gl, {
        vertex: SCREEN_VERT,
        fragment: marchFrag(steps, light),
        uniforms: { ...this.shared, ...this.basis },
        depthTest: false,
        depthWrite: false,
      }),
    });
    this.show.program.uniforms['tHole'] = { value: this.target.texture };
  }

  /** Calcula el agujero visto desde la cámara. `on`: cuánto se ve (0 a 1). */
  update(renderer: Renderer, camera: Camera, spec: HoleSpec, on: number): void {
    this.show.visible = on > 0.002;
    if (!this.show.visible) return;
    this.prepare(spec);
    if (!this.march || !this.target) return;
    const axis = (at: number): number[] =>
      Array.from({ length: 3 }, (_, k) => camera.worldMatrix[at + k] ?? 0);
    this.basis.uRight.value = axis(0);
    this.basis.uUp.value = axis(4);
    this.basis.uEye.value = axis(12);
    this.gl.clearColor(0, 0, 0, 0);
    renderer.render({ scene: this.march, target: this.target });
  }
}
