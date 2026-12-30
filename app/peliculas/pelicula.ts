/**
 * Dibuja, fotograma a fotograma y a la máxima calidad, lo que el móvil enseña como vídeo o imagen: la V con su
 * órbita, el agujero negro y los cuerpos de `cuerpos.ts`. Usa los mismos dibujos que el motor en directo. No forma parte de la app: solo la abre
 * `generar.mjs`, que guarda los fotogramas y hace los vídeos.
 */
import { Camera, Geometry, Mesh, Program, Renderer, RenderTarget, Transform, Triangle, Vec3 } from 'ogl';
import { City } from '../src/engine/city';
import { Galaxy } from '../src/engine/galaxy';
import { Hole } from '../src/engine/hole';
import { BLUR_FRAG, NOISE, SCREEN_VERT, SOLID_VERT } from '../src/engine/shaders';
import {
  gauss,
  orbitPoint,
  random,
  rockTriangles,
  vTriangles,
  type Vec3 as Point,
} from '../src/engine/shapes';
import {
  BODIES,
  DUST_FRAG,
  DUST_VERT,
  SPIRAL_COUNT,
  isBody,
  spiralData,
  type BodyName,
  type Layer,
} from './cuerpos';
import { PORTRAITS, isPortrait, type PortraitName } from './personajes';

type FilmName =
  'v' | 'agujero' | 'galaxia' | 'galaxia-orion' | 'ciudad' | 'ciudad-ancha' | BodyName | PortraitName;

interface Film {
  readonly width: number;
  readonly height: number;
  /** Medio ancho de lo que se ve, en unidades del dibujo. */
  readonly half: number;
  readonly distance: number;
  /** Cuánto brillo se suma: cerca, medio y lejos. */
  readonly glow: readonly [number, number, number];
  /** A partir de qué luz brilla. */
  readonly cut: number;
  /** Cuánta luz por encima del blanco se guarda antes de revelar la imagen. */
  readonly gain: number;
  /** Muestras por píxel, de lado (3 son 9 por píxel). */
  readonly samples?: number;
  /** De qué color es el resplandor. Por defecto, rojo. */
  readonly tint?: readonly [number, number, number];
  /** Los bordes se funden en círculo (o en un óvalo), no en recuadro. */
  readonly round?: boolean;
  /** Rascacielos: llega de lado a lado (sin fundir los bordes) y la orilla queda a esta altura. */
  readonly shore?: number;
  /** Retratos: llegan hasta el borde, porque la app los recorta en círculo. */
  readonly full?: boolean;
  /** Desde qué altura se mira, y cuánto se ladea. */
  readonly tilt?: readonly [pitch: number, roll: number];
}

