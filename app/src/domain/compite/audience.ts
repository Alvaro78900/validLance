/**
 * Público objetivo: te enseñamos los perfiles de cliente típicos de tu modelo de negocio (los de la
 * clásica, `PERSONAS`) y cuánta competencia se los disputa ya, pero el público lo eliges tú (o lo
 * escribes con tus palabras). Se guarda en `idea.audience`, el mismo campo que usa la clásica.
 *
 * Cómo se mide la competencia por público (estimado, y se explica en pantalla): cada perfil busca una
 * zona de precio según lo sensible que es al precio; cuantos más tipos de competidor (`ARCH` de la
 * clásica) y competidores tuyos de tu mapa caen en esa zona, más disputado está.
 */
import { EST_DATA } from '../../data/estrategia.generated';
import { cleanAudience } from './decisions';
import type { TierId } from './pricing';

export interface Channel {
  readonly n: string;
  readonly w: string;
  /** Esfuerzo de 1 a 3. */
  readonly e: number;
}

export interface Persona {
  readonly n: string;
  readonly ti: string;
  readonly age: string;
  /** Gasto típico, en texto. */
  readonly tk: string;
  /** Capacidad de gasto (o capital), de 1 a 5. */
  readonly a: number;
  /** Sensibilidad al precio (o lo que diga el modelo), de 1 a 5. */
  readonly b: number;
  readonly hab: readonly string[];
  readonly obj: readonly string[];
  readonly ch: readonly Channel[];
  readonly q: readonly string[];
}

export interface Archetype {
  readonly n: string;
  /** Precio de 0 (barato) a 100 (caro). */
  readonly price: number;
  /** Especialización de 0 a 100. */
  readonly spec: number;
}

/** Un competidor de tu mapa (`compite.rivals`): precio y especialización de 1 a 10. */
export interface MapRival {
  readonly name: string;
  readonly x: number;
  readonly y: number;
}

const asList = (value: unknown): readonly unknown[] => (Array.isArray(value) ? value : []);
const asText = (value: unknown): string => (typeof value === 'string' ? value : '');
const asNum = (value: unknown): number => (typeof value === 'number' ? value : 0);

/** Los perfiles de cliente de un modelo de negocio (vacío si el modelo no tiene). */
export function personasFor(model: string): readonly Persona[] {
  return asList(EST_DATA.PERSONAS[model]).map((raw) => {
    const p = raw as Record<string, unknown>;
    return {
      n: asText(p['n']),
      ti: asText(p['ti']),
      age: asText(p['age']),
      tk: asText(p['tk']),
      a: asNum(p['a']),
      b: asNum(p['b']),
      hab: asList(p['hab']).map(asText),
      obj: asList(p['obj']).map(asText),
      ch: asList(p['ch']).map((c) => {
        const ch = c as Record<string, unknown>;
        return { n: asText(ch['n']), w: asText(ch['w']), e: asNum(ch['e']) };
      }),
      q: asList(p['q']).map(asText),
    };
  });
}

/** Los tipos de competidor de un modelo de negocio (`ARCH` de la clásica). */
export function archetypesFor(model: string): readonly Archetype[] {
  return asList(EST_DATA.ARCH[model]).map((raw) => {
    const [n, price, spec] = asList(raw);
    return { n: asText(n), price: asNum(price), spec: asNum(spec) };
  });
}

/** Qué miden las dos cifras de los perfiles en ese modelo («Capacidad de gasto», «Sensibilidad al precio»…). */
export function personaAxes(model: string): { readonly a: string; readonly b: string } {
  const m = EST_DATA.MODELS.find((x) => x.id === model);
  return { a: asText(m?.['mA']) || 'Capacidad de gasto', b: asText(m?.['mB']) || 'Sensibilidad al precio' };
}

/**
 * Lo sensible que es al precio, de 1 a 5. Si el modelo no mide la sensibilidad (p. ej. trading mide la
 * tolerancia al riesgo), se deduce de la capacidad de gasto: menos capacidad, más sensibilidad.
 */
export function priceSensitivity(persona: Persona, model: string): number {
  return /^sensibilidad/i.test(personaAxes(model).b) ? persona.b : 6 - persona.a;
}

/** La zona de precio (0 a 100) en la que compra ese perfil. */
export function priceZone(sensitivity: number): readonly [number, number] {
  if (sensitivity >= 4) return [0, 45];
  if (sensitivity <= 2) return [55, 100];
  return [25, 75];
}

export type Dispute = 'alto' | 'medio' | 'bajo';

export interface AudienceCompetition {
  readonly persona: Persona;
  /** Quién se lo disputa ya: tipos de competidor y competidores de tu mapa. */
  readonly rivals: readonly string[];
  readonly dispute: Dispute;
  readonly sensitivity: number;
}

/** Un competidor de tu mapa, en la misma escala de precio que los tipos (0 a 100). */
const mapPrice = (r: MapRival): number => ((Math.min(Math.max(r.x, 1), 10) - 1) / 9) * 100;

/** Cuánta competencia hay para cada perfil. */
export function audienceCompetition(
  model: string,
  rivals: readonly MapRival[] = [],
): readonly AudienceCompetition[] {
  const arch = archetypesFor(model);
  return personasFor(model).map((persona) => {
    const sensitivity = priceSensitivity(persona, model);
    const [lo, hi] = priceZone(sensitivity);
    const inZone = (price: number) => price >= lo && price <= hi;
    const names = [
      ...arch.filter((a) => inZone(a.price)).map((a) => a.n),
      ...rivals.filter((r) => inZone(mapPrice(r))).map((r) => r.name),
    ];
    const dispute: Dispute = names.length >= 3 ? 'alto' : names.length === 2 ? 'medio' : 'bajo';
    return { persona, rivals: names, dispute, sensitivity };
  });
}

const RANK: Readonly<Record<Dispute, number>> = { bajo: 0, medio: 1, alto: 2 };

/** El perfil menos disputado (a igualdad, el que más puede gastar). Es un consejo, no una elección. */
export function leastDisputed(list: readonly AudienceCompetition[]): AudienceCompetition | null {
  let best: AudienceCompetition | null = null;
  for (const item of list) {
    if (
      !best ||
      RANK[item.dispute] < RANK[best.dispute] ||
      (RANK[item.dispute] === RANK[best.dispute] && item.persona.a > best.persona.a)
    )
      best = item;
  }
  return best;
}

export interface Fit {
  readonly lv: 'ok' | 'warn';
  readonly t: string;
}

/** Si tu precio encaja con lo que suele pagar ese público. */
export function priceFit(sensitivity: number, tier: TierId | null): Fit | null {
  if (!tier) return null;
  if (sensitivity >= 4 && (tier === 'prem' || tier === 'high'))
    return { lv: 'warn', t: 'Este público mira mucho el precio: con tu precio te costará convencerle.' };
  if (sensitivity <= 2 && (tier === 'low' || tier === 'entry'))
    return { lv: 'warn', t: 'A este público un precio tan bajo puede parecerle poco serio.' };
  return { lv: 'ok', t: 'Tu precio encaja con lo que suele pagar este público.' };
}

/** El texto que se guarda al elegir un perfil: su nombre y, si lo tiene, su descripción corta. */
export const personaAudience = (p: Persona): string => cleanAudience(p.ti ? `${p.n}: ${p.ti}` : p.n);
