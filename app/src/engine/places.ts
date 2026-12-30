/**
 * Los sitios a los que viaja la cámara y que no están hechos de partículas: las galaxias de Astro y de Orión
 * (con su planeta), la ciudad de Agentes y el mundo de Comunidad. Se descargan aparte, la primera vez que hace falta uno, y
 * cada cual se prepara al llegar a él.
 */
import type { Camera, OGLRenderingContext, Transform } from 'ogl';
import type { Renderer } from 'ogl';
import { City } from './city';
import type { Area } from './engine';
import { Galaxy } from './galaxy';
import { Painted } from './painted';
import type { Level } from './quality';
import { ORION, PEOPLE } from './worlds';

export const PLACES = ['galaxia', 'agentes', 'orion', 'comunidad'] as const;
export type PlaceName = (typeof PLACES)[number];

interface Detail {
  /** Lo más ancho que se dibuja cada uno, en píxeles. */
  readonly city: number;
  readonly world: number;
  readonly gas: number;
}
const DETAIL: Readonly<Record<Level, Detail>> = {
  alto: { city: 2560, world: 1700, gas: 1600 },
  medio: { city: 1500, world: 1100, gas: 1024 },
  ligero: { city: 900, world: 600, gas: 640 },
};

export interface PlaceView {
  readonly camera: Camera;
  readonly level: Level;
  /** El lienzo, en puntos de pantalla. */
  readonly width: number;
  readonly height: number;
  readonly dpr: number;
  readonly time: number;
  /** Hacia dónde se asoma la vista (−1 a 1): sigue al ratón y a lo que arrastras. */
  readonly eye: readonly [number, number];
  /** Cuánto se ve cada sitio (0 a 1). */
  readonly show: Readonly<Record<PlaceName, number>>;
  /** El hueco que le deja la interfaz. */
  readonly area: Area | null;
}

export class Places {
  private city: City | null = null;
  private galaxy: Galaxy | null = null;
  private rings: Galaxy | null = null;
  private planet: Painted | null = null;
  private world: Painted | null = null;

  constructor(
    private readonly gl: OGLRenderingContext,
    private readonly parent: Transform,
  ) {}

  update(renderer: Renderer, view: PlaceView): void {
    const { show, camera, time, level, width, height, dpr, eye, area } = view;
    const detail = DETAIL[level];
    const seen = (name: PlaceName): boolean => show[name] > 0.004;
    const aspect = width / Math.max(1, height);

    if (seen('galaxia')) {
      this.galaxy ??= new Galaxy(this.gl, this.parent, { pixels: detail.gas });
      this.galaxy.update(renderer, camera, { time, show: show.galaxia * 0.9 });
    }
    if (this.galaxy) this.galaxy.visible = seen('galaxia');

    if (seen('agentes')) {
      this.city ??= new City(this.gl, this.parent, true);
      const scale = Math.min(level === 'alto' ? 1.6 : 1, detail.city / (width * dpr)) * dpr;
      // Se llega volando: la vista se abre al entrar y se acerca al salir.
      const half = Math.max(4.2, 5.6 * aspect) * (0.84 + 0.16 * show.agentes);
      this.city.play(renderer, {
        width: Math.round(width * scale),
        height: Math.round(height * scale),
        half,
        shore: 0.17,
        eye: [eye[0] * 0.55, eye[1] * 0.12],
        time,
        show: show.agentes,
      });
    }
    if (this.city) this.city.visible = seen('agentes');

    if (seen('orion')) {
      this.rings ??= new Galaxy(this.gl, this.parent, { pixels: detail.gas, kind: 'anillos' });
      this.rings.update(renderer, camera, { time, show: show.orion * 0.9 });
      this.planet ??= new Painted(this.gl, this.parent, ORION);
      const box = area ?? { x: 0, y: 0, width, height };
      // Su planeta, a lo lejos. Solo se calcula ese trozo de pantalla.
      const radius = Math.min(box.width / 13, box.height / 11) * (0.82 + 0.18 * show.orion);
      const [halfW, halfH] = [2.45, 1.62];
      const drawn = [halfW * 2 * radius, halfH * 2 * radius] as const;
      this.planet.play(
        renderer,
        {
          width: drawn[0] * dpr,
          height: drawn[1] * dpr,
          pixels: detail.world,
          rect: [
            ((box.x + box.width * 0.79) / width) * 2 - 1 - eye[0] * 0.012,
            1 - ((box.y + box.height * 0.8) / height) * 2 - eye[1] * 0.012,
            drawn[0] / width,
            drawn[1] / height,
          ],
        },
        { uHalf: halfW, uTurn: time * 0.045 },
        show.orion,
      );
    }
    if (this.planet) this.planet.visible = seen('orion');
    if (this.rings) this.rings.visible = seen('orion');

    if (seen('comunidad')) {
      this.world ??= new Painted(this.gl, this.parent, PEOPLE);
      const half = Math.max(1.05, 1.06 * aspect);
      // Amanece desde abajo: solo se calcula la parte de pantalla que ocupa.
      const top = 0.62;
      const tall = half / aspect;
      const lift = 0.33 + (1 - show.comunidad) * 0.35 + eye[1] * 0.015;
      this.world.play(
        renderer,
        { width: width * dpr, height: height * dpr * top, pixels: detail.world, rect: [0, top - 1, 1, top] },
        {
          uHalf: half,
          uMove: [0.1 + eye[0] * 0.02, lift + tall * (top - 1)],
          uTurn: time * 0.012 + eye[0] * 0.02,
          uLoop: (time / 24) % 1,
        },
        show.comunidad,
      );
    }
    if (this.world) this.world.visible = seen('comunidad');
  }
}