const FILMS: Readonly<Record<FilmName, Film>> = {
  v: { width: 1080, height: 880, half: 1.98, distance: 9.6, glow: [0.35, 0.3, 0.3], cut: 0.2, gain: 1 },
  agujero: {
    width: 1080,
    height: 720,
    half: 1.8,
    distance: 9.6,
    glow: [0.16, 0.15, 0.24],
    cut: 0.12,
    gain: 2.4,
  },
  espiral: {
    ...{ width: 1200, height: 860, half: 1.2, distance: 9 },
    ...{ glow: [0.22, 0.2, 0.22], cut: 0.14, gain: 1.5, samples: 2, tint: [1, 0.5, 0.56], round: true },
  },
  ciudad: {
    ...{ width: 1290, height: 1060, half: 4.55, distance: 9 },
    ...{ glow: [0.34, 0.3, 0.3], cut: 0.25, gain: 1.35, shore: 0.25 },
  },
  'ciudad-ancha': {
    ...{ width: 2560, height: 1000, half: 11.4, distance: 9 },
    ...{ glow: [0.34, 0.3, 0.3], cut: 0.25, gain: 1.35, shore: 0.2 },
  },
  galaxia: {
    ...{ width: 1290, height: 1400, half: 1.95, distance: 9, tilt: [0.36, -0.24], full: true },
    ...{ glow: [0.2, 0.2, 0.26], cut: 0.2, gain: 1.5, samples: 2 },
  },
  'galaxia-orion': {
    ...{ width: 1290, height: 1400, half: 1.95, distance: 9, tilt: [0.3, 0.2], full: true },
    ...{ glow: [0.2, 0.2, 0.26], cut: 0.2, gain: 1.5, samples: 2 },
  },
  'retrato-astro': {
    ...{ width: 640, height: 640, half: 1, distance: 9, full: true },
    ...{ glow: [0.22, 0.2, 0.16], cut: 0.62, gain: 1, tint: [1, 0.42, 0.5] },
  },
  'retrato-orion': {
    ...{ width: 640, height: 640, half: 1, distance: 9, full: true },
    ...{ glow: [0.16, 0.15, 0.12], cut: 0.62, gain: 1, tint: [0.98, 0.9, 0.78] },
  },
  astro: {
    ...{ width: 840, height: 840, half: 1.4, distance: 9 },
    ...{ glow: [0.14, 0.16, 0.22], cut: 0.25, gain: 1.25, samples: 2, round: true },
  },
  orion: {
    ...{ width: 1170, height: 780, half: 2.45, distance: 9 },
    ...{ glow: [0.08, 0.1, 0.16], cut: 0.3, gain: 1.15, round: true },
  },
  comunidad: {
    ...{ width: 1170, height: 780, half: 1.55, distance: 9 },
    ...{ glow: [0.14, 0.15, 0.2], cut: 0.2, gain: 1.2, round: true },
  },
  publico: {
    ...{ width: 560, height: 560, half: 1.96, distance: 9 },
    ...{ glow: [0.08, 0.1, 0.1], cut: 0.3, gain: 1, samples: 4, tint: [0.75, 0.45, 1], round: true },
  },
  precio: {
    ...{ width: 560, height: 560, half: 1.96, distance: 9 },
    ...{ glow: [0.08, 0.1, 0.1], cut: 0.3, gain: 1, samples: 4, round: true },
  },
};

/* ── La órbita: cada piedra acaba el bucle justo donde, y como, empezó la siguiente de su fila ── */

const SECTORS = 14;
const PER_SECTOR = 190;

type Quat = readonly [number, number, number, number];
interface Rock {
  readonly at: number;
  readonly off: number;
  readonly height: number;
  readonly size: number;
  readonly tone: number;
  readonly stretch: readonly [number, number, number];
  readonly turn: Quat;
}

const ROCKS: readonly (readonly Rock[])[] = (() => {
  const rnd = random(5);
  return Array.from({ length: PER_SECTOR }, (_, row) => {
    const at = (row + rnd()) / PER_SECTOR;
    // De cada fila, unas pocas grandes: todas las de una fila son de tamaño parecido.
    const big = Math.pow(rnd(), 4);
    return Array.from({ length: SECTORS }, () => {
      const wide = gauss(rnd);
      const q = [gauss(rnd), gauss(rnd), gauss(rnd), gauss(rnd)] as const;
      const len = Math.hypot(...q) || 1;
      return {
        at: at + (rnd() - 0.5) * 0.25,
        off: wide * 0.23,
        height: (rnd() + rnd() - 1) * 0.08,
        size: 0.006 + 0.046 * big * (0.6 + 0.8 * rnd()) + 0.007 * (1 - Math.abs(wide)),
        tone: rnd(),
        stretch: [0.65 + 0.7 * rnd(), 0.65 + 0.7 * rnd(), 0.65 + 0.7 * rnd()],
        turn: [q[0] / len, q[1] / len, q[2] / len, q[3] / len],
      };
    });
  });
})();

const ROCK_VERT = /* glsl */ `#version 300 es
precision highp float;
in vec3 position;
in vec4 place;
in vec4 shape;
in vec4 turn;
uniform mat4 modelViewMatrix, projectionMatrix;
out vec3 vView, vAt;
out float vTone;
void main() {
  vec3 q = position * shape.xyz * place.w;
  q += 2.0 * cross(turn.xyz, cross(turn.xyz, q) + turn.w * q);
  vAt = place.xyz + q;
  vec4 mv = modelViewMatrix * vec4(vAt, 1.0);
  vView = mv.xyz;
  vTone = shape.w;
  gl_Position = projectionMatrix * mv;
}`;

