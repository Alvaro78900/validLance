/**
 * «Tu perfil»: una constelación con una estrella por pregunta. Luego viaja hasta Astro, que la recoge
 * estrella a estrella. Aquí solo se decide dónde va cada cosa; son funciones puras.
 */
import type { UniverseData } from './layout';
import { KIND, gauss, put, random, share, type Vec3 } from './shapes';

/** pendiente · encendida (contestada) · absorbida (ya la tiene Astro). */
export type StarState = 'pendiente' | 'encendida' | 'absorbida';

export interface ProfileData {
  readonly stars: readonly StarState[];
  /** La que toca ahora, o -1. */
  readonly current: number;
}

/** `cielo`: mientras contestas · `astro`: alrededor de Astro. */
export type ProfilePlace = 'cielo' | 'astro';

/** Del centro al borde, en unidades: lo mismo que usa la versión quieta. */
export const PROFILE_BOX: Readonly<Record<ProfilePlace, readonly [halfW: number, halfH: number]>> = {
  cielo: [1.8, 1.15],
  astro: [1.8, 1.35],
};

export const ASTRO_RADIUS = 0.74;

const SKY: readonly Vec3[] = [
  [-1.38, -0.34, 0.1],
  [-0.86, 0.52, -0.15],
  [-0.2, -0.1, 0.2],
  [0.34, 0.66, -0.1],
  [0.84, -0.28, 0.15],
  [1.4, 0.36, 0],
];

/** Qué estrellas se unen: cada una con la siguiente y algunas con la de después, para que sea una red. */
export const STAR_LINKS: readonly (readonly [number, number])[] = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [4, 5],
  [0, 2],
  [1, 3],
  [2, 4],
  [3, 5],
];

/** Alrededor de Astro forman un anillo. */
const RING_LINKS: typeof STAR_LINKS = SKY.map((_, i) => [i, (i + 1) % SKY.length]);

export const linksOf = (place: ProfilePlace): typeof STAR_LINKS =>
  place === 'cielo' ? STAR_LINKS : RING_LINKS;

export function starPositions({ stars }: ProfileData, place: ProfilePlace): Vec3[] {
  return SKY.map((p, i): Vec3 => {
    if (place === 'cielo') return p;
    if (stars[i] === 'absorbida') return [0, 0, 0];
    const angle = Math.PI * (0.98 - (i / SKY.length) * 2);
    return [Math.cos(angle) * 1.42, Math.sin(angle) * 1.08, 0.1];
  });
}

const starId = (i: number): string => `perfil-${String(i)}`;

export function profileGraph({ stars, current }: ProfileData, place: ProfilePlace): UniverseData {
  return {
    nodes: stars.map((state, i) => ({
      id: starId(i),
      group: 0,
      lit: state !== 'pendiente',
      next: i === current,
    })),
    // Solo se unen las respuestas que ya has dado.
    links: linksOf(place)
      .filter(([a, b]) => stars[a] === 'encendida' && stars[b] === 'encendida')
      .map(([a, b]) => [starId(a), starId(b)]),
  };
}

const STAR_SHARE = 0.075;
const LINK_SHARE = 0.018;

/** De qué estrella es una partícula, o -1 si es de una unión o del polvo. */
export function starOf(i: number, stars = SKY.length): number {
  const k = Math.floor(share(i) / STAR_SHARE);
  return k < stars ? k : -1;
}

/** Un punto en la superficie de la esfera de Astro (reparto regular, con algo de grosor). */
function onAstro(rnd: () => number): Vec3 {
  const y = rnd() * 2 - 1;
  const a = rnd() * Math.PI * 2;
  const flat = Math.sqrt(1 - y * y);
  const r = ASTRO_RADIUS * (rnd() < 0.82 ? 1 + gauss(rnd) * 0.03 : Math.pow(rnd(), 0.5));
  return [Math.cos(a) * flat * r, y * r, Math.sin(a) * flat * r];
}

export function buildProfile(count: number, data: ProfileData, place: ProfilePlace): Float32Array {
  const out = new Float32Array(count * 4);
  const at = starPositions(data, place);
  for (let i = 0; i < count; i++) {
    // Cada partícula tiene su propio azar: al contestar solo se mueven las de esa estrella.
    const rnd = random(i * 7919 + 13);
    const star = starOf(i);
    const center = at[star];
    if (center && data.stars[star] === 'encendida') {
      const tight = rnd() < 0.3;
      const r = tight ? 0.05 * rnd() : 0.05 + 0.3 * Math.pow(rnd(), 2.2);
      const a = rnd() * Math.PI * 2;
      const p: Vec3 = [
        center[0] + Math.cos(a) * r,
        center[1] + Math.sin(a) * r * 0.9,
        center[2] + gauss(rnd) * r * 0.6,
      ];
      put(out, i, p, tight ? KIND.edge : KIND.halo);
      continue;
    }
    if (place === 'astro' && (star < 0 || data.stars[star] === 'absorbida')) {
      const far = rnd() < 0.12;
      put(out, i, far ? wide(rnd) : onAstro(rnd), far ? KIND.dust : KIND.astro);
      continue;
    }
    const link = STAR_LINKS[Math.floor((share(i) - STAR_SHARE * at.length) / LINK_SHARE)];
    const [a, b] = link ? [at[link[0]], at[link[1]]] : [];
    if (link && a && b && link.every((k) => data.stars[k] === 'encendida')) {
      const t = rnd();
      const off = (): number => gauss(rnd) * 0.035;
      put(
        out,
        i,
        [
          a[0] + (b[0] - a[0]) * t + off(),
          a[1] + (b[1] - a[1]) * t + off(),
          a[2] + (b[2] - a[2]) * t + off(),
        ],
        KIND.halo,
      );
      continue;
    }
    put(out, i, wide(rnd), KIND.dust);
  }
  return out;
}

/** Polvo suelto por toda la pantalla. */
function wide(rnd: () => number): Vec3 {
  const a = rnd() * Math.PI * 2;
  const r = 0.5 + 3.4 * Math.pow(rnd(), 0.6);
  return [Math.cos(a) * r, Math.sin(a) * r * 1.3, (rnd() - 0.5) * 2.4];
}
