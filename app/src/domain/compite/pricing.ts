/**
 * Precio: te aconsejamos según tu competencia, pero el precio final lo decides tú.
 *
 * - Referencias: la banda de mercado de tu oficio (publicada o estimada, con su fuente), lo que
 *   publican tus competidores reales y los precios que apuntes tú de tu competencia.
 * - Consejo: tres formas de colocarte (entrada, mercado, premium) y cuál encaja mejor con el nivel de
 *   competencia de tu mercado, con el porqué. Nunca se elige sola.
 * - Tu precio: dónde queda frente al mercado (`bandPos` y `tierOf` de la clásica, con pruebas de oro)
 *   y qué significa con tu nivel de competencia.
 */
import { EST_DATA } from '../../data/estrategia.generated';
import { fold } from '../idea/text';
import type { CompetitionLevel } from './competition';

/** De dónde sale una banda: publicada, estimada o con tus propios datos (como en la clásica). */
export type BandKind = 'p' | 'e' | 'u';

export interface PriceBand {
  readonly lo: number;
  readonly mid: number;
  readonly hi: number;
  /** Unidad: «€/h», «€/mes»… */
  readonly u: string;
  readonly t: BandKind;
  readonly note: string;
  /** Fuentes (claves de `EST_DATA.SRC`). */
  readonly src: readonly string[];
}

export type TierId = 'low' | 'entry' | 'mid' | 'prem' | 'high';

export interface Tier {
  readonly id: TierId;
  readonly l: string;
  readonly c: 'ok' | 'warn';
  readonly d: string;
}

/** Dónde cae un precio dentro de la banda: 0 = lo más bajo, 1 = lo más alto (`bandPos` de la clásica). */
export function bandPos(price: number, band: Pick<PriceBand, 'lo' | 'hi'> | null | undefined): number | null {
  return !band || !(band.hi > band.lo) ? null : (price - band.lo) / (band.hi - band.lo);
}

/** El tramo de precio según esa posición (`tierOf` de la clásica, mismos textos). */
export function tierOf(pos: number | null): Tier | null {
  if (pos == null) return null;
  if (pos < 0)
    return {
      id: 'low',
      l: 'Por debajo del mercado',
      c: 'warn',
      d: 'Cobras menos que casi todos. Atrae por precio, pero cuesta cubrir costes y puede parecer de poca calidad.',
    };
  if (pos < 0.25)
    return {
      id: 'entry',
      l: 'Precio de entrada',
      c: 'ok',
      d: 'Estás en la parte baja de la banda. Funciona si ganas por volumen y mantienes costes bajos.',
    };
  if (pos < 0.65)
    return {
      id: 'mid',
      l: 'Precio de mercado',
      c: 'ok',
      d: 'Estás donde está la mayoría. Te diferencias por servicio, rapidez o especialización.',
    };
  if (pos <= 1)
    return {
      id: 'prem',
      l: 'Precio premium',
      c: 'ok',
      d: 'Estás en la parte alta. Necesitas pruebas claras de que mereces ese precio.',
    };
  return {
    id: 'high',
    l: 'Por encima del mercado',
    c: 'warn',
    d: 'Cobras más que casi todos. Solo se sostiene con pruebas, una marca fuerte o un nicho sin alternativas.',
  };
}

interface RawBand {
  readonly lo: number;
  readonly mid: number;
  readonly hi: number;
  readonly u?: string;
  readonly t?: string;
  readonly note?: string;
  readonly src?: readonly string[];
}

/** La banda de mercado de una plantilla de oficio (`PRESETS[id].band` de la clásica), si la tiene. */
export function presetBand(presetId: string | null | undefined): PriceBand | null {
  if (!presetId) return null;
  const band = EST_DATA.PRESETS[presetId]?.['band'] as RawBand | undefined;
  if (!band || typeof band.lo !== 'number' || typeof band.hi !== 'number') return null;
  return {
    lo: band.lo,
    mid: band.mid,
    hi: band.hi,
    u: band.u ?? '€',
    t: band.t === 'p' ? 'p' : 'e',
    note: band.note ?? '',
    src: band.src ?? [],
  };
}

/** Nombre y enlace de una fuente de Estrategia. */
export function sourceOf(key: string): { readonly n: string; readonly u: string; readonly d: string } | null {
  const src = EST_DATA.SRC[key] as { n?: string; u?: string; d?: string } | undefined;
  return src?.n && src.u ? { n: src.n, u: src.u, d: src.d ?? '' } : null;
}

