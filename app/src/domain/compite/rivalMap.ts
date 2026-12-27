/**
 * El mapa de tus competidores: un grupo de puntos por cada uno, con un punto por cada dato que has apuntado
 * de verdad. Lo que falta no se dibuja. Función pura.
 */
import type { PanelObject } from '../../classic/panel';
import type { UniverseData } from '../../engine/layout';
import { isFree } from './competitors';
import { BILLING, RIVAL_TYPES, SIZES, myRivals, type MyRival } from './myRivals';
import { money } from './precio';
import { COMPLAINT_THEMES } from './themes';

export interface RivalFact {
  readonly id: string;
  /** Qué es («Precio», «Hace bien»…). */
  readonly name: string;
  readonly value: string;
}

export interface RivalGroup {
  readonly id: string;
  readonly name: string;
  readonly facts: readonly RivalFact[];
}

const labelOf = (list: readonly { readonly id: string; readonly label: string }[], id: string): string =>
  list.find((x) => x.id === id)?.label ?? '';

function factsOf(r: MyRival): readonly RivalFact[] {
  const price = isFree(r) || r.price === 0 ? 'Gratis' : r.price === null ? '' : money(r.price);
  const rows: readonly (readonly [string, string])[] = [
    ['Precio', price],
    ['Tipo', labelOf(RIVAL_TYPES, r.type)],
    ['Cómo cobra', labelOf(BILLING, r.billing)],
    ['Tamaño', labelOf(SIZES, r.size ?? '')],
    ['Ofrece', r.offer ?? ''],
    ['Promoción', r.promo ?? ''],
    ['Nota de sus clientes', r.rating === undefined ? '' : `${r.rating.toLocaleString('es-ES')} de 5`],
    ['Hace bien', r.good],
    ['Flojea', r.bad],
    ['Quejas', (r.themes ?? []).map((t) => labelOf(COMPLAINT_THEMES, t)).join(', ')],
    ['Web', r.web],
  ];
  return rows
    .filter(([, value]) => value.trim())
    .map(([name, value], i) => ({ id: `${r.id}/${String(i)}`, name, value: value.trim() }));
}

export const rivalGroups = (panel: PanelObject | null): readonly RivalGroup[] =>
  myRivals(panel).map((r) => ({ id: r.id, name: r.name, facts: factsOf(r) }));

export const ME_NODE = 'yo';

/** Los puntos y sus uniones: tú con cada competidor, y cada competidor con sus datos. */
export function rivalData(groups: readonly RivalGroup[]): UniverseData {
  const node = (id: string, group: number) => ({ id, group, lit: true, next: false });
  return {
    nodes: [
      node(ME_NODE, 0),
      ...groups.flatMap((g, i) => [node(g.id, i + 1), ...g.facts.map((f) => node(f.id, i + 1))]),
    ],
    links: groups.flatMap((g) => [[ME_NODE, g.id] as const, ...g.facts.map((f) => [g.id, f.id] as const)]),
  };
}
