/** La red de Tu proyecto: un destello por punto, una cinta de luz por unión y cometas lejanos de adorno. */
import { Geometry, Mesh, Program, type OGLRenderingContext, type Transform } from 'ogl';
import type { UniverseData } from './layout';
import { random, type Vec3 } from './shapes';

const NODE_VERT = /* glsl */ `#version 300 es
precision highp float;
in vec3 position;
in vec4 info;
in float light;
uniform mat4 modelViewMatrix, projectionMatrix;
uniform float uTime, uUnit;
out vec3 vInfo;
out float vLight;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  float pulse = info.y > 0.5 ? 1.15 + 0.25 * sin(uTime * 2.6) : 1.0;
  gl_PointSize = uUnit * (0.85 + 0.3 * info.w) * pulse * (0.75 + 0.45 * min(light, 1.6)) * (8.0 / -mv.z) * info.z;
  vInfo = info.xyw;
  vLight = light * (0.86 + 0.14 * sin(uTime * (1.0 + info.w) + info.w * 60.0));
}`;

const NODE_FRAG = /* glsl */ `#version 300 es
precision mediump float;
in vec3 vInfo;
in float vLight;
uniform float uWeb, uFade;
out vec4 color;
void main() {
  vec2 q = (gl_PointCoord - 0.5) * 2.0;
  float r = length(q);
  float soft = smoothstep(1.0, 0.0, r);
  // Con datos: núcleo blanco y destello en cruz. Pendiente: un aro tenue.
  float core = smoothstep(0.2, 0.06, r);
  float cross = exp(-abs(q.x) * 34.0) * smoothstep(1.0, 0.0, abs(q.y)) + exp(-abs(q.y) * 34.0) * smoothstep(1.0, 0.0, abs(q.x));
  vec3 lit = vec3(1.0, 0.94, 0.93) * (core + cross * 0.55) + vec3(0.95, 0.10, 0.16) * soft * soft * soft * 0.75;
  float ring = smoothstep(0.075, 0.0, abs(r - 0.21));
  vec3 idle = vec3(0.95, 0.50, 0.55) * ring * 0.8 + vec3(0.55, 0.05, 0.09) * soft * soft * soft * 0.5;
  color = vec4(mix(idle, lit, vInfo.x) * vLight * uWeb * uFade, 0.0);
}`;

const LINK_VERT = /* glsl */ `#version 300 es
precision highp float;
in vec3 a;
in vec3 b;
in vec2 corner;
in vec4 info;
in float light;
uniform mat4 modelViewMatrix, projectionMatrix;
uniform vec2 uRes;
uniform float uThin;
out vec2 vAt;
out vec4 vInfo;
out float vLight;
void main() {
  vec4 pa = projectionMatrix * modelViewMatrix * vec4(a, 1.0);
  vec4 pb = projectionMatrix * modelViewMatrix * vec4(b, 1.0);
  vec2 d = (pb.xy / pb.w - pa.xy / pa.w) * uRes;
  vec2 side = normalize(vec2(-d.y, d.x) + 1e-5);
  vec4 p = mix(pa, pb, corner.x);
  p.xy += side * corner.y * uThin * (1.0 + min(light, 1.5)) / uRes * p.w;
  gl_Position = p;
  vAt = corner;
  vInfo = info;
  vLight = light;
}`;

const LINK_FRAG = /* glsl */ `#version 300 es
precision mediump float;
in vec2 vAt;
in vec4 vInfo;
in float vLight;
uniform float uTime, uWeb, uFade;
out vec4 color;
void main() {
  float across = 1.0 - abs(vAt.y);
  vec3 c;
  if (vInfo.x < 0.5) {
    // Unión: una línea fina con un pulso de luz que la recorre.
    float head = fract(uTime * 0.16 + vInfo.w);
    float pulse = exp(-pow((vAt.x - head) * 9.0, 2.0));
    c = mix(vec3(0.72, 0.16, 0.22), vec3(1.0, 0.86, 0.85), min(vLight, 1.0)) * (0.55 + pulse * 0.9);
  } else {
    // Rastro con cabeza: el camino a tu siguiente paso y los cometas.
    float at = mix(vInfo.y, vInfo.z, vAt.x);
    float speed = vInfo.x < 1.5 ? 0.42 : 0.045;
    float behind = fract(uTime * speed + vInfo.w) * 1.35 - at;
    float trail = behind < 0.0 ? 0.0 : exp(-behind * (vInfo.x < 1.5 ? 5.0 : 7.0));
    c = mix(vec3(0.8, 0.10, 0.16), vec3(1.0, 0.95, 0.94), trail) * (trail + (vInfo.x < 1.5 ? 0.12 : 0.0));
  }
  color = vec4(c * across * vLight * uWeb * uFade, 0.0);
}`;

