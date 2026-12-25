/**
 * Qué herramientas de competencia tienes abiertas. No es un recorrido: cada una se abre y se cierra
 * sola, en el orden que quieras, y puedes tener varias a la vez. Lo que elijas se recuerda mientras
 * uses la app (aparte, para no cargar los paneles con la pantalla).
 */

export type CardId =
  | 'mine'
  | 'comp'
  | 'real'
  | 'eco'
  | 'alt'
  | 'est'
  | 'aud'
  | 'dif'
  | 'chain'
  | 'plan'
  | 'mkt'
  | 'viab'
  | 'src';
export type OpenCards = Readonly<Partial<Record<CardId, true>>>;

/** Las herramientas, en el orden en que se muestran. */
export const CARD_IDS: readonly CardId[] = [
  'mine',
  'est',
  'aud',
  'comp',
  'real',
  'eco',
  'alt',
  'dif',
  'chain',
  'plan',
  'mkt',
  'viab',
  'src',
];

/** Al entrar no hay nada abierto: tú eliges. */
export const DEFAULT_OPEN: OpenCards = {};

export const allOpen = (open: OpenCards): boolean => CARD_IDS.every((id) => open[id]);

/** Abre o cierra una herramienta, sin tocar las demás. */
export function toggleCard(open: OpenCards, id: CardId): OpenCards {
  if (open[id]) return Object.fromEntries(Object.entries(open).filter(([key]) => key !== id));
  return { ...open, [id]: true };
}

/** Abre una herramienta (si ya lo estaba, no cambia nada). */
export const withCard = (open: OpenCards, id: CardId): OpenCards =>
  open[id] ? open : { ...open, [id]: true };

/** Todas abiertas o, si ya lo estaban, solo las de entrada. */
export const toggleAll = (open: OpenCards): OpenCards =>
  allOpen(open) ? DEFAULT_OPEN : Object.fromEntries(CARD_IDS.map((id) => [id, true]));

let remembered: OpenCards = DEFAULT_OPEN;
/** Lo que tenías abierto la última vez que estuviste en Compite (mientras la app sigue abierta). */
export const rememberedCards = (): OpenCards => remembered;
export const rememberCards = (open: OpenCards): void => {
  remembered = open;
};

/** El apartado al que hay que ir al abrir el análisis completo (desde una estrella). */
let pending: CardId | null = null;
export const askFor = (id: CardId): void => {
  pending = id;
  remembered = withCard(remembered, id);
};
export const takeAsked = (): CardId | null => {
  const id = pending;
  pending = null;
  return id;
};