/** Una banda con los precios que has apuntado tú (hacen falta al menos 2 distintos). */
export function userBand(refs: readonly number[], unit: string): PriceBand | null {
  const list = refs.filter((v) => Number.isFinite(v) && v > 0).sort((a, b) => a - b);
  const lo = list[0];
  const hi = list[list.length - 1];
  if (lo === undefined || hi === undefined || !(hi > lo)) return null;
  const half = Math.floor(list.length / 2);
  const mid = list.length % 2 ? (list[half] ?? lo) : ((list[half - 1] ?? lo) + (list[half] ?? hi)) / 2;
  return {
    lo,
    mid: Math.round(mid * 100) / 100,
    hi,
    u: unit || '€',
    t: 'u',
    note: `Con los ${String(list.length)} precios de tu competencia que has apuntado tú.`,
    src: [],
  };
}

/** La banda con la que se compara tu precio: la tuya si la has completado; si no, la del oficio. */
export const activeBand = (own: PriceBand | null, market: PriceBand | null): PriceBand | null =>
  own ?? market;

/** Un precio «redondo» para proponer como punto de partida (sin céntimos raros). */
export function nicePrice(value: number): number {
  if (value <= 0) return 0;
  if (value < 10) return Math.round(value * 2) / 2;
  if (value < 100) return Math.round(value);
  if (value < 1000) return Math.round(value / 5) * 5;
  return Math.round(value / 50) * 50;
}

export type PositionId = 'entry' | 'mid' | 'prem';

export interface PriceOption {
  readonly id: PositionId;
  readonly title: string;
  /** Tramo de precios de esa posición (si hay banda). */
  readonly from: number | null;
  readonly to: number | null;
  /** Un punto de partida dentro del tramo, para probar (no se aplica solo). */
  readonly start: number | null;
  readonly when: string;
  readonly risk: string;
  readonly recommended: boolean;
}

export interface PriceAdvice {
  readonly recommended: PositionId;
  /** Por qué te aconsejamos esa posición con tu nivel de competencia. */
  readonly why: string;
  readonly options: readonly PriceOption[];
}

/** Lo que significa cada posición según el nivel de competencia. */
const COPY: Readonly<
  Record<PositionId, { title: string; when: string; risk: Readonly<Record<CompetitionLevel, string>> }>
> = {
  entry: {
    title: 'Entrar barato',
    when: 'Para llenar tu agenda o conseguir tus primeras reseñas rápido.',
    risk: {
      alta: 'Con competencia alta, bajar precio te mete en una guerra que ganan los grandes y cuesta mucho subirlo después.',
      media: 'Puede atraer a quien solo mira el precio y se va con el siguiente más barato.',
      baja: 'Con poca competencia dejas dinero sobre la mesa: no hace falta ser el más barato.',
    },
  },
  mid: {
    title: 'Precio de mercado',
    when: 'Para que te comparen sin miedo y ganes por servicio, rapidez o trato.',
    risk: {
      alta: 'Si no se ve en qué eres distinto, serás uno más entre muchos.',
      media: 'Necesitas una razón clara para que te elijan entre opciones parecidas.',
      baja: 'Seguro, pero quizá podrías cobrar más: hay pocas alternativas.',
    },
  },
  prem: {
    title: 'Premium',
    when: 'Si eres especialista, das un resultado concreto o un trato que los demás no dan.',
    risk: {
      alta: 'Solo se sostiene con pruebas: casos, garantía o especialidad que se note al primer vistazo.',
      media: 'Necesitas pruebas de que lo vales (reseñas, resultados, garantía).',
      baja: 'Si no vende, baja poco a poco: es más fácil bajar un precio que subirlo.',
    },
  },
};

/** Tramos de la banda para cada posición (los mismos cortes que `tierOf`: 0,25 y 0,65). */
const CUTS: Readonly<Record<PositionId, readonly [number, number]>> = {
  entry: [0, 0.25],
  mid: [0.25, 0.65],
  prem: [0.65, 1],
};

/**
 * La posición que te aconsejamos según la competencia:
 * - Alta: precio de mercado; premium solo si ya te diferencias (propuestas aplicadas o especialidad).
 * - Media: precio de mercado.
 * - Baja: premium, porque hay pocas alternativas y es más fácil bajar que subir.
 */
export function recommendedPosition(level: CompetitionLevel, differentiated: boolean): PositionId {
  if (level === 'baja') return 'prem';
  if (level === 'alta') return differentiated ? 'prem' : 'mid';
  return 'mid';
}

const WHY: Readonly<Record<CompetitionLevel, Readonly<Record<'yes' | 'no', string>>>> = {
  alta: {
    yes: 'Tu competencia es alta, pero ya tienes con qué diferenciarte: no compitas en precio con los grandes, cobra por tu especialidad.',
    no: 'Tu competencia es alta: bajar precio no te hará destacar y te deja sin margen. Colócate en la media y gana por especialización; cuando la tengas clara, sube.',
  },
  media: {
    yes: 'Con competencia media, el precio de mercado te deja compararte sin miedo; tu diferencia hará que te elijan.',
    no: 'Con competencia media, el precio de mercado te deja compararte sin miedo mientras buscas tu diferencia.',
  },
  baja: {
    yes: 'Hay pocas alternativas y además te diferencias: puedes empezar en la parte alta.',
    no: 'Hay pocas alternativas: prueba primero en la parte alta. Si no vende, bajar es fácil; subir después cuesta mucho.',
  },
};