const CORNERS = [0, -1, 1, -1, 0, 1, 1, -1, 1, 1, 0, 1] as const;

interface Segment {
  readonly a: Vec3;
  readonly b: Vec3;
  /** tipo (0 unión, 1 siguiente paso, 2 cometa), tramo del recorrido y desfase. */
  readonly info: readonly [number, number, number, number];
  readonly ends: readonly [string, string] | null;
}

const mid = (a: Vec3, b: Vec3, t: number, lift: Vec3): Vec3 => {
  const k = 4 * t * (1 - t);
  return [
    a[0] + (b[0] - a[0]) * t + lift[0] * k,
    a[1] + (b[1] - a[1]) * t + lift[1] * k,
    a[2] + (b[2] - a[2]) * t + lift[2] * k,
  ];
};

/** Arcos de cometa alrededor de todo. Son adorno: van lejos de los datos y no se pueden tocar. */
function comets(halfW: number, halfH: number): Segment[] {
  const rnd = random(21);
  const out: Segment[] = [];
  for (let k = 0; k < 5; k++) {
    const start = rnd() * Math.PI * 2;
    const sweep = (0.5 + rnd() * 0.5) * (k % 2 ? 1 : -1);
    const seed = rnd();
    const wide = 1.0 + rnd() * 0.25;
    const at = (t: number): Vec3 => [
      Math.cos(start + sweep * t) * halfW * wide,
      Math.sin(start + sweep * t) * halfH * wide,
      -0.8 + t * 0.5,
    ];
    for (let i = 0; i < 20; i++)
      out.push({ a: at(i / 20), b: at((i + 1) / 20), info: [2, i / 20, (i + 1) / 20, seed], ends: null });
  }
  return out;
}

/** Cómo se ilumina la red: todo, un grupo o un punto con sus vecinos. */
export type Focus =
  | { readonly kind: 'todo' }
  | { readonly kind: 'grupo'; readonly group: number }
  | { readonly kind: 'punto'; readonly id: string };

export class Web {
  private readonly nodes: Mesh;
  private readonly links: Mesh;
  private data: UniverseData = { nodes: [], links: [] };
  private segments: readonly Segment[] = [];
  private nodeLight = new Float32Array(0);
  private linkLight = new Float32Array(0);
  private nodeGoal = new Float32Array(0);
  private linkGoal = new Float32Array(0);
  positions: readonly Vec3[] = [];
  private plain = false;
  /** Hacia dónde van los puntos (si se mueven). */
  private goals: readonly Vec3[] | null = null;

  constructor(
    private readonly gl: OGLRenderingContext,
    parent: Transform,
    uniforms: Record<string, { value: unknown }>,
  ) {
    const additive = (vertex: string, fragment: string): Program => {
      const program = new Program(gl, {
        vertex,
        fragment,
        uniforms,
        transparent: true,
        depthWrite: false,
        cullFace: false,
      });
      program.setBlendFunc(gl.ONE, gl.ONE);
      return program;
    };
    this.links = new Mesh(gl, {
      frustumCulled: false,
      renderOrder: 1,
      geometry: this.linkGeometry(),
      program: additive(LINK_VERT, LINK_FRAG),
    });
    this.nodes = new Mesh(gl, {
      mode: gl.POINTS,
      frustumCulled: false,
      renderOrder: 3,
      geometry: this.nodeGeometry(),
      program: additive(NODE_VERT, NODE_FRAG),
    });
    for (const mesh of [this.links, this.nodes]) mesh.setParent(parent);
  }

  set visible(on: boolean) {
    this.links.visible = on && this.segments.length > 0;
    this.nodes.visible = on && this.data.nodes.length > 0;
  }

