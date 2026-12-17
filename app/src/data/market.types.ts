/** Forma de los datos de mercado de Compite copiados de la clásica (ver market.generated.ts). */

/** Una fuente publicada: nombre y dirección. */
export interface SourceRef {
  readonly n: string;
  readonly u: string;
  readonly y?: string;
  readonly comp?: boolean;
}

/**
 * Una cifra marcada como la marca la clásica: `p` publicada (con su fuente), `e` estimada (con su método en `m`)
 * o `u` escrita por ti.
 */
export interface Datum {
  readonly v: number | string;
  readonly u?: string;
  readonly y?: number;
  readonly t: 'p' | 'e' | 'u';
  readonly src?: SourceRef;
  readonly m?: string;
  readonly nota?: string;
}

/** Precio de un competidor: texto, posición en el eje de precio (0 barato, 10 caro) y su origen. */
export interface PriceDatum {
  readonly txt: string;
  readonly x: number;
  readonly t: 'p' | 'e' | 'u';
  readonly src?: SourceRef;
  readonly m?: string;
}

export interface RealCompetitor {
  readonly id: string;
  readonly n: string;
  readonly ty: string;
  readonly size: string;
  readonly thr: number;
  readonly web: string;
  readonly cuota: Datum & { readonly v: number };
  readonly precio: PriceDatum;
  /** Posición en el eje de personalización (0 estándar, 10 a medida). */
  readonly esp: number;
  readonly debil: readonly string[];
  readonly ataque: readonly string[];
}

export interface AdReference {
  readonly usd: number;
  readonly cat: string;
  readonly s: SourceRef;
}

export interface ConversionReference {
  readonly pct: number;
  readonly cat: string;
  readonly s: SourceRef;
}

export interface MarketSector {
  readonly label: string;
  readonly shareOf: string;
  /** Parte del sector que atiende una propuesta típica (0-1). */
  readonly seg0: number;
  readonly tam: Datum & { readonly v: number };
  readonly tamSrc?: SourceRef;
  readonly alt?: readonly { readonly l: string; readonly d: Datum }[];
  readonly base?: readonly { readonly l: string; readonly d: Datum }[];
  readonly gr?: Datum | null;
  /** Búsquedas: frase, mínimo y máximo al mes. */
  readonly kw?: readonly (readonly [string, number, number])[];
  readonly cpc: AdReference;
  readonly conv: ConversionReference;
  readonly metaF: number;
  readonly comp: readonly RealCompetitor[];
  readonly nota: string;
}

export interface MarketTables {
  readonly SEC: Readonly<Record<string, MarketSector>>;
  readonly SUP: Readonly<
    Record<
      'usdEur' | 'esAdj' | 'newBrand' | 'leadCust' | 'metaEs' | 'gAvg' | 'convAvg',
      Datum & { readonly v: number }
    >
  >;
  readonly REF: Readonly<Record<string, AdReference>>;
  readonly CV: Readonly<Record<string, ConversionReference>>;
  readonly S: Readonly<Record<string, SourceRef>>;
  readonly corte: string;
}

/** Ficha de un competidor real de un nicho (consultada a mano en su web). */
export interface NicheCompetitor {
  readonly n: string;
  readonly u: string;
  readonly find: boolean;
  readonly what: string;
  readonly model: string;
  readonly price: string;
  readonly src: number;
}

export interface NicheEntry {
  readonly id: string;
  readonly l: string;
  readonly sec?: string;
  readonly q: string;
  readonly k: string;
  readonly c: readonly NicheCompetitor[];
  readonly f?: readonly string[];
  readonly fs?: readonly number[];
}

export interface NicheData {
  readonly list: readonly NicheEntry[];
  readonly src: readonly SourceRef[];
  readonly stamp: string;
}
