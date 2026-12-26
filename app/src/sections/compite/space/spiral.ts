/**
 * La geometría de la entrada: los brazos de la espiral sin WebGL, las balizas que se encienden al
 * analizar y cuánto va de la aparición de las estrellas. Funciones puras.
 */

const R0 = 30;
const R1 = 172;
const TURNS = 1.7;

/** Punto de un brazo en coordenadas de SVG: `t` de 0 (centro) a 1 (fuera); `offset` gira el brazo. */
export function armPoint(t: number, offset: number): readonly [number, number] {
  const r = R0 * (R1 / R0) ** t;
  const a = offset + t * TURNS * 2 * Math.PI;
  return [r * Math.cos(a), -r * Math.sin(a)];
}

/** Un brazo entero como trazo de SVG. */
export function armPath(offset: number, steps = 90): string {
  let d = '';
  for (let i = 0; i <= steps; i++) {
    const [x, y] = armPoint(i / steps, offset);
    d += `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return d;
}

export interface Beacon {
  readonly id: 'idea' | 'sector' | 'rivals' | 'audience' | 'price';
  readonly label: string;
  /** Posición horizontal en % del escenario y vertical en píxeles desde su centro. */
  readonly x: number;
  readonly y: number;
}

/** Las balizas, en el orden en que se encienden. «Público» y «Precio» caen donde saldrán las estrellas. */
export const BEACONS: readonly Beacon[] = [
  { id: 'idea', label: 'Tu idea', x: 24, y: -116 },
  { id: 'sector', label: 'Tu sector', x: 75, y: -128 },
  { id: 'rivals', label: 'Rivales', x: 64, y: 120 },
  { id: 'audience', label: 'Público', x: 14, y: 4 },
  { id: 'price', label: 'Precio', x: 86, y: 4 },
];

/** Lo que tardan las estrellas en aparecer. */
export const REVEAL_MS = 1000;

/** Cuánto va de la aparición (de 0 a 1). Sin `born` (ya estaban), 1. */
export const revealAt = (born: number | null, now: number): number =>
  born === null ? 1 : Math.max(0, Math.min(1, (now - born) / REVEAL_MS));
