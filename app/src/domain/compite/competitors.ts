/**
 * Apartado «Competidores»: cuándo está listo, su conclusión, los grupos estratégicos (rivales con
 * precio y tamaño parecidos) y la siguiente acción. Todo sale de tus fichas; lo que falta se dice.
 * Funciones puras.
 */
import { RIVAL_TYPES, SIZES, type MyRival, type RivalType, type Size } from './myRivals';

/** Lo mínimo para dar una conclusión: 3 rivales con su tipo y al menos uno directo. */
export const MIN_RIVALS = 3;

export type SectionState = 'pending' | 'doing' | 'done';

export const PRICE_LEVELS = [
  { id: 'low', label: 'Barato' },
  { id: 'mid', label: 'Medio' },
  { id: 'high', label: 'Caro' },
] as const;
export type PriceLevel = (typeof PRICE_LEVELS)[number]['id'];

/**
 * Barato, medio o caro respecto a la mediana de los precios que has apuntado: más de un 15 % por debajo
 * es barato, más de un 15 % por encima es caro. Con menos de 2 precios no se puede comparar.
 */
export function priceLevel(price: number, known: readonly number[]): PriceLevel | null {
  if (known.length < 2) return null;
  const sorted = [...known].sort((a, b) => a - b);
  const half = Math.floor(sorted.length / 2);
  const median =
    sorted.length % 2 ? (sorted[half] ?? 0) : ((sorted[half - 1] ?? 0) + (sorted[half] ?? 0)) / 2;
  if (price < median * 0.85) return 'low';
  if (price > median * 1.15) return 'high';
  return 'mid';
}

export interface Placed {
  readonly rival: MyRival;
  readonly level: PriceLevel;
  readonly size: Size;
}

export interface Groups {
  readonly placed: readonly Placed[];
  /** Les falta el precio o el tamaño (o no hay 2 precios con los que comparar). */
  readonly missing: readonly MyRival[];
  /** La casilla donde más se juntan (2 o más), o `null`. */
  readonly crowded: { readonly level: PriceLevel; readonly size: Size; readonly count: number } | null;
}

/** Gratis (o freemium) y sin precio apuntado: no es un dato que falte. */
export const isFree = (rival: MyRival): boolean => rival.price === null && rival.billing === 'free';

const prices = (rivals: readonly MyRival[]): number[] =>
  rivals.map((r) => r.price).filter((p): p is number => p !== null);

export function strategicGroups(rivals: readonly MyRival[]): Groups {
  const known = prices(rivals);
  const placed: Placed[] = [];
  const missing: MyRival[] = [];
  for (const rival of rivals) {
    // Sin precio y marcado como gratis: va con los baratos.
    const level = rival.price === null ? (isFree(rival) ? 'low' : null) : priceLevel(rival.price, known);
    if (level && rival.size) placed.push({ rival, level, size: rival.size });
    else missing.push(rival);
  }
  let crowded: Groups['crowded'] = null;
  for (const p of placed) {
    const count = placed.filter((o) => o.level === p.level && o.size === p.size).length;
    if (count >= 2 && count > (crowded?.count ?? 0)) crowded = { level: p.level, size: p.size, count };
  }
  return { placed, missing, crowded };
}

const plural = (n: number, one: string, many: string): string => `${String(n)} ${n === 1 ? one : many}`;

const TYPE_WORDS: Readonly<Record<RivalType, readonly [string, string]>> = {
  direct: ['directo', 'directos'],
  indirect: ['indirecto', 'indirectos'],
  substitute: ['sustituto', 'sustitutos'],
};

export function typeCounts(rivals: readonly MyRival[]): Readonly<Record<RivalType, number>> {
  const counts: Record<RivalType, number> = { direct: 0, indirect: 0, substitute: 0 };
  for (const r of rivals) if (r.type) counts[r.type]++;
  return counts;
}

const joinList = (items: readonly string[]): string =>
  items.length > 1 ? `${items.slice(0, -1).join(', ')} y ${items.at(-1) ?? ''}` : (items[0] ?? '');

