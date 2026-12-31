/**
 * El motor visual de toda la app: un solo lienzo, las mismas partículas para todas las pantallas.
 * Cada pantalla pide una escena con `setScene`; las partículas viajan a ella desde donde estén.
 * Se descarga aparte (con la librería OGL dentro) después de pintar la interfaz.
 */
import { Camera, Geometry, Mesh, Program, Renderer, RenderTarget, Transform, Triangle, Vec3 } from 'ogl';
import { Bodies } from './bodies';
import { buildClusters, clusterNodes } from './clusters';
import { GALAXY_RADIUS, buildGalaxy, type GalaxyKind } from './disc';
import { Hole } from './hole';
import { layoutNodes, type UniverseData } from './layout';
import { snapshot } from './morph';
import type { PlaceName, Places } from './places';
import {
  PROFILE_BOX,
  buildProfile,
  profileGraph,
  starOf,
  starPositions,
  type ProfileData,
  type ProfilePlace,
} from './profile';
import { Governor, LEVELS, type Level } from './quality';
import { NO_ROAD, STOPS, buildRoad, roadDone } from './road';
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
  KIND,
  buildShape,
  orbitAxes,
  orbitPoint,
  random,
  rockTriangles,
  vTriangles,
  type ShapeName,
} from './shapes';
import { buildSky } from './sky';
import { buildSpace, orbRadius, starsInScene, type SpaceData } from './space';
import { Web, type Focus } from './web';

export type SceneName =
  | 'inicio'
  | 'perfil'
  | 'astro'
  | 'polvo'
  | 'proyecto'
  | 'compite'
  | 'rivales'
  /** Las del ordenador. En el móvil esas pantallas llevan una imagen o nada. */
  | 'ruta'
  | 'agentes'
  | 'galaxia'
  | 'orion'
  | 'comunidad'
  | 'tu'
  | 'cielo';

interface SceneSpec {
  readonly shape: ShapeName | null;
  /** Segundos que tardan las partículas en llegar. */
  readonly travel: number;
  /** Cuándo empieza y acaba de aparecer (o irse) la V maciza, y si se queda. */
  readonly solid: readonly [from: number, to: number, value: 0 | 1];
  /** Momento del destello, o -1. */
  readonly flash: number;
  /** El universo de Tu proyecto: agujero negro y red de puntos. */
  readonly universe: boolean;
  /** «Tu perfil»: la constelación con tus respuestas. */
  readonly profile?: ProfilePlace;
  /** Compite: la espiral y sus estrellas. */
  readonly space?: boolean;
  /** Tus competidores como grupos de puntos. */
  readonly clusters?: boolean;
  /** Un sitio con dibujo propio (`places.ts`). */
  readonly place?: PlaceName;
  /** Ruta: el camino por tus 5 paradas. */
  readonly road?: boolean;
}

