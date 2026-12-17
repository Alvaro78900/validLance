/** Forma de las tablas de Compite copiadas de la versión clásica (ver compite.generated.ts). */

export type Dimension = 'precio' | 'facil' | 'personal' | 'confianza' | 'rapidez';
export type BusinessType = 'servicio' | 'digital' | 'fisico' | 'marketplace' | 'suscripcion';
export type CompetitorType = BusinessType | 'diy' | 'free';
export type Scope = 'local' | 'nacional' | 'global';
export type Factor = 'dem' | 'room' | 'dif' | 'eco' | 'ops' | 'acq';
export type PropType = 'crear' | 'aumentar' | 'reducir' | 'eliminar';
export type RiskKey = 'mercado' | 'capital' | 'normativo' | 'captacion' | 'operativa' | 'claridad';

/** Un competidor tipo: nombre, tipo, tamaño, peso en el mercado, amenaza (1-3), notas (precio, facilidad, a medida, confianza, rapidez) y su hueco. */
export type CompetitorRow = readonly [
  name: string,
  type: CompetitorType,
  size: string,
  weight: number,
  threat: number,
  scores: readonly [number, number, number, number, number],
  gap: string,
];

/** Una propuesta de Océano Azul: tipo, título, por qué, cómo, frase única, señal de que ya la tienes y su efecto. */
export type PropRow = readonly [
  type: PropType,
  title: string,
  why: string,
  how: string,
  unique: string,
  haveRe: string,
  fx: Readonly<Record<string, number>>,
];

export interface SectorProfile {
  /**
   * Números del sector: saturación, demanda, crecimiento (% anual), coste de captar, ingreso anual por cliente,
   * margen, costes fijos al mes, mínimo para arrancar, complejidad (1-5), carga normativa (0-3) y meses de vida del cliente.
   */
  readonly n: readonly [
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
  ];
  /** Los dos factores propios del sector en el lienzo. */
  readonly x: readonly string[];
  readonly c: readonly CompetitorRow[];
  readonly p: readonly PropRow[];
  /** Riesgo operativo, barrera, costes ocultos y fallo típico. */
  readonly o: string;
  readonly b: string;
  readonly h: readonly string[];
  readonly f: string;
}

export interface TypeInfo {
  readonly l: string;
  readonly d: string;
  readonly fix: number;
  readonly mg: number;
  readonly min: number;
  readonly ops: number;
  readonly arpu: number;
  readonly life: number;
}

export interface ScopeInfo {
  readonly l: string;
  readonly fix: number;
  readonly min: number;
  readonly sat: number;
  readonly ops: number;
}

export interface SignalRule {
  readonly id: string;
  readonly l: string;
  readonly w: number;
  readonly re: string;
}

export interface CompiteTables {
  readonly PROFILES: Readonly<Record<string, SectorProfile>>;
  readonly TYPES: Readonly<Record<BusinessType, TypeInfo>>;
  readonly SIGNALS: readonly SignalRule[];
  readonly HAS_RULES: Readonly<Record<'aud' | 'prob' | 'money' | 'chan', string>>;
  readonly TYPE_RULES: readonly (readonly [BusinessType, number, string])[];
  readonly SECTOR_TYPE_PRIOR: Readonly<Record<string, Readonly<Partial<Record<BusinessType, number>>>>>;
  readonly SCOPES: Readonly<Record<Scope, ScopeInfo>>;
  readonly FACTOR_WEIGHTS: Readonly<Record<Factor, number>>;
  readonly FACTOR_META: Readonly<Record<Factor, { readonly l: string; readonly d: string }>>;
  readonly RISK_WEIGHTS: Readonly<
    Record<'room' | 'capital' | 'normativo' | 'captacion' | 'operativa' | 'claridad', number>
  >;
  readonly RISK_LABELS: Readonly<Record<RiskKey, string>>;
  readonly PROP_LIFT: Readonly<Record<PropType, Readonly<Partial<Record<Factor, number>>>>>;
  readonly PROP_COST: Readonly<Record<PropType, number>>;
  readonly PROP_WEEKS: Readonly<Record<PropType, number>>;
  readonly PROP_DECAY: readonly number[];
  readonly PROP_TYPE_LABEL: Readonly<Record<PropType, string>>;
  readonly DIMENSIONS: Readonly<Record<Dimension, { readonly l: string; readonly s: string }>>;
}
