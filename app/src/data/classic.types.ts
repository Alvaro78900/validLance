/** Formas de los datos copiados de la versión clásica (ver `classic.generated.ts`). */

export interface ClassicSector {
  readonly id: string;
  readonly label: string;
  /** Color del sector en los informes (como en la clásica). */
  readonly color: string;
  /** Palabras clave (raíces) que apuntan a este sector. */
  readonly kw: readonly string[];
  readonly audience: string;
  readonly problem: string;
}

/** Reglas de sector: `s` fuertes (2 puntos), `w` débiles (0,5) y `f` de formación. Son trozos de expresión regular. */
export interface ClassicSectorRule {
  readonly s: string;
  readonly w?: string;
  readonly f?: string;
}

export interface ClassicNiche {
  readonly id: string;
  readonly label: string;
  /** Trozo de expresión regular con las palabras que lo reconocen. */
  readonly keywords: string;
  readonly sector: string;
}

export interface ClassicThresholds {
  readonly conv: number;
  readonly hi: number;
  readonly pay: number;
  readonly n: number;
}

export interface ClassicModel {
  readonly id: string;
  readonly name: string;
  readonly bar: string;
  readonly short: string;
  readonly icon: string;
  readonly engine: string;
  readonly sector: string;
  readonly description: string;
  readonly example: string;
  readonly hero: string;
  readonly watch: readonly string[];
  /** Cómo se adapta la app: [personas, métricas de validación, precio y competencia]. */
  readonly adapts: readonly string[];
  /** Trámite propio del modelo en Lanza: [id, texto]. */
  readonly legalStep: readonly [string, string] | null;
  readonly note: string;
  readonly thresholds: ClassicThresholds;
}

export interface ClassicOption<T extends string | number = string> {
  readonly id: T;
  readonly l: string;
  readonly s?: string;
}

export interface ClassicProfileOptions {
  readonly occ: readonly ClassicOption[];
  readonly res: readonly ClassicOption[];
  readonly goal: readonly ClassicOption[];
  readonly hours: readonly ClassicOption<number>[];
  readonly when: readonly ClassicOption[];
  readonly cap: readonly ClassicOption[];
}

/** Un trámite de la ruta de Lanza. */
export interface LanzaStep {
  readonly id: string;
  /** Grupo: 0 antes de empezar, 1 forma jurídica, 2 operación, 3 si contratas, 4 local, 5 UE, 6 lanzamiento. */
  readonly group: number;
  readonly title: string;
  readonly detail: string;
  /** Días que suele tardar. */
  readonly days: number;
  readonly cost: number;
  readonly monthly: number;
  /** Trámites que tienen que estar antes. */
  readonly after: readonly string[];
  /** Solo para estas formas jurídicas (autonomo, cb, sl); `null` = para todas. */
  readonly forms: readonly string[] | null;
  /** Solo si marcaste este extra (emp, loc, eu). */
  readonly extra: string | null;
  /** Solo para estos modelos de negocio. */
  readonly models: readonly string[] | null;
  /** Va al final, cuando acaba todo lo demás. */
  readonly last: boolean;
}
