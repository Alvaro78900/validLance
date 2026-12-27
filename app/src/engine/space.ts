/**
 * Compite, en partículas: la capa de energía redonda, la espiral en la que se abre y las dos estrellas que
 * salen de ella. Funciones puras: dónde va cada partícula y cómo se mueve (la misma cuenta está en `shaders.ts`).
 */
import type { Area } from './engine';
import { KIND, gauss, put, random, share, type Vec3 } from './shapes';

/** capa: en calma · analiza: la misma capa, acelerada · abierta: la espiral, con las dos estrellas fuera. */
export type SpacePhase = 'capa' | 'analiza' | 'abierta';

/** Una estrella en la pantalla: su centro y su radio, en píxeles. */
export interface SpaceStar {
  readonly x: number;
  readonly y: number;
  readonly r: number;
}

export interface SpaceData {
  readonly phase: SpacePhase;
  /** El hueco de la pantalla donde va todo. */
  readonly stage: Area;
  /** Público (izquierda) y Precio (derecha), si ya han salido. */
  readonly stars: readonly SpaceStar[];
}

/** El radio de la capa de energía, en píxeles. La misma cuenta está en `space.css`. */
export const orbRadius = (width: number, height: number): number => Math.min(width * 0.36, height * 0.38);

/** Con la espiral abierta, la capa se queda en el centro así de pequeña. */
export const CORE = 0.3;
/** Hasta dónde llegan los brazos, en radios de la capa. */
export const ARMS = 1.32;
/** Cuánto se enrollan los brazos y cuánto se inclina el disco. */
export const CURL = 2.8;
export const DISK = { cos: 0.625, sin: 0.7806, rollCos: 0.966, rollSin: 0.259 } as const;
export const DISK_SPIN = 0.16;

/** Las corrientes de la capa: cada franja gira a su ritmo y la superficie ondula. */
export function energyMove([x, y, z]: Vec3, flow: number): Vec3 {
  const a = flow * 0.3 * (1 + 0.5 * Math.sin(y * 4));
  const k = 1 + 0.04 * Math.sin(flow * 1.3 + y * 6 + x * 4);
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return [(x * c + z * s) * k, y * k, (z * c - x * s) * k];
}

/** El disco de la espiral: gira entero y se ve inclinado. */
export function spiralMove([x, y, h]: Vec3, flow: number): Vec3 {
  const a = -flow * DISK_SPIN;
  const u = x * Math.cos(a) - y * Math.sin(a);
  const v = x * Math.sin(a) + y * Math.cos(a);
  const { cos, sin, rollCos, rollSin } = DISK;
  return [
    u * rollCos - v * cos * rollSin + h * sin * rollSin,
    u * rollSin + v * cos * rollCos - h * sin * rollCos,
    v * sin + h * cos,
  ];
}

/** Un punto repartido por igual en una esfera de radio 1. */
function onSphere(rnd: () => number): Vec3 {
  const y = rnd() * 2 - 1;
  const a = rnd() * Math.PI * 2;
  const flat = Math.sqrt(1 - y * y);
  return [Math.cos(a) * flat, y, Math.sin(a) * flat];
}

const scale = (p: Vec3, k: number): Vec3 => [p[0] * k, p[1] * k, p[2] * k];

/** La superficie de la capa, con algunas partículas que se escapan hacia fuera. */
function onShell(rnd: () => number, size: number): Vec3 {
  const loose = rnd() < 0.2;
  return scale(onSphere(rnd), size * (loose ? 1.03 + 0.35 * Math.pow(rnd(), 2.4) : 1 + gauss(rnd) * 0.02));
}

/** Un punto en uno de los dos brazos: más juntos cerca del centro y más sueltos hacia fuera. */
function onArm(rnd: () => number): Vec3 {
  const r = 0.16 + 0.94 * Math.pow(rnd(), 0.8);
  const arm = rnd() < 0.5 ? 0 : Math.PI;
  const loose = rnd() < 0.22 ? 1.5 : 0.36;
  const a = CURL * Math.log(r + 0.03) + arm + gauss(rnd) * loose;
  return [Math.cos(a) * r * ARMS, Math.sin(a) * r * ARMS, gauss(rnd) * 0.05];
}

/** Las diez esquinas de una estrella de cinco puntas (la punta mide 1,18 y el entrante 0,55, como su dibujo). */
export const STAR_TIPS: readonly (readonly [number, number])[] = Array.from({ length: 10 }, (_, i) => {
  const a = (i * Math.PI) / 5;
  const r = i % 2 ? 0.55 : 1.18;
  return [Math.sin(a) * r, Math.cos(a) * r] as const;
});

function onStar(rnd: () => number, { x, y, r }: SpaceStar): Vec3 {
  const k = Math.floor(rnd() * 10);
  const [a, b] = [STAR_TIPS[k] ?? [0, 0], STAR_TIPS[(k + 1) % 10] ?? [0, 0]];
  const t = rnd();
  // La mayoría dibuja el borde; el resto llena la estrella.
  const fill = rnd() < 0.6 ? 1 : Math.sqrt(rnd());
  return [
    x + (a[0] + (b[0] - a[0]) * t) * r * fill,
    y + (a[1] + (b[1] - a[1]) * t) * r * fill,
    gauss(rnd) * 0.03,
  ];
}

function around(rnd: () => number): Vec3 {
  const a = rnd() * Math.PI * 2;
  const r = 1.3 + 3.2 * Math.pow(rnd(), 0.7);
  return [Math.cos(a) * r, Math.sin(a) * r * 1.3, (rnd() - 0.5) * 2.4];
}

/** Las estrellas, en las medidas de la escena: el centro de la capa es el 0 y su radio, el 1. */
export function starsInScene({ stage, stars }: SpaceData): readonly SpaceStar[] {
  const unit = orbRadius(stage.width, stage.height);
  const [cx, cy] = [stage.x + stage.width / 2, stage.y + stage.height / 2];
  return stars.map(({ x, y, r }) => ({ x: (x - cx) / unit, y: (cy - y) / unit, r: r / unit }));
}

export function buildSpace(count: number, open: boolean, stars: readonly SpaceStar[]): Float32Array {
  const out = new Float32Array(count * 4);
  const rnd = random(open ? 71 : 70);
  for (let i = 0; i < count; i++) {
    const part = share(i);
    if (part < 0.08) put(out, i, around(rnd), KIND.dust);
    else if (!open) put(out, i, onShell(rnd, 1), KIND.energy);
    else if (part < 0.2) put(out, i, onShell(rnd, CORE), KIND.energy);
    else if (part < 0.36) {
      const which = part < 0.28 ? 0 : 1;
      const star = stars[which];
      if (star) put(out, i, onStar(rnd, star), which ? KIND.ember : KIND.violet);
      else put(out, i, onArm(rnd), KIND.spiral);
    } else put(out, i, onArm(rnd), KIND.spiral);
  }
  return out;
}