/** Las piedras: granate casi negro, con un foco blanco arriba a la izquierda y la luz roja que sale de la V. */
const ROCK_FRAG = /* glsl */ `#version 300 es
precision highp float;
in vec3 vView, vAt;
in float vTone;
out vec4 color;
void main() {
  vec3 n = normalize(cross(dFdx(vView), dFdy(vView)));
  vec3 v = normalize(-vView);
  vec3 key = normalize(vec3(-0.55, 0.72, 0.42));
  float lit = max(dot(n, key), 0.0);
  float shine = pow(max(dot(n, normalize(key + v)), 0.0), 38.0);
  vec3 core = -vAt;
  float near = 1.0 / (0.5 + dot(core, core) * 0.55);
  float inner = max(dot(n, normalize(core)), 0.0) * near;
  float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0);
  vec3 stone = mix(vec3(0.05, 0.004, 0.010), vec3(0.32, 0.016, 0.042), vTone * vTone);
  vec3 c = stone * (0.10 + 1.9 * lit);
  c += vec3(1.0, 0.06, 0.12) * inner * 0.75;
  c += vec3(1.0, 0.55, 0.57) * shine * 0.7;
  c += vec3(0.75, 0.05, 0.11) * rim * 0.32;
  // Lo que pasa por detrás queda en penumbra: así se nota el fondo.
  c *= mix(0.34, 1.12, smoothstep(-1.5, 1.4, vAt.z));
  color = vec4(c, 1.0);
}`;

/** La V: piedra negra pulida. Lo que se ve son reflejos largos y limpios, como en un plató. */
const SOLID_FRAG = /* glsl */ `#version 300 es
precision highp float;
in vec3 vPos, vView;
out vec4 color;
${NOISE}
float box(vec3 r, vec3 dir, float at, float wide) { return exp(-pow((dot(r, normalize(dir)) - at) / wide, 2.0)); }
void main() {
  vec3 n = normalize(cross(dFdx(vView), dFdy(vView)));
  n = normalize(n + (vec3(noise(vPos * 2.1), noise(vPos * 2.1 + 7.0), 0.0) - 0.5) * 0.10);
  vec3 v = normalize(-vView);
  if (dot(n, v) < 0.0) n = -n;
  vec3 r = reflect(-v, n);
  float sweep = vPos.y * 0.75 - vPos.x * 0.25;
  float key = box(r, vec3(-0.66, 0.62, 0.42), 0.9, 0.17) * (0.16 + 0.84 * pow(smoothstep(-0.55, 0.95, sweep), 1.6));
  float side = box(r, vec3(0.93, 0.1, 0.35), 0.93, 0.13) * (0.4 + 0.6 * smoothstep(-0.9, 0.7, vPos.y));
  float low = box(r, vec3(0.1, -0.88, 0.46), 0.9, 0.24);
  float edge = pow(1.0 - max(dot(n, v), 0.0), 3.0);
  vec3 c = mix(vec3(0.020, 0.004, 0.007), vec3(0.055, 0.007, 0.014), smoothstep(-1.0, 1.0, vPos.y));
  c += vec3(0.34, 0.02, 0.045) * max(dot(n, normalize(vec3(-0.6, 0.6, 0.55))), 0.0) * 0.16;
  c += mix(vec3(0.92, 0.10, 0.17), vec3(1.0, 0.80, 0.80), key * key) * key * 0.86;
  c += vec3(0.96, 0.05, 0.11) * side * 0.78;
  c += vec3(0.50, 0.02, 0.06) * low * 0.5;
  c += vec3(0.85, 0.05, 0.12) * edge * 0.6;
  // Un grano finísimo, de piedra y no de plástico.
  c *= 0.95 + 0.1 * noise(vPos * 70.0);
  color = vec4(c, 1.0);
}`;

/** Los filos de la V: una línea de luz muy fina, más blanca en las puntas de arriba. */
const EDGE_VERT = /* glsl */ `#version 300 es
precision highp float;
in vec3 position, other;
in vec2 side;
in float light;
uniform mat4 modelViewMatrix, projectionMatrix;
out float vSide, vLight, vHigh;
void main() {
  vec4 a = modelViewMatrix * vec4(position, 1.0);
  vec4 b = modelViewMatrix * vec4(other, 1.0);
  vec2 d = normalize(b.xy - a.xy) * side.y;
  a.xy += vec2(-d.y, d.x) * side.x * 0.0075;
  a.z += 0.012;
  vSide = side.x;
  vLight = light;
  vHigh = position.y;
  gl_Position = projectionMatrix * a;
}`;
const EDGE_FRAG = /* glsl */ `#version 300 es
precision highp float;
in float vSide, vLight, vHigh;
out vec4 color;
void main() {
  float a = exp(-vSide * vSide * 5.0) * vLight * mix(0.3, 1.0, smoothstep(-1.0, 0.9, vHigh));
  color = vec4(mix(vec3(0.95, 0.07, 0.13), vec3(1.0, 0.86, 0.85), a * a) * a, 0.0);
}`;

