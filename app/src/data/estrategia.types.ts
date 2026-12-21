/**
 * Forma de los datos de Estrategia copiados de la clásica (ver estrategia.generated.ts).
 * De momento se describen con detalle los campos que usa la lectura de la idea; el resto se detallará
 * cuando se pase la pantalla de Estrategia.
 */

/** Un modelo de negocio (servicios, tienda, app…). */
export interface EstModel {
  readonly id: string;
  /** Nombre que se enseña. */
  readonly n: string;
  /** Estructuras de precio que admite. */
  readonly st: readonly string[];
  readonly [field: string]: unknown;
}

/** Una estructura de precio (por hora, por suscripción…). */
export interface EstStruct {
  /** Modelo al que pertenece. */
  readonly m: string;
  readonly n: string;
  readonly [field: string]: unknown;
}

/** Una plantilla de un oficio concreto (diseño gráfico, clases particulares…). */
export interface EstPreset {
  readonly m: string;
  readonly st: string;
  readonly n: string;
  readonly t?: string;
  readonly [field: string]: unknown;
}

export interface EstrategiaData {
  readonly SRC: Readonly<Record<string, unknown>>;
  readonly MODELS: readonly EstModel[];
  readonly PERSONAS: Readonly<Record<string, unknown>>;
  readonly ARCH: Readonly<Record<string, unknown>>;
  readonly PROOFS: readonly unknown[];
  readonly STRUCTS: Readonly<Record<string, EstStruct>>;
  readonly PRESETS: Readonly<Record<string, EstPreset>>;
}

/** Lo justo de Estrategia para que Compite lea la idea (ver estrategia-lite.generated.ts). */
export interface EstrategiaLite {
  readonly MODELS: readonly EstModel[];
  readonly STRUCTS: Readonly<Record<string, EstStruct>>;
  readonly PRESETS: Readonly<Record<string, EstPreset>>;
}
