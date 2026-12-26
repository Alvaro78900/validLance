/**
 * El motor visual de toda la app: un solo lienzo, las mismas partículas para todas las pantallas.
 * Cada pantalla pide una escena con `setScene`; las partículas viajan a ella desde donde estén.
 * Se descarga aparte (con la librería OGL dentro) después de pintar la interfaz.
 */
import { Camera, Geometry, Mesh, Program, Renderer, RenderTarget, Transform, Triangle, Vec3 } from 'ogl';
import { snapshot } from './morph';
import { Governor, LEVELS, type Level } from './quality';
import {
  BLUR_FRAG,
  GLOW_FRAG,
  LINES_FRAG,
  LINES_VERT,
  POINTS_FRAG,
  POINTS_VERT,
  ROCK_FRAG,
  ROCK_VERT,
  SCREEN_VERT,
  SOLID_FRAG,
  SOLID_VERT,
  STARS_FRAG,
  STARS_VERT,
} from './shaders';
import {
  BEAMS,
  buildShape,
  orbitAxes,
  orbitPoint,
  random,
  rockTriangles,
  vTriangles,
  type ShapeName,
} from './shapes';
import { buildSky } from './sky';

export type SceneName = 'inicio' | 'polvo';

interface SceneSpec {
  readonly shape: ShapeName;
  /** Segundos que tardan las partículas en llegar. */
  readonly travel: number;
  /** Cuándo empieza y acaba de aparecer (o irse) la V maciza, y si se queda. */
  readonly solid: readonly [from: number, to: number, value: 0 | 1];
  /** Momento del destello, o -1. */
  readonly flash: number;
}

const SCENES: Readonly<Record<SceneName, SceneSpec>> = {
  inicio: { shape: 'inicio', travel: 1.3, solid: [1.1, 1.4, 1], flash: 1.3 },
  polvo: { shape: 'polvo', travel: 0.55, solid: [0, 0.4, 0], flash: -1 },
};

/** Lo que dura el arranque como máximo, en segundos. */
export const INTRO_SECONDS = 1.9;
/** El trazo de cada partícula une dónde está con dónde estaba hace este tiempo. */
const TRAIL_SECONDS = 0.045;

/** Se enciende de golpe y se enfría despacio. */
const flashAt = (age: number): number =>
  age < 0 ? Math.exp(-Math.pow(age / 0.07, 2)) : Math.exp(-Math.pow(age / 0.42, 1.5));
/** Las chispas salen rápido y se van frenando hasta quedar flotando. */
const burstAt = (age: number): number => (age <= 0 ? 0 : 1 - Math.exp(-age * 1.5));

const IDLE_AFTER_MS = 10_000;
const IDLE_FRAME_MS = 50;
const FOV = 35;
/**
 * Dónde queda la V en la pantalla (−1 a 1): arriba, con la frase debajo; con el móvil tumbado, a la
 * izquierda, con la frase al lado. Los mismos sitios están en `inicio.css`.
 */
const centerFor = (width: number, height: number): readonly [number, number] =>
  width > height && height <= 500 ? [-0.46, 0] : [0, 0.3];

export interface EngineStats {
  readonly fps: number;
  readonly level: Level;
  readonly particles: number;
  readonly idle: boolean;
}