/** Los filos de verdad: donde se juntan dos caras que miran a sitios distintos. */
function edges(): { from: number[]; other: number[]; side: number[]; light: number[] } {
  const all = vTriangles();
  const key = (p: Point): string => p.map((v) => v.toFixed(4)).join();
  const faces = new Map<string, { a: Point; b: Point; normals: Vec3[] }>();
  for (let i = 0; i < all.length; i += 3) {
    const t = [all[i], all[i + 1], all[i + 2]] as [Point, Point, Point];
    const [p, q, r] = t.map((x) => new Vec3(...x)) as [Vec3, Vec3, Vec3];
    const n = new Vec3().cross(new Vec3().sub(q, p), new Vec3().sub(r, p)).normalize();
    for (const [a, b] of [
      [t[0], t[1]],
      [t[1], t[2]],
      [t[2], t[0]],
    ] as const) {
      const id = [key(a), key(b)].sort().join('|');
      const found = faces.get(id) ?? { a, b, normals: [] };
      found.normals.push(n);
      faces.set(id, found);
    }
  }
  const out = { from: [] as number[], other: [] as number[], side: [] as number[], light: [] as number[] };
  const key1 = new Vec3(-0.5, 0.7, 0.5).normalize();
  for (const { a, b, normals } of faces.values()) {
    const [m, n] = normals;
    if (!m || !n || Math.abs(m.dot(n)) > 0.985) continue;
    const mid = new Vec3().add(m, n).normalize();
    if (Math.max(a[2], b[2]) < -0.1) continue;
    const light = 0.35 + 0.75 * Math.abs(mid.dot(key1));
    for (const [p, q, s, d] of [
      [a, b, -1, 1],
      [a, b, 1, 1],
      [b, a, 1, -1],
      [b, a, 1, -1],
      [a, b, -1, 1],
      [b, a, -1, -1],
    ] as const) {
      out.from.push(...p);
      out.other.push(...q);
      out.side.push(s, d);
      out.light.push(light);
    }
  }
  // Cada filo son dos triángulos: a−, a+, b+ y b+, a−, b−.
  return out;
}

/** Une las muestras de cada píxel, suma el brillo y lo funde todo con el negro de la app en los bordes. */
const FINISH_FRAG = /* glsl */ `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D tScene, tA, tB, tC;
uniform vec3 uGlow, uTint;
uniform float uGain;
uniform bool uWarm, uRound, uFull, uWhole;
out vec4 color;
uniform int uN;
void main() {
  ivec2 at = ivec2(gl_FragCoord.xy) * uN;
  vec3 c = vec3(0.0);
  for (int x = 0; x < uN; x++) for (int y = 0; y < uN; y++) c += min(texelFetch(tScene, at + ivec2(x, y), 0).rgb, vec3(1.2)) * uGain;
  c /= float(uN * uN);
  vec3 g = texture(tA, vUv).rgb * uGlow.x + texture(tB, vUv).rgb * uGlow.y + texture(tC, vUv).rgb * uGlow.z;
  g *= uTint * uGain;
  c += g * (1.0 - 0.5 * min(c, vec3(1.0)));
  // Las luces más fuertes se doblan hacia el blanco sin quemarse.
  vec3 over = max(c - 0.55, 0.0);
  c = min(c, vec3(0.55)) + (uWarm ? vec3(0.45, 0.42, 0.42) : vec3(0.42, 0.44, 0.45)) * (1.0 - exp(-over / (uWarm ? vec3(0.5, 0.95, 0.95) : vec3(0.95, 0.6, 0.5))));
  if (uWarm && c.r >= c.g) c.b = min(c.b, c.g * 1.12 + 0.02);
  vec2 q = abs(vUv * 2.0 - 1.0);
  float edge = (1.0 - smoothstep(0.86, 0.995, q.x)) * (1.0 - smoothstep(0.78, 0.99, q.y));
  if (uRound) edge = 1.0 - smoothstep(0.80, 0.985, length(vUv * 2.0 - 1.0));
  // De lado a lado: solo se funde por arriba, con el cielo.
  if (uFull) edge = 1.0 - smoothstep(0.80, 0.99, vUv.y);
  if (uWhole) edge = 1.0;
  color = vec4(vec3(10.0, 6.0, 7.0) / 255.0 + c * edge, 1.0);
}`;