  private nodeGeometry(): Geometry {
    const { nodes } = this.data;
    const rnd = random(12);
    return new Geometry(this.gl, {
      position: { size: 3, data: new Float32Array(this.positions.flat()), usage: this.gl.DYNAMIC_DRAW },
      info: {
        size: 4,
        data: new Float32Array(
          nodes.flatMap((n) => [n.lit ? 1 : 0, n.next ? 1 : 0, n.next ? 1.35 : 1, rnd()]),
        ),
      },
      light: { size: 1, data: this.nodeLight, usage: this.gl.DYNAMIC_DRAW },
    });
  }

  private linkGeometry(): Geometry {
    const six = (pick: (s: Segment) => readonly number[]): Float32Array =>
      new Float32Array(this.segments.flatMap((s) => Array.from({ length: 6 }, () => pick(s)).flat()));
    return new Geometry(this.gl, {
      a: { size: 3, data: six((s) => s.a), usage: this.gl.DYNAMIC_DRAW },
      b: { size: 3, data: six((s) => s.b), usage: this.gl.DYNAMIC_DRAW },
      info: { size: 4, data: six((s) => s.info) },
      corner: { size: 2, data: new Float32Array(this.segments.flatMap(() => CORNERS)) },
      light: { size: 1, data: new Float32Array(this.segments.length * 6), usage: this.gl.DYNAMIC_DRAW },
    });
  }

  /**
   * La constelación de «tu perfil»: solo estrellas y uniones, que viajan a su sitio nuevo. `fading`: las que
   * se apagan. Las que ya estaban conservan su luz.
   */
  setStars(data: UniverseData, positions: readonly Vec3[], fading: readonly boolean[]): void {
    const same = this.data.nodes.length === data.nodes.length && this.data.nodes[0]?.id === data.nodes[0]?.id;
    const lights = new Map(this.segments.map((s, i) => [s.ends?.join(), this.linkLight[i] ?? 0]));
    const start = same ? this.positions : positions;
    this.data = data;
    this.positions = start;
    this.goals = positions;
    const index = new Map(data.nodes.map((n, i) => [n.id, i]));
    this.segments = data.links.flatMap((ends, i): Segment[] => {
      const [a, b] = [start[index.get(ends[0]) ?? -1], start[index.get(ends[1]) ?? -1]];
      return a && b ? [{ a, b, info: [0, 0, 1, (i * 0.37) % 1], ends }] : [];
    });
    if (!same) this.nodeLight = new Float32Array(data.nodes.length);
    this.linkLight = Float32Array.from(this.segments, (s) => (same ? (lights.get(s.ends?.join()) ?? 0) : 0));
    this.rebuild();
    this.nodeGoal = Float32Array.from(data.nodes, (n, i) =>
      fading[i] ? 0 : n.lit ? 1.35 : n.next ? 1.2 : 0.85,
    );
    this.linkGoal = new Float32Array(this.segments.length).fill(0.85);
    this.writeLinkLight();
  }

  private rebuild(): void {
    this.nodes.geometry.remove();
    this.links.geometry.remove();
    this.nodes.geometry = this.nodeGeometry();
    this.links.geometry = this.linkGeometry();
  }

  private writeLinkLight(): void {
    const { light } = this.links.geometry.attributes;
    if (!light?.data) return;
    const data = light.data as Float32Array;
    this.linkLight.forEach((v, i) => data.fill(v, i * 6, i * 6 + 6));
    light.needsUpdate = true;
  }

  /** Lleva los puntos (y las puntas de sus líneas) hacia su sitio nuevo. */
  private travel(ease: number): void {
    const { goals } = this;
    if (!goals) return;
    let far = 0;
    this.positions = this.positions.map((p, i): Vec3 => {
      const g = goals[i] ?? p;
      far = Math.max(far, Math.abs(g[0] - p[0]), Math.abs(g[1] - p[1]));
      return [p[0] + (g[0] - p[0]) * ease, p[1] + (g[1] - p[1]) * ease, p[2] + (g[2] - p[2]) * ease];
    });
    if (far < 0.002) this.goals = null;
    const { position } = this.nodes.geometry.attributes;
    if (position) {
      (position.data as Float32Array).set(this.positions.flat());
      position.needsUpdate = true;
    }
    const at = new Map(this.data.nodes.map((n, i) => [n.id, this.positions[i]]));
    const { a, b } = this.links.geometry.attributes;
    this.segments.forEach(({ ends }, i) => {
      if (!ends) return;
      [a, b].forEach((attribute, side) => {
        const p = at.get(ends[side as 0 | 1]);
        if (attribute && p)
          for (let k = 0; k < 6; k++) (attribute.data as Float32Array).set(p, (i * 6 + k) * 3);
      });
    });
    if (a) a.needsUpdate = true;
    if (b) b.needsUpdate = true;
  }