/** La frase de arriba: cuántos de cada tipo y dónde se juntan más (solo con lo que has apuntado). */
function conclusion(rivals: readonly MyRival[]): string {
  const counts = typeCounts(rivals);
  const parts = RIVAL_TYPES.filter((t) => counts[t.id] > 0).map((t) =>
    plural(counts[t.id], ...TYPE_WORDS[t.id]),
  );
  const groups = strategicGroups(rivals);
  let text = `Compites con ${joinList(parts)}.`;
  if (groups.crowded) {
    const level = PRICE_LEVELS.find((l) => l.id === groups.crowded?.level)?.label.toLowerCase() ?? '';
    const size = SIZES.find((s) => s.id === groups.crowded?.size)?.label.toLowerCase() ?? '';
    text += ` Donde más se juntan: precio ${level} y tamaño ${size} (${String(groups.crowded.count)}).`;
  }
  return text;
}

export interface SectionStatus {
  readonly state: SectionState;
  /** Una frase; vacía si el apartado no está «Listo». */
  readonly conclusion: string;
  /** Lo que falta (o lo que llevas), en pocas palabras. */
  readonly note: string;
}

export function competitorsStatus(rivals: readonly MyRival[]): SectionStatus {
  if (!rivals.length)
    return { state: 'pending', conclusion: '', note: `Falta: apunta ${String(MIN_RIVALS)} competidores.` };
  const typed = rivals.filter((r) => r.type).length;
  const direct = typeCounts(rivals).direct;
  let note = '';
  if (rivals.length < MIN_RIVALS)
    note = `Falta: ${plural(MIN_RIVALS - rivals.length, 'competidor más', 'competidores más')}.`;
  else if (typed < MIN_RIVALS)
    note = `Falta: di el tipo de ${plural(MIN_RIVALS - typed, 'competidor', 'competidores')}.`;
  else if (!direct) note = 'Falta: al menos un competidor directo.';
  if (note) return { state: 'doing', conclusion: '', note };
  return {
    state: 'done',
    conclusion: conclusion(rivals),
    note: plural(rivals.length, 'competidor', 'competidores'),
  };
}

export type RivalAction =
  | { readonly kind: 'add'; readonly label: string }
  | { readonly kind: 'open'; readonly label: string; readonly rivalId: string }
  | { readonly kind: 'reviews'; readonly label: string; readonly rivalId: string; readonly name: string }
  | { readonly kind: 'next'; readonly label: string };

/** «Qué hacer con esto»: una sola cosa, la que más ayuda ahora. */
export function competitorsAction(rivals: readonly MyRival[]): RivalAction {
  if (!rivals.length) return { kind: 'add', label: 'Añade tu primer competidor' };
  const untyped = rivals.find((r) => !r.type);
  if (untyped)
    return {
      kind: 'open',
      label: `Di si ${untyped.name} es directo, indirecto o sustituto`,
      rivalId: untyped.id,
    };
  if (rivals.length < MIN_RIVALS) return { kind: 'add', label: 'Añade otro competidor' };
  if (!typeCounts(rivals).direct) return { kind: 'add', label: 'Añade un competidor directo' };
  const mute = rivals.find((r) => r.type === 'direct' && !r.bad.trim());
  if (mute)
    return {
      kind: 'reviews',
      label: `Lee las reseñas de ${mute.name} y apunta de qué se quejan`,
      rivalId: mute.id,
      name: mute.name,
    };
  const bare = rivals.find((r) => (r.price === null && !isFree(r)) || !r.size);
  if (bare) return { kind: 'open', label: `Pon el precio y el tamaño de ${bare.name}`, rivalId: bare.id };
  return { kind: 'next', label: 'Sigue con el apartado Público' };
}

/** Enlaces ya preparados con su nombre, para mirar y apuntar (no se copia nada de esas webs). */
export function lookupLinks(name: string): readonly { readonly label: string; readonly url: string }[] {
  const q = encodeURIComponent(name);
  return [
    { label: 'Google', url: `https://www.google.com/search?q=${q}` },
    { label: 'Maps', url: `https://www.google.com/maps/search/?api=1&query=${q}` },
    { label: 'Opiniones', url: `https://www.google.com/search?q=${encodeURIComponent(`opiniones ${name}`)}` },
  ];
}