/** El consejo completo: las tres posiciones con sus tramos y cuál encaja con tu competencia. */
export function priceAdvice(
  band: PriceBand | null,
  level: CompetitionLevel,
  differentiated: boolean,
): PriceAdvice {
  const recommended = recommendedPosition(level, differentiated);
  const ids: readonly PositionId[] = ['entry', 'mid', 'prem'];
  const options = ids.map((id): PriceOption => {
    const [a, b] = CUTS[id];
    const span = band ? band.hi - band.lo : 0;
    const from = band && span > 0 ? band.lo + span * a : null;
    const to = band && span > 0 ? band.lo + span * b : null;
    const start = from !== null && to !== null ? nicePrice((from + to) / 2) : null;
    return {
      id,
      title: COPY[id].title,
      from: from === null ? null : Math.round(from * 100) / 100,
      to: to === null ? null : Math.round(to * 100) / 100,
      start,
      when: COPY[id].when,
      risk: COPY[id].risk[level],
      recommended: id === recommended,
    };
  });
  return { recommended, why: WHY[level][differentiated ? 'yes' : 'no'], options };
}

export interface PriceVerdict {
  readonly tier: Tier | null;
  /** Lo que significa ese tramo con tu nivel de competencia. */
  readonly note: string;
  /** Si coincide con lo que te aconsejamos. */
  readonly matches: boolean;
}

/** Tu precio frente al mercado y al consejo. Sin banda, solo se puede comparar con lo que apuntes. */
export function priceVerdict(
  price: number | null,
  band: PriceBand | null,
  level: CompetitionLevel,
  recommended: PositionId,
): PriceVerdict | null {
  if (price === null || !(price > 0)) return null;
  const tier = tierOf(bandPos(price, band));
  if (!tier) return { tier: null, note: '', matches: false };
  const asPosition: PositionId =
    tier.id === 'low' || tier.id === 'entry' ? 'entry' : tier.id === 'mid' ? 'mid' : 'prem';
  const matches = asPosition === recommended && tier.id !== 'low' && tier.id !== 'high';
  let note: string;
  if (tier.id === 'low')
    note =
      level === 'alta'
        ? 'Con competencia alta, ser el más barato suele acabar en guerra de precios. Asegúrate de cubrir costes.'
        : 'Revisa que cubres tus costes y tu tiempo: con este precio cuesta mucho crecer.';
  else if (tier.id === 'high')
    note =
      level === 'baja'
        ? 'Con poca competencia puede funcionar, pero pruébalo con clientes reales antes de darlo por bueno.'
        : 'Con tanta alternativa, vas a necesitar pruebas muy claras de por qué vales más.';
  else if (matches) note = 'Encaja con lo que te aconsejamos para tu nivel de competencia.';
  else note = COPY[asPosition].risk[level];
  return { tier, note, matches };
}

/** La banda con la que se compara tu precio, a partir de tus datos guardados. */
export const bandFor = (
  preset: string | null | undefined,
  refs: readonly number[],
  unit: string,
): PriceBand | null => activeBand(userBand(refs, unit), presetBand(preset));

/** El nombre de la plantilla de oficio («Psicología online»), o «tu oficio». */
export const presetName = (preset: string | null | undefined): string =>
  (preset ? EST_DATA.PRESETS[preset]?.n : undefined) ?? 'tu oficio';

/** Palabras demasiado generales para decir que tu idea es de ese oficio («online», «digital»…). */
const GENERIC = new Set([
  'online',
  'digital',
  'digitales',
  'local',
  'servicio',
  'servicios',
  'para',
  'tienda',
]);

/**
 * Si la plantilla de oficio encaja de verdad con tu idea: alguna palabra propia de su nombre aparece
 * en tu texto. La lectura de la idea (igual que la clásica) a veces elige una plantilla solo por una
 * palabra general como «online»; en ese caso no enseñamos su banda de precios, para no confundirte.
 */
export function presetFits(preset: string | null | undefined, text: string): boolean {
  if (!preset) return false;
  const name = EST_DATA.PRESETS[preset]?.n;
  if (!name) return false;
  const folded = fold(text);
  return fold(name)
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 4 && !GENERIC.has(w))
    .some((w) => folded.includes(w.slice(0, Math.max(5, w.length - 2))));
}