class Studio {
  private readonly renderer: Renderer;
  private readonly camera: Camera;
  private readonly world = new Transform();
  private readonly shared = {
    uTime: { value: 0 },
    uSolid: { value: 1.4 },
    uFlash: { value: 0 },
    uHole: { value: 1 },
    uFade: { value: 1 },
    uLoop: { value: 0 },
    uAspect: { value: 1 },
    uHalf: { value: 1 },
    uTurn: { value: 0 },
    uMove: { value: [0, 0] },
    uPulse: { value: 0 },
  };
  private readonly rocks: Mesh | null = null;
  private readonly hole: Hole | null = null;
  private readonly city: City | null = null;
  private readonly galaxy: Galaxy | null = null;
  private readonly scene: RenderTarget;
  private readonly blurs: readonly (readonly [RenderTarget, RenderTarget])[];
  private readonly blur: Mesh;
  private readonly finish: Mesh;
  private readonly film: Film;

  constructor(name: FilmName, scale: number) {
    const film = FILMS[name];
    this.film = film;
    const samples = film.samples ?? 3;
    const width = Math.round(film.width * scale);
    const height = Math.round(film.height * scale);
    this.renderer = new Renderer({
      width,
      height,
      dpr: 1,
      webgl: 2,
      antialias: false,
      preserveDrawingBuffer: true,
    });
    const { gl } = this.renderer;
    gl.getExtension('EXT_color_buffer_float');
    document.body.append(gl.canvas);
    const halfH = (film.half * height) / width;
    this.camera = new Camera(gl, {
      fov: (Math.atan(halfH / film.distance) * 360) / Math.PI,
      aspect: width / height,
      near: 0.5,
      far: 60,
    });

    if (name === 'v') {
      const solid = new Mesh(gl, {
        frustumCulled: false,
        geometry: new Geometry(gl, { position: { size: 3, data: new Float32Array(vTriangles().flat()) } }),
        program: new Program(gl, {
          vertex: SOLID_VERT,
          fragment: SOLID_FRAG,
          uniforms: this.shared,
          cullFace: false,
        }),
      });
      const count = SECTORS * PER_SECTOR;
      this.rocks = new Mesh(gl, {
        frustumCulled: false,
        geometry: new Geometry(gl, {
          position: { size: 3, data: new Float32Array(rockTriangles().flat()) },
          place: { size: 4, instanced: 1, data: new Float32Array(count * 4) },
          shape: { size: 4, instanced: 1, data: new Float32Array(count * 4) },
          turn: { size: 4, instanced: 1, data: new Float32Array(count * 4) },
        }),
        program: new Program(gl, {
          vertex: ROCK_VERT,
          fragment: ROCK_FRAG,
          uniforms: this.shared,
          cullFace: false,
        }),
      });
      const lines = edges();
      const edge = new Mesh(gl, {
        frustumCulled: false,
        renderOrder: 2,
        geometry: new Geometry(gl, {
          position: { size: 3, data: new Float32Array(lines.from) },
          other: { size: 3, data: new Float32Array(lines.other) },
          side: { size: 2, data: new Float32Array(lines.side) },
          light: { size: 1, data: new Float32Array(lines.light) },
        }),
        program: new Program(gl, {
          vertex: EDGE_VERT,
          fragment: EDGE_FRAG,
          uniforms: {},
          transparent: true,
          depthWrite: false,
          cullFace: false,
        }),
      });
      edge.program.setBlendFunc(gl.ONE, gl.ONE);
      edge.setParent(this.world);
      solid.setParent(this.world);
      this.rocks.setParent(this.world);
    } else if (film.shore !== undefined) {
      this.city = new City(gl, this.world);
      this.city.frame(width * samples, height * samples, film.half, film.shore);
    } else if (name === 'galaxia' || name === 'galaxia-orion')
      this.galaxy = new Galaxy(gl, this.world, {
        pixels: 2048,
        stars: 260_000,
        kind: name === 'galaxia' ? 'brazos' : 'anillos',
      });
    else if (isPortrait(name)) this.addLayer(PORTRAITS[name]);
    else if (isBody(name)) {
      this.shared.uAspect.value = width / height;
      this.shared.uHalf.value = film.half;
      this.addBody(name);
    } else this.hole = new Hole(gl, this.world, this.shared);

    const two = gl as unknown as WebGL2RenderingContext;
    const half = { type: two.HALF_FLOAT, internalFormat: two.RGBA16F, format: gl.RGBA } as const;
    this.scene = new RenderTarget(gl, {
      width: width * samples,
      height: height * samples,
      ...half,
      minFilter: gl.LINEAR,
      magFilter: gl.LINEAR,
    });
    this.blurs = [3, 8, 20].map((by) => {
      const size = { width: Math.round(width / by), height: Math.round(height / by), depth: false, ...half };
      return [new RenderTarget(gl, size), new RenderTarget(gl, size)] as const;
    });
    const geometry = new Triangle(gl);
    this.blur = new Mesh(gl, {
      geometry,
      program: new Program(gl, {
        vertex: SCREEN_VERT,
        fragment: BLUR_FRAG,
        uniforms: { tMap: { value: null }, uStep: { value: [0, 0] }, uCut: { value: 0 } },
        depthTest: false,
        depthWrite: false,
      }),
    });
    this.finish = new Mesh(gl, {
      geometry,
      program: new Program(gl, {
        vertex: SCREEN_VERT,
        fragment: FINISH_FRAG,
        uniforms: {
          tScene: { value: this.scene.texture },
          tA: { value: null },
          tB: { value: null },
          tC: { value: null },
          uGlow: { value: film.glow },
          uGain: { value: film.gain },
          uTint: { value: film.tint ?? [1, 0.5, 0.56] },
          uWarm: { value: !film.tint || film.tint[0] === 1 },
          uRound: { value: film.round ?? false },
          uWhole: { value: film.full ?? false },
          uFull: { value: film.shore !== undefined },
          uN: { value: samples },
        },
        depthTest: false,
        depthWrite: false,
      }),
    });
  }

