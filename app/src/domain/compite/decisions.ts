/**
 * Tus decisiones de precio y público, guardadas en tus datos compartidos con la clásica:
 * - Tu precio y los precios que apuntas de tu competencia: `compite.price = { v, u, refs }`. Es una
 *   clave nueva dentro de `compite`; la clásica la conserva al guardar (mezcla tus datos con los suyos
 *   sin borrar lo que no conoce) y no la usa.
 * - Tu público: `idea.audience`, el mismo campo de la clásica («A quién»), que usan Genera y la landing.
 * Funciones puras: reciben el panel y devuelven el panel nuevo.
 */
import { isRecord, type PanelObject } from '../../classic/panel';
import { recordAt, textAt } from '../../classic/state';

/** Como mucho, cuántos precios de tu competencia puedes apuntar. */
export const MAX_REFS = 6;

/** Limpia un precio escrito por ti: un número positivo con 2 decimales como mucho, o nada. */
export function cleanPrice(value: unknown): number | null {
  const n =
    typeof value === 'number' ? value : typeof value === 'string' ? Number(value.replace(',', '.')) : NaN;
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.min(Math.round(n * 100) / 100, 10_000_000);
}

/** Como mucho, cuántas letras tiene tu público (las mismas que deja la clásica). */
export const AUDIENCE_MAX = 120;

/** Limpia el público que escribes: sin espacios de más y con un máximo de letras. */
export const cleanAudience = (text: string): string =>
  text.replace(/\s+/g, ' ').trim().slice(0, AUDIENCE_MAX);

export interface PriceDecision {
  /** Tu precio final, o `null` si aún no lo has decidido. */
  readonly v: number | null;
  /** Unidad que pones tú («€/h», «€/mes»…). */
  readonly u: string;
  /** Precios que has apuntado de tu competencia. */
  readonly refs: readonly number[];
}

const UNIT_MAX = 24;
const cleanUnit = (unit: unknown): string =>
  typeof unit === 'string' ? unit.replace(/\s+/g, ' ').trim().slice(0, UNIT_MAX) : '';

/** Tu decisión de precio tal como está guardada (limpia, aunque los datos vengan raros). */
export function priceDecision(rawPanel: PanelObject | null): PriceDecision {
  const raw = rawPanel ? recordAt(recordAt(rawPanel, 'compite'), 'price') : {};
  const refs = Array.isArray(raw['refs'])
    ? raw['refs']
        .map(cleanPrice)
        .filter((v): v is number => v !== null)
        .slice(0, MAX_REFS)
    : [];
  return { v: cleanPrice(raw['v']), u: cleanUnit(raw['u']), refs };
}

export interface PriceChange {
  readonly v?: number | null;
  readonly u?: string;
  readonly refs?: readonly number[];
}

/** Cambia tu precio, su unidad o tus referencias (lo demás se queda como estaba). */
export function withPrice(panel: PanelObject, change: PriceChange): PanelObject {
  const now = priceDecision(panel);
  const next: PriceDecision = {
    v: change.v === undefined ? now.v : cleanPrice(change.v),
    u: change.u === undefined ? now.u : cleanUnit(change.u),
    refs:
      change.refs === undefined
        ? now.refs
        : change.refs
            .map(cleanPrice)
            .filter((v): v is number => v !== null)
            .slice(0, MAX_REFS),
  };
  const compite = recordAt(panel, 'compite');
  return { ...panel, compite: { ...compite, price: { v: next.v, u: next.u, refs: [...next.refs] } } };
}

/** Tu público tal como está guardado (`idea.audience`). */
export const audienceOf = (rawPanel: PanelObject | null): string =>
  rawPanel ? textAt(recordAt(rawPanel, 'idea'), 'audience') : '';

/** Cambia tu público (`idea.audience`), sin tocar el resto de tu idea. */
export function withAudience(panel: PanelObject, text: string): PanelObject {
  const idea = isRecord(panel['idea']) ? panel['idea'] : {};
  return { ...panel, idea: { ...idea, audience: cleanAudience(text) } };
}