/** Un trozo de la pantalla, en píxeles. */
export interface Area {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** Desde dónde se mira: qué punto, a qué distancia, en qué sitio de la pantalla y con qué inclinación. */
interface View {
  x: number;
  y: number;
  z: number;
  distance: number;
  left: number;
  up: number;
  pitch: number;
  roll: number;
}

const QUIET = { travel: 0.8, solid: [0, 0.35, 0], flash: -1, universe: false } as const;

/** Con qué inclinación se ve la galaxia de cada agente, y cómo es. */
const GALAXIES: Partial<
  Record<PlaceName, { readonly pitch: number; readonly roll: number; readonly kind: GalaxyKind }>
> = {
  galaxia: { pitch: 0.36, roll: -0.24, kind: 'brazos' },
  orion: { pitch: 0.3, roll: 0.2, kind: 'anillos' },
};

const SCENES: Readonly<Record<SceneName, SceneSpec>> = {
  inicio: { shape: 'inicio', travel: 1.3, solid: [1.1, 1.4, 1], flash: 1.3, universe: false },
  perfil: { shape: null, travel: 0.9, solid: [0, 0.35, 0], flash: -1, universe: false, profile: 'cielo' },
  astro: { shape: null, travel: 0.9, solid: [0, 0.35, 0], flash: -1, universe: false, profile: 'astro' },
  polvo: { shape: 'polvo', travel: 0.55, solid: [0, 0.4, 0], flash: -1, universe: false },
  proyecto: { shape: 'agujero', travel: 0.9, solid: [0, 0.35, 0], flash: -1, universe: true },
  compite: { shape: null, travel: 0.9, solid: [0, 0.35, 0], flash: -1, universe: false, space: true },
  rivales: { shape: null, travel: 0.9, solid: [0, 0.35, 0], flash: -1, universe: false, clusters: true },
  ruta: { ...QUIET, shape: null, travel: 1, road: true },
  agentes: { ...QUIET, shape: 'polvo', place: 'agentes' },
  galaxia: { ...QUIET, shape: null, travel: 1.1, place: 'galaxia' },
  orion: { ...QUIET, shape: null, travel: 1.1, place: 'orion' },
  comunidad: { ...QUIET, shape: 'polvo', place: 'comunidad' },
  tu: { ...QUIET, shape: null, profile: 'cielo' },
  cielo: { ...QUIET, shape: 'polvo' },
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

/** Lo que tarda una respuesta en llegar a su estrella. */
const ANSWER_SECONDS = 0.6;
/** Cuántas partículas se ven en la esfera de Astro, sea cual sea el nivel. */
const ASTRO_POINTS = 2300;
/** Y cuántas se ven en vuelo durante la primera vez. */
const FLYING_POINTS = 5000;
/** Lo que tardan las partículas en salir de la espiral hacia las dos estrellas, y ellas en encenderse. */
const OPEN_SECONDS = 0.9;
const REVEAL_SECONDS = 1;
const REVEAL_WAIT = 0.4;
const NO_ANSWERS: ProfileData = { stars: Array.from({ length: 6 }, () => 'pendiente'), current: 0 };

/** En Ruta, los puntos de pantalla que mide una unidad. */
const ROAD_UNIT = 100;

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
  /** Nitidez (píxeles de verdad por cada uno de la hoja), si no es la normal de la pantalla. */
  readonly dpr?: ((width: number, height: number) => number) | undefined;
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
    uHole: { value: 0 },
    uWeb: { value: 0 },
    uUnit: { value: 20 },
    uThin: { value: 2 },
    uFlow: { value: 0 },
    uTurn: { value: [1, 0, 0, 0, 1, 0, 0, 0, 1] },
    uIce: { value: 0 },
    uRes: { value: [1, 1] },
  };
  private readonly pointUniforms = {
    uMix: { value: 0 },
    uScale: { value: 1 },
    uBoost: { value: 1 },
    uRes: { value: [1, 1] },
    uBurst: { value: 0 },
    uBefore: { value: [0, 0] },
    uSeen: { value: 1 },
    uSwirl: { value: 0.2 },
    uPinch: { value: 0 },
    uBeat: { value: 0 },
    uCalm: { value: 0 },
    uAstro: { value: 1 },
    uSpark: { value: 1 },
    uRoad: { value: NO_ROAD.map((p) => [...p]) },
    uDone: { value: 0 },
    uGold: { value: 0 },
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
  private readonly view: View = { x: 0, y: 0, z: 0, distance: 0, left: 0, up: 0, pitch: 0, roll: 0 };
  private readonly solid: Mesh;
  private readonly hole: Hole;
  private readonly web: Web;
  private readonly bodies: Bodies;
  private space: SpaceData | null = null;
  /** Compite: lo deprisa que va mientras analiza (0 a 1). */
  private rush = 0;
  /** Cuánto se ha encendido la espiral desde que entras (0 a 1). */
  private formed = 0;
  /** Segundos desde que empiezan a encenderse las estrellas. */
  private revealTime = 0;
  /** Dónde está la espiral en el lienzo: al salir de Compite se apaga sin moverse. */
  private orb = { x: 0, y: 0, unit: 1 };
  private profile: ProfileData = NO_ANSWERS;
  /** Lo que tarda el viaje en marcha, en segundos. */
  private travel = 1;
  private project: UniverseData = { nodes: [], links: [] };
  private rivals: UniverseData = { nodes: [], links: [] };
  /** El hueco de la pantalla donde va el universo y, con un panel abierto, el que queda libre. */
  private area: Area | null = null;
  private free: Area | null = null;
  private looking: Focus = { kind: 'todo' };
  private zoom = 1;
  /** Hacia dónde apunta el ratón (−1 a 1) y hacia dónde se asoma la vista, que lo sigue despacio. */
  private pointer: readonly [number, number] = [0, 0];
  private readonly eye: [number, number] = [0, 0];
  private places: Places | null = null;
  private asked = false;
  private readonly shown: Record<PlaceName, number> = { galaxia: 0, agentes: 0, orion: 0, comunidad: 0 };
  /** Se llama después de cada dibujo (para colocar los nombres encima de sus puntos). */
  onFrame: (() => void) | null = null;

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

    this.solid = new Mesh(gl, {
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
    this.points.renderOrder = 2;
    for (const mesh of [this.solid, this.rocks, this.points]) mesh.setParent(this.world);
    this.hole = new Hole(gl, this.world, this.shared);
    this.web = new Web(gl, this.world, this.shared);
    this.bodies = new Bodies(gl, this.world, this.shared);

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
    // Entrar directamente en Tu proyecto: la cámara se acerca desde un poco más lejos.
    if (this.view.distance === 0 || (next.universe && this.to === this.from)) {
      Object.assign(this.view, this.goal(next));
      if (next.universe) this.view.distance *= 1.5;
    }
    // Al volver a Compite el polvo está suelto: la cámara ya puede estar en su sitio.
    else if ((next.space || next.clusters) && this.scene === SCENES.polvo)
      Object.assign(this.view, this.goal(next));
    this.looking = { kind: 'todo' };
    this.free = null;
    if (next.place) this.loadPlaces();
    // A una galaxia se entra volando: la vista cae hacia ella desde lejos.
    const galaxy = next.place && GALAXIES[next.place];
    if (galaxy && !instant) this.view.distance *= 1.9;
    const { profile: place } = next;
    const before = this.scene;
    this.scene = next;
    if (next.universe || next.clusters) this.place();
    this.depart(
      next.shape !== null
        ? buildShape(next.shape, this.count)
        : next.space
          ? this.spaceShape()
          : next.clusters
            ? buildClusters(this.count, this.graph, this.web.positions)
            : next.road
              ? buildRoad(this.count)
              : galaxy
                ? buildGalaxy(this.count, galaxy.kind)
                : buildProfile(this.count, this.profile, place ?? 'cielo'),
      next.travel,
    );
    // Del perfil a Tu proyecto, todo se contrae en un punto y de ahí nace el agujero negro.
    this.pointUniforms.uPinch.value = next.universe && before.profile ? 0.94 : 0;
    this.pointUniforms.uCalm.value =
      place || before.profile || next.space || before.space || next.clusters || next.road || next.place
        ? Math.min(0.8, FLYING_POINTS / LEVELS[this.level].particles)
        : 0;
    this.revealTime = 0;
    if (next.space && !before.space) {
      this.formed = 0;
    }
    if (place) this.placeStars(place);
    this.solidStart = this.shared.uSolid.value;
    this.sceneTime = instant ? 99 : 0;
    this.touch();
  }

  /** Las partículas salen de donde estén ahora hacia una forma nueva. */
  private depart(to: Float32Array, travel: number): void {
    this.from = snapshot({
      from: this.from,
      to: this.to,
      seeds: this.seeds,
      mix: this.pointUniforms.uMix.value,
      angle: this.angle,
      axis: orbitAxes().n,
      burst: this.pointUniforms.uBurst.value,
      time: this.time,
      pinch: this.pointUniforms.uPinch.value,
      flow: this.shared.uFlow.value,
      turn: this.shared.uTurn.value,
      road: this.road,
    });
    this.to = to;
    this.travel = travel;
    this.upload('from', this.from);
    this.upload('to', this.to);
  }

  private road: readonly (readonly [number, number, number])[] = NO_ROAD;

  /** Ruta: el centro de cada parada, en puntos de pantalla, y qué parte del camino llevas (0 a 1). */
  setRoad(stops: readonly { readonly x: number; readonly y: number }[], done: number): void {
    if (stops.length !== STOPS) return;
    const { clientWidth, clientHeight } = this.options.canvas;
    this.road = stops.map(({ x, y }) => [
      (x - clientWidth / 2) / ROAD_UNIT,
      (clientHeight / 2 - y) / ROAD_UNIT,
      0,
    ]);
    this.pointUniforms.uRoad.value = this.road.map((p) => [...p]);
    this.pointUniforms.uDone.value = roadDone(done);
    this.touch();
  }

  private loadPlaces(): void {
    if (this.asked) return;
    this.asked = true;
    import('./places').then(
      ({ Places: Made }) => {
        this.places = new Made(this.renderer.gl, this.world);
      },
      () => {
        // Sin conexión y sin descargar todavía: quedan las estrellas, y se vuelve a intentar al entrar otra vez.
        this.asked = false;
      },
    );
  }

  /** El ratón se mueve por la pantalla (−1 a 1): la vista se asoma un poco hacia ese lado. */
  look(x: number, y: number): void {
    this.pointer = [x, y];
    this.touch();
  }

  /** En Tu proyecto, al pasar por el nombre de una zona se iluminan sus puntos, sin mover la vista. */
  hint(group: number | null): void {
    if (!this.scene.universe || this.looking.kind !== 'todo') return;
    this.web.focus(group === null ? this.looking : { kind: 'grupo', group });
    this.touch();
  }

  /** Los puntos que tocan en esta escena: los de tu proyecto o los de tus competidores. */
  private get graph(): UniverseData {
    return this.scene.clusters ? this.rivals : this.project;
  }

  private spaceShape(): Float32Array {
    const { space } = this;
    return buildSpace(this.count, space ? starsInScene(space) : []);
  }

  /** Compite: en qué momento está, dónde va en la pantalla y dónde salen sus estrellas. */
  setSpace(next: SpaceData): void {
    const before = this.space;
    this.space = next;
    if (!this.scene.space) return;
    if (before) this.follow(before.stage, next.stage);
    else Object.assign(this.view, this.goal(this.scene));
    const open = next.phase === 'abierta';
    if (before && open === (before.phase === 'abierta')) {
      // La misma forma: si las estrellas han cambiado de sitio, sus partículas van con ellas.
      const key = (s: SpaceData): string =>
        starsInScene(s)
          .map(({ x, y, r }) => [x, y, r].map((v) => v.toFixed(2)).join())
          .join('|');
      if (open && key(before) !== key(next)) {
        this.to = this.spaceShape();
        this.upload('to', this.to);
      }
    } else {
      this.depart(this.spaceShape(), OPEN_SECONDS);
      this.pointUniforms.uPinch.value = 0;
      this.sceneTime = 0;
      this.revealTime = -REVEAL_WAIT;
    }
    this.touch();
  }

  /** Si la página se ha movido, la escena se mueve con ella al momento. */
  private follow(before: Area, next: Area): void {
    const { clientWidth, clientHeight } = this.options.canvas;
    if (before.width !== next.width || before.height !== next.height) return;
    this.view.left += (2 * (next.x - before.x)) / Math.max(1, clientWidth);
    this.view.up -= (2 * (next.y - before.y)) / Math.max(1, clientHeight);
  }

  private placeStars(place: ProfilePlace): void {
    const { profile } = this;
    this.web.setStars(
      profileGraph(profile, place),
      starPositions(profile, place),
      profile.stars.map((s) => s === 'absorbida'),
    );
  }

  /**
   * Tus respuestas. La que cambia suelta sus partículas desde `origin` (donde has tocado, en píxeles) y
   * van a su estrella; las que recoge Astro van a él, que late.
   */
  setProfile(next: ProfileData, origin: { readonly x: number; readonly y: number } | null = null): void {
    const before = this.profile;
    const changed = next.stars.map((s, i) => s !== before.stars[i]);
    this.profile = next;
    const { profile: place } = this.scene;
    if (!place) return;
    this.placeStars(place);
    if (!changed.includes(true)) return;
    this.depart(buildProfile(this.count, next, place), ANSWER_SECONDS);
    this.pointUniforms.uPinch.value = 0;
    if (origin && place === 'cielo') {
      const { view } = this;
      const { clientWidth, clientHeight } = this.options.canvas;
      const halfH = view.distance * Math.tan((FOV * Math.PI) / 360);
      const halfW = halfH * (clientWidth / Math.max(1, clientHeight));
      const x = view.x + ((origin.x / clientWidth) * 2 - 1 - view.left) * halfW;
      const y = view.y + (1 - (origin.y / clientHeight) * 2 - view.up) * halfH;
      const rnd = random(31);
      for (let i = 0; i < this.count; i++) {
        const star = starOf(i);
        if (!changed[star] || next.stars[star] !== 'encendida') continue;
        this.from.set([x + (rnd() - 0.5) * 0.9, y + (rnd() - 0.5) * 0.16, 0, KIND.moving], i * 4);
      }
      this.upload('from', this.from);
    }
    if (next.stars.some((s, i) => s === 'absorbida' && changed[i])) this.beatAt = this.time + 0.32;
    this.sceneTime = 0;
    this.solidStart = this.shared.uSolid.value;
    this.touch();
  }

  /** Cuándo late Astro. */
  private beatAt = -9;

  private upload(name: 'from' | 'to', data: Float32Array): void {
    const attribute = this.points.geometry.attributes[name];
    if (!attribute) return;
    attribute.data = data;
    attribute.needsUpdate = true;
  }

  /** Salta al final de la animación en marcha. */
  finish(): void {
    this.sceneTime = Math.max(this.sceneTime, INTRO_SECONDS);
    this.revealTime = Math.max(this.revealTime, REVEAL_SECONDS);
  }

  /** Arrastrar para girar un poco la escena; al soltar, vuelve sola. */
  drag(dx: number, dy: number): void {
    const [side, down, up] = this.scene.universe ? [1.2, -0.12, 0.95] : [0.6, -0.35, 0.35];
    this.yawGoal = Math.max(-side, Math.min(side, this.yawGoal - dx * 0.005));
    this.pitchGoal = Math.max(down, Math.min(up, this.pitchGoal + dy * 0.004));
    this.touch();
  }

  release(): void {
    // En Tu proyecto la vista se queda como la dejas.
    if (this.scene.universe) return;
    this.recenter();
  }

  /** Vuelve a la vista de siempre. */
  recenter(): void {
    this.zoom = 1;
    this.yawGoal = 0;
    this.pitchGoal = 0;
  }

  /** ¿Has girado o acercado la vista? */
  get moved(): boolean {
    return Math.abs(this.yawGoal) + Math.abs(this.pitchGoal) > 0.08 || Math.abs(this.zoom - 1) > 0.05;
  }

  /** Acercar (más de 1) o alejar (menos de 1). */
  zoomBy(factor: number): void {
    this.zoom = Math.max(0.7, Math.min(2.6, this.zoom * factor));
    this.touch();
  }

  /** El hueco de la pantalla donde va el universo de Tu proyecto. */
  setArea(area: Area): void {
    const resized = area.width !== this.area?.width || area.height !== this.area.height;
    if (this.area && this.scene.clusters) this.follow(this.area, area);
    this.area = area;
    if (resized) this.place();
    this.touch();
  }

  /** Tus datos: qué puntos hay y cómo se unen. */
  setGraph(graph: UniverseData): void {
    this.project = graph;
    if (this.scene.universe) this.place();
  }

  /** Tus competidores y lo que has apuntado de cada uno. */
  setRivals(graph: UniverseData): void {
    this.rivals = graph;
    if (!this.scene.clusters) return;
    this.place();
    this.depart(buildClusters(this.count, graph, this.web.positions), ANSWER_SECONDS);
    this.sceneTime = 0;
    this.touch();
  }

  /** La escena ha salido de la pantalla: no se dibuja hasta que vuelva. */
  setAwake(on: boolean): void {
    this.awake = on;
    this.farewell = 2;
    this.touch();
  }

  private awake = true;
  /** Fotogramas que quedan por dibujar antes de parar (para que no se quede nada a medias). */
  private farewell = 0;

  /** Vuela hacia un grupo o un punto. `free`: la parte de la pantalla que no tapa el panel. */
  focus(focus: Focus, free: Area | null = null): void {
    this.looking = focus;
    this.free = free;
    this.web.focus(focus);
    this.touch();
  }

  /** Dónde se ve un punto, en píxeles, o `null` si no está. */
  whereIs(id: string): { readonly x: number; readonly y: number } | null {
    const at = this.web.positions[this.graph.nodes.findIndex((n) => n.id === id)];
    if (!at) return null;
    const p = new Vec3(...at).applyMatrix4(this.camera.projectionViewMatrix);
    const { clientWidth, clientHeight } = this.options.canvas;
    return { x: (0.5 + p.x / 2) * clientWidth, y: (0.5 - p.y / 2) * clientHeight };
  }

  /** El punto que hay donde has tocado (o muy cerca). */
  pick(x: number, y: number): string | null {
    let best: string | null = null;
    let nearest = 26;
    for (const { id } of this.graph.nodes) {
      const at = this.whereIs(id);
      const gap = at ? Math.hypot(at.x - x, at.y - y) : Infinity;
      if (gap < nearest) [best, nearest] = [id, gap];
    }
    return best;
  }

  /** Píxeles que mide una unidad del universo sin acercar. */
  private unit(): number {
    const { clientWidth, clientHeight } = this.options.canvas;
    const { width, height } = this.area ?? { width: clientWidth, height: clientHeight * 0.6 };
    return Math.max(30, Math.min(width / 4.7, height / 4.3));
  }

  private place(): void {
    const { clusters } = this.scene;
    if (!this.scene.universe && !clusters) return;
    const { clientWidth, clientHeight } = this.options.canvas;
    const { width, height } = this.area ?? { width: clientWidth, height: clientHeight * 0.6 };
    const unit = this.unit();
    const [halfW, halfH] = [Math.min(4.4, width / 2 / unit), Math.min(2.6, height / 2 / unit)];
    // El hueco del nombre de cada zona, en su esquina.
    const wide = clientWidth >= 700;
    const label = [
      (width / 2 - (wide ? 290 : 195)) / unit,
      (height / 2 - (wide ? 120 : 100)) / unit,
    ] as const;
    const { graph } = this;
    this.web.set(
      graph,
      clusters ? clusterNodes(graph, halfW, halfH) : layoutNodes(graph, halfW, halfH, label),
      halfW,
      halfH,
      clusters,
    );
    this.web.focus(this.looking);
  }

  /** Lo que mira la cámara: el centro del grupo o el punto elegido, tirando un poco hacia el agujero negro. */
  private target(): readonly [number, number, number] {
    const { looking, web, graph } = this;
    const chosen = web.positions.filter((_, i) => {
      const n = graph.nodes[i];
      return looking.kind === 'grupo'
        ? n?.group === looking.group
        : looking.kind === 'punto' && n?.id === looking.id;
    });
    const pull = this.scene.clusters ? 1 : looking.kind === 'punto' ? 0.8 : 0.85;
    const mean = (k: 0 | 1 | 2): number =>
      chosen.length ? (chosen.reduce((sum, p) => sum + p[k], 0) / chosen.length) * pull : 0;
    return [mean(0), mean(1), mean(2)];
  }

  /** Hacia dónde va la cámara en cada escena. */
  private goal(scene: SceneSpec): View {
    const { clientWidth, clientHeight } = this.options.canvas;
    const width = Math.max(1, clientWidth);
    const height = Math.max(1, clientHeight);
    const tan = Math.tan((FOV * Math.PI) / 360);
    if (scene.space && this.space) {
      const { stage } = this.space;
      return {
        x: 0,
        y: 0,
        z: 0,
        distance: height / (2 * tan * orbRadius(stage.width, stage.height)),
        left: ((stage.x + stage.width / 2) / width) * 2 - 1,
        up: 1 - ((stage.y + stage.height / 2) / height) * 2,
        pitch: 0,
        roll: 0,
      };
    }
    if (scene.universe || scene.clusters) {
      const near = { todo: 1, grupo: scene.clusters ? 2.1 : 1.7, punto: 2.2 }[this.looking.kind];
      const box = this.free ?? this.area ?? { x: 0, y: 0, width, height: height * 0.7 };
      const [x, y, z] = this.target();
      return {
        x,
        y,
        z,
        distance: height / (2 * tan * this.unit() * near * this.zoom),
        left: ((box.x + box.width / 2) / width) * 2 - 1,
        up: 1 - ((box.y + box.height / 2) / height) * 2,
        pitch: scene.clusters ? 0 : 0.17,
        roll: scene.clusters ? 0 : -0.12,
      };
    }
    if (scene.profile) {
      const [halfW, halfH] = PROFILE_BOX[scene.profile];
      const box = this.area ?? { x: 0, y: 0, width, height: height * 0.45 };
      const unit = Math.max(20, Math.min(box.width / 2 / halfW, box.height / 2 / halfH));
      return {
        x: 0,
        y: 0,
        z: 0,
        distance: height / (2 * tan * unit),
        left: ((box.x + box.width / 2) / width) * 2 - 1,
        up: 1 - ((box.y + box.height / 2) / height) * 2,
        pitch: 0,
        roll: 0,
      };
    }
    const galaxy = scene.place && GALAXIES[scene.place];
    if (galaxy) {
      const box = this.area ?? { x: 0, y: 0, width, height };
      const reach = Math.max(box.width * 0.62, box.height * 0.75);
      return {
        ...{ x: 0, y: 0, z: 0, pitch: galaxy.pitch, roll: galaxy.roll },
        distance: (height * GALAXY_RADIUS) / (2 * tan * reach),
        left: ((box.x + box.width / 2) / width) * 2 - 1,
        up: 1 - ((box.y + box.height / 2) / height) * 2,
      };
    }
    if (scene.road)
      return {
        ...{ x: 0, y: 0, z: 0, pitch: 0, roll: 0, left: 0, up: 0 },
        distance: height / (2 * tan * ROAD_UNIT),
      };
    // «Polvo»: las partículas se van sin mover la cámara.
    if (scene === SCENES.polvo && this.view.distance > 0) return this.view;
    const [left, up] = centerFor(width, height);
    const distance = Math.max(1.78 / (tan * (width / height)), 2.25 / tan);
    // Con solo cielo da igual la inclinación: se queda la que hay. Enderezarla al salir de la galaxia de Astro juntaría todas sus estrellas en una raya.
    const { pitch, roll } = scene.place && this.view.distance > 0 ? this.view : { pitch: 0, roll: 0 };
    return { x: 0, y: 0, z: 0, distance, left, up, pitch, roll };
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
    this.renderer.dpr = this.options.dpr?.(width, height) ?? Math.min(window.devicePixelRatio || 1, spec.dpr);
    this.renderer.setSize(width, height);
    // El tamaño en pantalla lo pone la hoja de estilos.
    canvas.style.removeProperty('width');
    canvas.style.removeProperty('height');

    const aspect = width / height;
    this.camera.perspective({ aspect });
    if (!this.scene.universe && !this.scene.clusters) Object.assign(this.view, this.goal(this.scene));

    this.points.geometry.setDrawRange(0, Math.min(this.count, spec.particles));
    this.rocks.geometry.setInstancedCount(Math.min(LEVELS[this.options.level].rocks, spec.rocks));
    this.pointUniforms.uScale.value = (height * this.renderer.dpr) / 95;

    this.pointUniforms.uAstro.value = Math.min(1, ASTRO_POINTS / spec.particles);
    this.pointUniforms.uSpark.value = spec.glow > 0 ? 0.5 : 1;
    this.pointUniforms.uBoost.value = spec.boost;
    this.pointUniforms.uSeen.value = spec.seen;
    this.pointUniforms.uSwirl.value = spec.swirl;
    this.pointUniforms.uRes.value = [width * this.renderer.dpr, height * this.renderer.dpr];
    this.shared.uRes.value = this.pointUniforms.uRes.value;
    this.shared.uUnit.value = 24 * this.renderer.dpr;
    this.shared.uThin.value = 1.1 * this.renderer.dpr;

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

    const follow = 1 - Math.exp(-dt * 3.5);
    this.eye[0] += (this.pointer[0] - this.eye[0]) * follow;
    this.eye[1] += (this.pointer[1] - this.eye[1]) * follow;
    for (const name of Object.keys(this.shown) as PlaceName[]) {
      const on = scene.place === name && this.places !== null ? 1 : 0;
      this.shown[name] += (on - this.shown[name]) * (1 - Math.exp(-dt * (on ? 2.6 : 8)));
    }

    // El oro es de Orión: llega y se va con su galaxia, sin saltos.
    const { galaxia, orion } = this.shown;
    if (galaxia + orion > 0.01) this.pointUniforms.uGold.value = orion / (galaxia + orion);

    shared.uTime.value = this.time;
    shared.uFade.value = Math.min(1, this.time / 0.3);
    const { pointUniforms: points } = this;
    points.uMix.value = Math.min(1, t / this.travel);
    const beat = this.time - this.beatAt;
    points.uBeat.value = beat < 0 ? 0 : (1 - Math.exp(-beat * 30)) * Math.exp(-beat * 4.5);
    const age = scene.flash < 0 ? -1 : t - scene.flash;
    points.uBurst.value = burstAt(age);
    points.uBefore.value = [
      Math.min(1, Math.max(0, t - TRAIL_SECONDS) / this.travel),
      burstAt(age - TRAIL_SECONDS),
    ];
    const [from, to, value] = scene.solid;
    shared.uSolid.value = this.solidStart + (value - this.solidStart) * smooth(from, to, t);
    shared.uFlash.value = scene.flash < 0 ? 0 : flashAt(age);
    shared.uShift.value = [-this.yaw * 0.12 - this.eye[0] * 0.012, -this.pitch * 0.12 - this.eye[1] * 0.012];
    // La nube casi no lleva halo: así se ven los trazos. La luz crece al dibujarse la forma.
    const halo = scene.flash < 0 ? 1 : 0.1 + 0.9 * smooth(scene.flash - 0.45, scene.flash - 0.05, t);
    this.glow.program.uniforms['uHalo'] = { value: halo };
    const near = 1 - Math.exp(-dt * 5.5);
    const goal = this.goal(scene);
    for (const key of Object.keys(goal) as (keyof View)[])
      this.view[key] += (goal[key] - this.view[key]) * near;
    const lit = scene.universe ? 1 : 0;
    // Al visitar un grupo o un punto, el agujero negro se queda de fondo.
    const dim = this.looking.kind === 'todo' ? 1 : 0.5;
    this.pointUniforms.uSwirl.value = LEVELS[this.level].swirl * (dim === 1 ? 1 : 0.3);
    shared.uHole.value += (lit * dim - shared.uHole.value) * (1 - Math.exp(-dt * (lit ? 3.2 : 9)));
    this.stepSpace(dt);
    if (scene.clusters) shared.uWeb.value = smooth(0.2, 0.8, t);
    else if (scene.profile) shared.uWeb.value += (1 - shared.uWeb.value) * (1 - Math.exp(-dt * 5));
    else shared.uWeb.value = lit * smooth(0.45, 1.3, t);
    this.web.visible = shared.uWeb.value > 0;
    this.web.step(1 - Math.exp(-dt * 7));
    this.setSpin();
    this.draw();
  }

  /** Lo deprisa que gira la espiral y el encendido de las estrellas. */
  private stepSpace(dt: number): void {
    const { shared, scene, space } = this;
    const ease = (now: number, goal: number, speed: number): number =>
      now + (goal - now) * (1 - Math.exp(-dt * speed));
    const on = scene.space === true && space !== null;
    shared.uIce.value = ease(shared.uIce.value, on ? 1 : 0, on ? 4 : 9);
    this.rush = ease(this.rush, on && space.phase === 'analiza' ? 1 : 0, 4);
    // El tiempo se acumula (no se multiplica) para que acelerar no dé saltos.
    shared.uFlow.value += dt * (1 + this.rush * 5);
    const open = on && space.phase === 'abierta';
    this.formed = on ? Math.max(this.formed, smooth(0.25, 0.85, this.sceneTime)) : this.formed;
    this.revealTime = open ? this.revealTime + dt : 0;
    const [yaw, pitch] = on ? [-this.yaw - this.eye[0] * 0.07, this.pitch + this.eye[1] * 0.05] : [0, 0];
    const [cy, sy, cx, sx] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
    shared.uTurn.value = [cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy];
  }

  private drawSpace(): void {
    const { shared, view, renderer, space } = this;
    const { width, height } = renderer.gl.canvas;
    if (this.scene.space)
      this.orb = {
        x: ((view.left + 1) / 2) * width,
        y: ((view.up + 1) / 2) * height,
        unit: height / (2 * Math.tan((FOV * Math.PI) / 360) * view.distance),
      };
    this.bodies.update({
      ...this.orb,
      dpr: renderer.dpr,
      time: this.time,
      flow: shared.uFlow.value,
      // La nebulosa se enciende cuando las partículas ya la han dibujado.
      show: shared.uIce.value * (this.scene.space ? this.formed : 1),
      power: LEVELS[this.level].glow > 0 ? 0.37 : 0.66,
      reveal: Math.min(1, Math.max(0, this.revealTime / REVEAL_SECONDS)),
      turn: shared.uTurn.value,
      stars: space ? starsInScene(space) : [],
    });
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
    const { view, shared } = this;
    // En Tu proyecto la vista se mece un poco, como si flotaras.
    // En Compite no se mueve la cámara: gira la espiral, y sus estrellas siguen encima de sus botones.
    const lean = this.scene.road ? 0 : 1;
    const [byHand, tilt] = this.scene.space
      ? [0, 0]
      : [this.yaw + this.eye[0] * 0.055 * lean, this.pitch + this.eye[1] * 0.035 * lean];
    const yaw = byHand + shared.uHole.value * 0.07 * Math.sin(this.time * 0.17);
    const pitch = tilt + view.pitch + shared.uHole.value * 0.025 * Math.sin(this.time * 0.13);
    camera.position.set(
      view.x + Math.sin(yaw) * Math.cos(pitch) * view.distance,
      view.y + Math.sin(pitch) * view.distance,
      view.z + Math.cos(yaw) * Math.cos(pitch) * view.distance,
    );
    camera.up.set(Math.sin(view.roll), Math.cos(view.roll), 0);
    camera.lookAt(new Vec3(view.x, view.y, view.z));
    this.solid.visible = shared.uSolid.value > 0.001;
    this.rocks.visible = this.solid.visible;
    // La cámara mira al centro de la V y luego se desplaza la imagen a su sitio en la pantalla.
    camera.updateMatrixWorld();
    camera.projectionMatrix[8] = -view.left;
    camera.projectionMatrix[9] = -view.up;
    camera.projectionViewMatrix.multiply(camera.projectionMatrix, camera.viewMatrix);

    this.hole.update(renderer, camera, LEVELS[this.level].hole, shared.uHole.value);
    const middle = new Vec3(0, 0, 0).applyMatrix4(camera.projectionViewMatrix);
    this.glow.program.uniforms['uCenter'] = { value: [0.5 + middle.x / 2, 0.5 + middle.y / 2] };
    // Las constelaciones son de Inicio: aquí las líneas son relaciones de verdad entre tus datos.
    if (this.lines) this.lines.visible = this.scene === SCENES.inicio;
    this.drawSpace();
    const { clientWidth, clientHeight } = this.options.canvas;
    this.places?.update(renderer, {
      ...{ camera, level: this.level, dpr: renderer.dpr, time: this.time, area: this.area, show: this.shown },
      width: Math.max(1, clientWidth),
      height: Math.max(1, clientHeight),
      eye: [this.eye[0] + this.yaw, this.eye[1] + this.pitch],
    });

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
    this.onFrame?.();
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
    if (!this.awake && this.farewell-- <= 0) return;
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
