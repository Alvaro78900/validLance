/**
 * Análisis exprés: semáforo, ideas de gancho a partir de las quejas y la frase resumen. Nada viene
 * puesto y nada se inventa: todo sale de lo que escribes. Se guarda en `compite.lights`,
 * `compite.promise` y `compite.phrase`. Funciones puras.
 */
import { isRecord, type PanelObject } from '../../classic/panel';
import { recordAt, textAt } from '../../classic/state';
import type { MyRival } from './myRivals';
import { COMPLAINT_THEMES, hasComplaint, themeCounts } from './themes';

export const MAX_CRITERIA = 5;
export const MIN_CRITERIA = 3;
export const EXPRESS_RIVALS = 5;
export const ME = 'me';

export const CRITERIA = [
  'Precio',
  'Rapidez',
  'Sencillez',
  'Personalización',
  'Atención al cliente',
  'Calidad',
  'Confianza',
] as const;

export type Light = 'g' | 'y' | 'r';

export interface Lights {
  readonly criteria: readonly string[];
  readonly marks: Readonly<Record<string, Readonly<Record<string, Light>>>>;
}

const compiteOf = (panel: PanelObject) => recordAt(panel, 'compite');
const withCompite = (panel: PanelObject, change: Record<string, unknown>): PanelObject => ({
  ...panel,
  compite: { ...compiteOf(panel), ...change },
});

const isLight = (v: unknown): v is Light => v === 'g' || v === 'y' || v === 'r';

export function lightsOf(panel: PanelObject | null): Lights {
  const raw = panel ? recordAt(compiteOf(panel), 'lights') : {};
  const list = Array.isArray(raw['criteria']) ? raw['criteria'] : [];
  const criteria = list.filter((c): c is string => typeof c === 'string' && c !== '').slice(0, MAX_CRITERIA);
  const marks: Record<string, Record<string, Light>> = {};
  const all = isRecord(raw['marks']) ? raw['marks'] : {};
  for (const criterion of criteria) {
    const row = all[criterion];
    if (!isRecord(row)) continue;
    marks[criterion] = Object.fromEntries(
      Object.entries(row).filter((e): e is [string, Light] => isLight(e[1])),
    );
  }
  return { criteria, marks };
}

/** Añade o quita un criterio; no pasa de cinco. */
export function withCriterion(panel: PanelObject, name: string): PanelObject {
  const criterion = name.replace(/\s+/g, ' ').trim().slice(0, 30);
  const now = lightsOf(panel);
  if (!criterion) return panel;
  const has = now.criteria.includes(criterion);
  if (!has && now.criteria.length >= MAX_CRITERIA) return panel;
  const criteria = has ? now.criteria.filter((c) => c !== criterion) : [...now.criteria, criterion];
  return withCompite(panel, { lights: { criteria, marks: now.marks } });
}

/** Pulsar un color; pulsar el mismo otra vez lo quita. */
export function withLight(panel: PanelObject, criterion: string, who: string, light: Light): PanelObject {
  const now = lightsOf(panel);
  const before = now.marks[criterion] ?? {};
  const row =
    before[who] === light
      ? Object.fromEntries(Object.entries(before).filter(([id]) => id !== who))
      : { ...before, [who]: light };
  return withCompite(panel, {
    lights: { criteria: now.criteria, marks: { ...now.marks, [criterion]: row } },
  });
}

/** Criterios donde tú tienes verde y ningún rival marcado lo tiene (con al menos uno marcado). */
export function advantages(lights: Lights, rivals: readonly MyRival[]): readonly string[] {
  return lights.criteria.filter((c) => {
    const row = lights.marks[c];
    if (row?.[ME] !== 'g') return false;
    const theirs = rivals.map((r) => row[r.id]).filter(Boolean);
    return theirs.length > 0 && theirs.every((l) => l !== 'g');
  });
}

/** De 2 a 3 ideas de gancho según las quejas que has apuntado. Son sugerencias, no datos. */
export function hookIdeas(rivals: readonly MyRival[]): readonly string[] {
  if (!rivals.some(hasComplaint)) return [];
  // Primero lo que más se repite.
  const ranked = themeCounts(rivals)
    .map((t) => COMPLAINT_THEMES.find((x) => x.id === t.id)?.ideas)
    .filter((i) => i !== undefined);
  const ideas = [...ranked.map((i) => i[0]), ...ranked.map((i) => i[1])];
  return ideas.length
    ? ideas.slice(0, 3)
    : ['Promete justo lo contrario de esa queja, en una frase', 'Garantiza por escrito que eso no pasará'];
}

export const mainRival = (rivals: readonly MyRival[], chosen: string): MyRival | null =>
  rivals.find((r) => r.id === chosen) ?? rivals.find((r) => r.type === 'direct') ?? rivals[0] ?? null;

export const promiseOf = (panel: PanelObject | null): string =>
  panel ? textAt(compiteOf(panel), 'promise') : '';
export const withPromise = (panel: PanelObject, value: string): PanelObject =>
  withCompite(panel, { promise: value.slice(0, 160) });

export const phraseOf = (panel: PanelObject | null): string =>
  panel ? textAt(compiteOf(panel), 'phrase') : '';
export const withPhrase = (panel: PanelObject, value: string): PanelObject =>
  withCompite(panel, { phrase: value.slice(0, 600) });

const tidy = (s: string): string => s.trim().replace(/[.\s]+$/, '');
const lower = (s: string): string => s.charAt(0).toLowerCase() + s.slice(1);

export interface Phrase {
  /** La frase, o vacío si falta algo. */
  readonly text: string;
  readonly missing: readonly string[];
}

export function phrase(rival: MyRival | null, gap: string, promise: string): Phrase {
  const complaint = tidy(rival?.bad ?? '');
  const missing: string[] = [];
  if (!rival) missing.push('un rival (en Competidores)');
  if (rival && !complaint) missing.push(`la queja sobre ${rival.name} (en Público, «Quejas»)`);
  if (!tidy(gap)) missing.push('un hueco: en el mapa o en Producto');
  if (!tidy(promise)) missing.push('tu propuesta (en Público, «Quejas»)');
  if (!rival || missing.length) return { text: '', missing };
  return {
    text: `Frente a ${rival.name}, nuestro hueco está en ${lower(tidy(gap))}, resolviendo «${lower(complaint)}» mediante ${lower(tidy(promise))}.`,
    missing,
  };
}