  private addLayer(fragment: string): void {
    const { gl } = this.renderer;
    const program = new Program(gl, {
      vertex: SCREEN_VERT,
      fragment,
      uniforms: this.shared,
      depthTest: false,
    });
    new Mesh(gl, { frustumCulled: false, geometry: new Triangle(gl), program }).setParent(this.world);
  }

  /** Un cuerpo de `cuerpos.ts`: capas a pantalla completa y, en la espiral, sus estrellas en medio. */
  private addBody(name: BodyName): void {
    const { gl } = this.renderer;
    const body: { readonly layers: readonly Layer[]; readonly top?: readonly Layer[] } = BODIES[name];
    let order = 0;
    const add = (mesh: Mesh, over: boolean): void => {
      mesh.program.setBlendFunc(gl.ONE, over ? gl.ONE_MINUS_SRC_ALPHA : gl.ONE);
      mesh.renderOrder = order++;
      mesh.setParent(this.world);
    };
    const flat = { transparent: true, depthTest: false, depthWrite: false, cullFace: false } as const;
    const layer = ({ fragment, over = false }: Layer): void => {
      const program = new Program(gl, { vertex: SCREEN_VERT, fragment, uniforms: this.shared, ...flat });
      add(new Mesh(gl, { frustumCulled: false, geometry: new Triangle(gl), program }), over);
    };
    body.layers.forEach(layer);
    if (name === 'espiral') {
      const { from, to } = spiralData();
      const corners = new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]);
      const geometry = new Geometry(gl, {
        corner: { size: 2, data: corners },
        from: { size: 4, instanced: 1, data: from },
        to: { size: 4, instanced: 1, data: to },
      });
      geometry.instancedCount = SPIRAL_COUNT;
      const program = new Program(gl, {
        vertex: DUST_VERT,
        fragment: DUST_FRAG,
        uniforms: this.shared,
        ...flat,
      });
      add(new Mesh(gl, { frustumCulled: false, geometry, program }), false);
    }
    body.top?.forEach(layer);
  }

  private pass(from: RenderTarget, to: RenderTarget, x: number, y: number, cut = 0): void {
    const { uniforms } = this.blur.program;
    uniforms['tMap'] = { value: from.texture };
    uniforms['uCut'] = { value: cut };
    uniforms['uStep'] = { value: [x / to.width, y / to.height] };
    this.renderer.render({ scene: this.blur, target: to });
  }

  /** `at`: en qué parte del bucle (0 a 1). */
  private placeRocks(at: number): void {
    const { rocks } = this;
    if (!rocks) return;
    const { place, shape, turn } = rocks.geometry.attributes;
    if (!place || !shape || !turn) return;
    const mix = (a: number, b: number): number => a + (b - a) * at;
    let i = 0;
    for (const row of ROCKS)
      for (let s = 0; s < SECTORS; s++, i++) {
        const [a, b] = [row[s], row[(s + 1) % SECTORS]];
        if (!a || !b) continue;
        const angle = ((s + a.at + (1 + b.at - a.at) * at) / SECTORS) * Math.PI * 2;
        (place.data as Float32Array).set(
          [...orbitPoint(angle, mix(a.off, b.off), mix(a.height, b.height)), mix(a.size, b.size)],
          i * 4,
        );
        (shape.data as Float32Array).set(
          [
            mix(a.stretch[0], b.stretch[0]),
            mix(a.stretch[1], b.stretch[1]),
            mix(a.stretch[2], b.stretch[2]),
            mix(a.tone, b.tone),
          ],
          i * 4,
        );
        const dot = a.turn.reduce((sum, v, k) => sum + v * (b.turn[k] ?? 0), 0);
        const q = a.turn.map((v, k) => v * (1 - at) + (b.turn[k] ?? 0) * (dot < 0 ? -at : at));
        const len = Math.hypot(...q) || 1;
        (turn.data as Float32Array).set(
          q.map((v) => v / len),
          i * 4,
        );
      }
    for (const attribute of [place, shape, turn]) attribute.needsUpdate = true;
  }

  draw(at: number): void {
    const { renderer, camera, film } = this;
    const { gl } = renderer;
    // El disco se repite exacto cada 4,5 s de su reloj (ver `disc` en hole.ts).
    this.shared.uTime.value = at * 4.5;
    this.shared.uLoop.value = at;
    this.placeRocks(at);
    const [pitch, roll] = film.tilt ?? (this.hole ? [0.17, -0.12] : [0, 0]);
    camera.position.set(0, Math.sin(pitch) * film.distance, Math.cos(pitch) * film.distance);
    camera.up.set(Math.sin(roll), Math.cos(roll), 0);
    camera.lookAt(new Vec3(0, 0, 0));
    camera.updateMatrixWorld();
    this.hole?.update(renderer, camera, { pixels: this.scene.width, steps: 220, light: 1 / film.gain }, 1);
    this.city?.update(renderer);
    this.galaxy?.update(renderer, camera, { time: at, show: 1, size: this.scene.height });
    gl.clearColor(0, 0, 0, 1);
    renderer.render({ scene: this.world, camera, target: this.scene, update: true });
    let from = this.scene;
    this.blurs.forEach(([a, b], k) => {
      this.pass(from, a, 1, 0, k === 0 ? film.cut : 0);
      this.pass(a, b, 0, 1);
      for (const wide of [1.6, 2.2]) {
        this.pass(b, a, wide, 0);
        this.pass(a, b, 0, wide);
      }
      from = b;
      this.finish.program.uniforms[(['tA', 'tB', 'tC'] as const)[k] ?? 'tA'] = { value: b.texture };
    });
    renderer.render({ scene: this.finish });
  }

  async frame(at: number): Promise<string> {
    this.draw(at);
    const blob = await new Promise<Blob | null>((resolve) => {
      this.renderer.gl.canvas.toBlob(resolve, 'image/png');
    });
    if (!blob) throw new Error('No se pudo guardar el fotograma');
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let text = '';
    for (let i = 0; i < bytes.length; i += 32768)
      text += String.fromCharCode(...bytes.subarray(i, i + 32768));
    return btoa(text);
  }
}

declare global {
  interface Window {
    rodar?: (name: FilmName, scale: number) => Studio;
  }
}
window.rodar = (name, scale) => new Studio(name, scale);