  /** `plain`: solo tus datos, sin cometas de adorno (el mapa de competidores). */
  set(data: UniverseData, positions: readonly Vec3[], halfW: number, halfH: number, plain = false): void {
    this.data = data;
    this.plain = plain;
    this.goals = null;
    this.positions = positions;
    const at = new Map(data.nodes.map((n, i) => [n.id, positions[i] ?? ([0, 0, 0] as const)]));
    const rnd = random(8);
    const segments: Segment[] = [];
    for (const [a, b] of data.links) {
      const [pa, pb] = [at.get(a), at.get(b)];
      if (pa && pb) segments.push({ a: pa, b: pb, info: [0, 0, 1, rnd()], ends: [a, b] });
    }
    const next = data.nodes.find((n) => n.next);
    const goal = next && at.get(next.id);
    if (next && goal) {
      for (let i = 0; i < 16; i++) {
        const [a, b] = [i / 16, (i + 1) / 16].map((t) =>
          mid([0, 0, 0], goal, t, [-goal[1] * 0.12, goal[0] * 0.12, 0.5]),
        );
        if (a && b) segments.push({ a, b, info: [1, i / 16, (i + 1) / 16, 0], ends: [next.id, next.id] });
      }
    }
    this.segments = plain ? segments : [...segments, ...comets(halfW, halfH)];
    const fresh = this.nodeLight.length !== data.nodes.length;
    if (fresh) this.nodeLight = new Float32Array(data.nodes.length);
    this.linkLight = new Float32Array(this.segments.length);
    this.rebuild();
    this.focus({ kind: 'todo' });
  }

  focus(focus: Focus): void {
    const { nodes, links } = this.data;
    const near = new Set(
      focus.kind === 'punto'
        ? links.flatMap(([a, b]) => (a === focus.id ? [b] : b === focus.id ? [a] : []))
        : [],
    );
    const group = new Map(nodes.map((n) => [n.id, n.group]));
    this.nodeGoal = Float32Array.from(nodes, (n) => {
      if (focus.kind === 'todo') return n.lit || n.next ? 1 : 0.6;
      if (focus.kind === 'grupo') return n.group === focus.group ? 1.35 : 0.16;
      return n.id === focus.id ? 2 : near.has(n.id) ? 1.25 : 0.14;
    });
    this.linkGoal = Float32Array.from(this.segments, ({ info, ends }) => {
      if (!ends) return focus.kind === 'todo' ? 0.75 : 0.3;
      const [a, b] = ends;
      if (info[0] === 1) return focus.kind === 'todo' ? 0.9 : 0.12;
      if (focus.kind === 'todo')
        return group.get(a) === group.get(b) ? (this.plain ? 0.6 : 0.3) : this.plain ? 0.38 : 0.13;
      if (focus.kind === 'grupo')
        return group.get(a) === focus.group && group.get(b) === focus.group ? 0.8 : 0.05;
      return a === focus.id || b === focus.id ? 1.4 : 0.03;
    });
  }

  /** Acerca la luz de cada punto y cada línea a la que le toca, poco a poco. */
  step(ease: number): void {
    this.travel(ease);
    const move = (now: Float32Array, goal: Float32Array): boolean => {
      let moved = false;
      for (let i = 0; i < now.length; i++) {
        const gap = (goal[i] ?? 0) - (now[i] ?? 0);
        if (Math.abs(gap) < 0.004) continue;
        now[i] = (now[i] ?? 0) + gap * ease;
        moved = true;
      }
      return moved;
    };
    const { light: nodes } = this.nodes.geometry.attributes;
    if (nodes && move(this.nodeLight, this.nodeGoal)) nodes.needsUpdate = true;
    if (move(this.linkLight, this.linkGoal)) this.writeLinkLight();
  }
}