export interface EngineOptions {
  readonly canvas: HTMLCanvasElement;
  readonly gl: WebGL2RenderingContext;
  readonly level: Level;
  /** Con un nivel elegido a mano no se baja solo. */
  readonly adaptive: boolean;
  readonly onStats: (stats: EngineStats) => void;
  /** Ni en el nivel ligero va bien: hay que pasar a la imagen quieta. */
  readonly onGiveUp: () => void;
}

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export class Engine {
  private readonly renderer: Renderer;
  private readonly camera: Camera;
  private readonly world = new Transform();
  private readonly backdrop = new Transform();
  private readonly points: Mesh;
  private readonly rocks: Mesh;
  private readonly glow: Mesh;
  private readonly blur: Mesh;
  private stars: Mesh | null = null;
  private lines: Mesh | null = null;
  private targets: readonly [RenderTarget, RenderTarget, RenderTarget] | null = null;

  private readonly shared = {
    uTime: { value: 0 },
    uSpin: { value: [1, 0, 0, 0, 1, 0, 0, 0, 1] },
    uSolid: { value: 0 },
    uFlash: { value: 0 },
    uFade: { value: 0 },
    uShift: { value: [0, 0] },
  };
  private readonly pointUniforms = {
    uMix: { value: 0 },
    uScale: { value: 1 },
    uBoost: { value: 1 },
    uRes: { value: [1, 1] },
    uBurst: { value: 0 },
    uBefore: { value: [0, 0] },
    uSeen: { value: 1 },
  };

  private readonly count: number;
  private readonly seeds: Float32Array;
  private from: Float32Array;
  private to: Float32Array;

  private scene: SceneSpec = SCENES.polvo;
  private sceneTime = 0;
  private solidStart = 0;
  private time = 0;
  private angle = 0;
  private yaw = 0;
  private pitch = 0;
  private yawGoal = 0;
  private pitchGoal = 0;
  private distance = 8;
  private center: readonly [number, number] = [0, 0.3];

  private frame = 0;
  private last = 0;
  private lastTouch = 0;
  private running = false;
  private readonly governor: Governor;
  private level: Level;

  constructor(private readonly options: EngineOptions) {
    const { canvas, gl: context, level } = options;
    this.level = level;
    this.governor = new Governor(level);
    this.renderer = new Renderer({ canvas, webgl: 2, alpha: false, antialias: true, dpr: 1 });
    const { gl } = this.renderer;
    // OGL usa el mismo contexto que ya se comprobó antes de crear el motor.
    if ((gl as unknown) !== context) throw new Error('El lienzo no tiene WebGL 2');
    this.camera = new Camera(gl, { fov: FOV, near: 0.5, far: 60 });

    this.count = LEVELS[level].particles;
    const rnd = random(99);
    this.seeds = Float32Array.from({ length: this.count }, rnd);
    this.from = buildShape('dispersas', this.count);
    this.to = this.from;

    this.points = new Mesh(gl, {
      mode: gl.POINTS,
      frustumCulled: false,
      geometry: new Geometry(gl, {
        from: { size: 4, data: this.from, usage: gl.DYNAMIC_DRAW },
        to: { size: 4, data: this.to, usage: gl.DYNAMIC_DRAW },
        seed: { size: 1, data: this.seeds },
      }),
      program: this.additive(POINTS_VERT, POINTS_FRAG, { ...this.shared, ...this.pointUniforms }),
    });

    const solid = new Mesh(gl, {
      frustumCulled: false,
      geometry: new Geometry(gl, {
        position: { size: 3, data: new Float32Array(vTriangles().flat()) },
      }),
      program: new Program(gl, {
        vertex: SOLID_VERT,
        fragment: SOLID_FRAG,
        uniforms: this.shared,
        cullFace: false,
      }),
    });

    this.rocks = new Mesh(gl, {
      frustumCulled: false,
      geometry: this.rockGeometry(LEVELS[level].rocks),
      program: new Program(gl, {
        vertex: ROCK_VERT,
        fragment: ROCK_FRAG,
        uniforms: this.shared,
        cullFace: false,
      }),
    });
    for (const mesh of [solid, this.rocks, this.points]) mesh.setParent(this.world);

    const triangle = new Triangle(gl);
    this.blur = new Mesh(gl, {
      geometry: triangle,
      program: new Program(gl, {
        vertex: SCREEN_VERT,
        fragment: BLUR_FRAG,
        uniforms: { tMap: { value: null }, uStep: { value: [0, 0] }, uCut: { value: 0 } },
        depthTest: false,
        depthWrite: false,
      }),
    });
    this.glow = new Mesh(gl, {
      geometry: triangle,
      program: this.additive(SCREEN_VERT, GLOW_FRAG, {
        ...this.shared,
        tNear: { value: null },
        tFar: { value: null },
        uCenter: { value: [0.5, 0.5] },
        uAspect: { value: 1 },
        uRays: { value: 0 },
        uHalo: { value: 1 },
      }),
    });
    this.glow.program.depthTest = false;
    this.resize();
  }

  private additive(vertex: string, fragment: string, uniforms: Record<string, unknown>): Program {
    const { gl } = this.renderer;
    const program = new Program(gl, { vertex, fragment, uniforms, transparent: true, depthWrite: false });
    program.setBlendFunc(gl.ONE, gl.ONE);
    return program;
  }

  private rockGeometry(count: number): Geometry {
    const { gl } = this.renderer;
    const rnd = random(5);
    const place = new Float32Array(count * 4);
    const size = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const wide = (rnd() + rnd() + rnd() - 1.5) / 1.5;
      place.set([...orbitPoint(rnd() * Math.PI * 2, wide * 0.24, (rnd() + rnd() - 1) * 0.08), rnd()], i * 4);
      size[i] = 0.009 + 0.05 * Math.pow(rnd(), 4) + 0.006 * (1 - Math.abs(wide));
    }
    return new Geometry(gl, {
      position: { size: 3, data: new Float32Array(rockTriangles().flat()) },
      place: { size: 4, instanced: 1, data: place },
      size: { size: 1, instanced: 1, data: size },
    });
  }

  /** Pide una escena. Las partículas salen de donde estén ahora, aunque sigan viajando. */
  setScene(name: SceneName, { instant = false } = {}): void {
    const next = SCENES[name];
    if (next === this.scene && this.to !== this.from) return;
    this.from = snapshot({
      from: this.from,
      to: this.to,
      seeds: this.seeds,
      mix: this.pointUniforms.uMix.value,
      angle: this.angle,
      axis: orbitAxes().n,
      burst: this.pointUniforms.uBurst.value,
    });
    this.to = buildShape(next.shape, this.count);
    this.upload('from', this.from);
    this.upload('to', this.to);
    this.scene = next;
    this.solidStart = this.shared.uSolid.value;
    this.sceneTime = instant ? 99 : 0;
    this.touch();
  }

  private upload(name: 'from' | 'to', data: Float32Array): void {
    const attribute = this.points.geometry.attributes[name];
    if (!attribute) return;
    attribute.data = data;
    attribute.needsUpdate = true;
  }

  /** Salta al final de la animación en marcha. */
  finish(): void {
    this.sceneTime = Math.max(this.sceneTime, INTRO_SECONDS);
  }

  /** Arrastrar para girar un poco la escena; al soltar, vuelve sola. */
  drag(dx: number, dy: number): void {
    this.yawGoal = Math.max(-0.6, Math.min(0.6, this.yawGoal + dx * 0.004));
    this.pitchGoal = Math.max(-0.35, Math.min(0.35, this.pitchGoal + dy * 0.003));
    this.touch();
  }

  release(): void {
    this.yawGoal = 0;
    this.pitchGoal = 0;
  }

  /** Alguien ha tocado: vuelve al ritmo normal. */
  touch(): void {
    this.lastTouch = performance.now();
  }

  setLevel(level: Level): void {
    this.level = level;
    this.governor.reset(level);
    this.resize();
  }

  resize(): void {
    const { canvas } = this.options;
    const width = Math.max(1, canvas.clientWidth);
    const height = Math.max(1, canvas.clientHeight);
    const spec = LEVELS[this.level];
    const { gl } = this.renderer;
    this.renderer.dpr = Math.min(window.devicePixelRatio || 1, spec.dpr);
    this.renderer.setSize(width, height);
    // El tamaño en pantalla lo pone la hoja de estilos.
    canvas.style.removeProperty('width');
    canvas.style.removeProperty('height');

    const aspect = width / height;
    const tan = Math.tan((FOV * Math.PI) / 360);
    this.distance = Math.max(1.78 / (tan * aspect), 2.25 / tan);
    this.camera.perspective({ aspect });
    this.center = centerFor(width, height);
    this.glow.program.uniforms['uCenter'] = {
      value: [0.5 + this.center[0] / 2, 0.5 + this.center[1] / 2],
    };

    this.points.geometry.setDrawRange(0, Math.min(this.count, spec.particles));
    this.rocks.geometry.setInstancedCount(Math.min(LEVELS[this.options.level].rocks, spec.rocks));
    this.pointUniforms.uScale.value = (height * this.renderer.dpr) / 95;

    this.pointUniforms.uBoost.value = spec.boost;
    this.pointUniforms.uSeen.value = spec.seen;
    this.pointUniforms.uRes.value = [width * this.renderer.dpr, height * this.renderer.dpr];

    const sky = buildSky(spec.stars, aspect);
    for (const mesh of [this.stars, this.lines]) {
      mesh?.setParent(null);
      mesh?.geometry.remove();
      mesh?.program.remove();
    }
    this.stars = new Mesh(gl, {
      mode: gl.POINTS,
      frustumCulled: false,
      geometry: new Geometry(gl, { star: { size: 4, data: sky.stars } }),
      program: this.additive(STARS_VERT, STARS_FRAG, { ...this.shared, uDpr: { value: this.renderer.dpr } }),
    });
    this.lines = new Mesh(gl, {
      mode: gl.LINES,
      frustumCulled: false,
      geometry: new Geometry(gl, { end: { size: 2, data: sky.lines } }),
      program: this.additive(LINES_VERT, LINES_FRAG, this.shared),
    });
    this.stars.setParent(this.backdrop);
    this.lines.setParent(this.backdrop);

    for (const target of this.targets ?? []) this.freeTarget(target);
    this.targets = null;
    if (spec.glow > 0) {
      const w = Math.round(width * this.renderer.dpr * spec.glow);
      const h = Math.round(height * this.renderer.dpr * spec.glow);
      const small = { width: Math.round(w / 2.5), height: Math.round(h / 2.5), depth: false };
      this.targets = [
        new RenderTarget(gl, { width: w, height: h }),
        new RenderTarget(gl, small),
        new RenderTarget(gl, small),
      ];
    }
    this.glow.program.uniforms['uAspect'] = { value: aspect };
    this.glow.program.uniforms['uRays'] = { value: spec.rays ? 1 : 0 };
    if (!this.running) this.draw();
  }

  private freeTarget(target: RenderTarget): void {
    const { gl } = this.renderer;
    for (const texture of target.textures) gl.deleteTexture(texture.texture);
    gl.deleteFramebuffer(target.buffer);
    const { depthBuffer } = target as unknown as { depthBuffer?: WebGLRenderbuffer };
    if (depthBuffer) gl.deleteRenderbuffer(depthBuffer);
  }

  /** Avanza la escena `dt` segundos y la dibuja. */
  step(dt: number): void {
    this.time += dt;
    this.sceneTime += dt;
    this.angle += dt * 0.09;
    const { scene, sceneTime: t, shared } = this;
    const ease = Math.min(1, dt * 7);
    this.yaw += (this.yawGoal - this.yaw) * ease;
    this.pitch += (this.pitchGoal - this.pitch) * ease;

    shared.uTime.value = this.time;
    shared.uFade.value = Math.min(1, this.time / 0.3);
    const { pointUniforms: points } = this;
    points.uMix.value = Math.min(1, t / scene.travel);
    const age = scene.flash < 0 ? -1 : t - scene.flash;
    points.uBurst.value = burstAt(age);
    points.uBefore.value = [
      Math.min(1, Math.max(0, t - TRAIL_SECONDS) / scene.travel),
      burstAt(age - TRAIL_SECONDS),
    ];
    const [from, to, value] = scene.solid;
    shared.uSolid.value = this.solidStart + (value - this.solidStart) * smooth(from, to, t);
    shared.uFlash.value = scene.flash < 0 ? 0 : flashAt(age);
    shared.uShift.value = [-this.yaw * 0.12, -this.pitch * 0.12];
    // La nube casi no lleva halo: así se ven los trazos. La luz crece al dibujarse la forma.
    const halo = scene.flash < 0 ? 1 : 0.1 + 0.9 * smooth(scene.flash - 0.45, scene.flash - 0.05, t);
    this.glow.program.uniforms['uHalo'] = { value: halo };
    this.setSpin();
    this.draw();
  }

  private setSpin(): void {
    const { n } = orbitAxes();
    const c = Math.cos(this.angle);
    const s = Math.sin(this.angle);
    const k = 1 - c;
    const [x, y, z] = n;
    this.shared.uSpin.value = [
      c + x * x * k,
      y * x * k + z * s,
      z * x * k - y * s,
      x * y * k - z * s,
      c + y * y * k,
      z * y * k + x * s,
      x * z * k + y * s,
      y * z * k - x * s,
      c + z * z * k,
    ];
  }

  private draw(): void {
    const { renderer, camera, world, backdrop, targets } = this;
    const { gl } = renderer;
    camera.position.set(
      Math.sin(this.yaw) * Math.cos(this.pitch) * this.distance,
      Math.sin(this.pitch) * this.distance,
      Math.cos(this.yaw) * Math.cos(this.pitch) * this.distance,
    );
    camera.lookAt(new Vec3(0, 0, 0));
    // La cámara mira al centro de la V y luego se desplaza la imagen a su sitio en la pantalla.
    camera.updateMatrixWorld();
    camera.projectionMatrix[8] = -this.center[0];
    camera.projectionMatrix[9] = -this.center[1];
    camera.projectionViewMatrix.multiply(camera.projectionMatrix, camera.viewMatrix);

    if (targets) {
      this.aimBeams();
      const [scene, a, b] = targets;
      gl.clearColor(0, 0, 0, 1);
      renderer.render({ scene: world, camera, target: scene, update: true });
      this.blurPass(scene, a, 1, 0, 0.16);
      this.blurPass(a, b, 0, 1);
      this.blurPass(b, a, 2.4, 0);
      this.blurPass(a, b, 0, 2.4);
      this.glow.program.uniforms['tNear'] = { value: a.texture };
      this.glow.program.uniforms['tFar'] = { value: b.texture };
    }
    gl.clearColor(10 / 255, 6 / 255, 7 / 255, 1);
    renderer.render({ scene: world, camera });
    renderer.render({ scene: backdrop, camera, clear: false });
    if (targets) renderer.render({ scene: this.glow, clear: false });
  }

  /** Lleva las puntas de la V a la pantalla: los haces de luz salen de ahí aunque se gire. */
  private aimBeams(): void {
    const { aspect } = this.camera as unknown as { aspect: number };
    BEAMS.forEach((beam, i) => {
      const [base, tip] = beam.map((p) => new Vec3(...p).applyMatrix4(this.camera.projectionViewMatrix));
      if (!base || !tip) return;
      const dx = (tip.x - base.x) * aspect;
      const dy = tip.y - base.y;
      const len = Math.hypot(dx, dy) || 1;
      this.glow.program.uniforms[`uBeam${String(i)}`] = {
        value: [0.5 + tip.x / 2, 0.5 + tip.y / 2, dx / len, dy / len],
      };
    });
  }

  private blurPass(source: RenderTarget, target: RenderTarget, x: number, y: number, cut = 0): void {
    const { uniforms } = this.blur.program;
    uniforms['tMap'] = { value: source.texture };
    uniforms['uCut'] = { value: cut };
    uniforms['uStep'] = { value: [x / target.width, y / target.height] };
    this.renderer.render({ scene: this.blur, target });
  }

  /** Arranca o para el dibujo (al salir de la pantalla, al cambiar de aplicación…). */
  run(on: boolean): void {
    if (on === this.running) return;
    this.running = on;
    if (!on) {
      cancelAnimationFrame(this.frame);
      return;
    }
    this.last = 0;
    this.governor.reset(this.level);
    this.touch();
    this.frame = requestAnimationFrame(this.loop);
  }

  private readonly loop = (now: number): void => {
    if (!this.running) return;
    this.frame = requestAnimationFrame(this.loop);
    if (this.last === 0) {
      this.last = now;
      return;
    }
    const ms = now - this.last;
    const idle = now - this.lastTouch > IDLE_AFTER_MS;
    // Si nadie toca, dibuja a unos 20 fps para no gastar batería.
    if (idle && ms < IDLE_FRAME_MS - 4) return;
    this.last = now;
    this.step(Math.min(0.05, ms / 1000));
    if (idle) {
      this.report(true);
      return;
    }
    const next = this.governor.frame(ms);
    this.report(false);
    if (next === null || !this.options.adaptive) return;
    if (next === 'fijo') this.options.onGiveUp();
    else this.setLevel(next);
  };

  private reported = '';
  private report(idle: boolean): void {
    const { fps } = this.governor;
    const particles = Math.min(this.count, LEVELS[this.level].particles);
    const key = `${String(fps)}${this.level}${String(idle)}`;
    if (key === this.reported || fps === 0) return;
    this.reported = key;
    this.options.onStats({ fps, level: this.level, particles, idle });
  }

  destroy(): void {
    this.run(false);
    this.options.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
