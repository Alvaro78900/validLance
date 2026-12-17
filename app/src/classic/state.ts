/**
 * Tus datos de la clásica tal como ella los ve: lo guardado en `lv_panel_v1` encima de sus valores
 * por defecto (su `xe()` y su mezcla `X()`). Así, si falta algo, la versión nueva lee lo mismo que ella.
 * Solo para leer: lo que se escribe sigue siendo lo guardado más el cambio (ver `panel.ts`).
 */
import { isRecord, type PanelObject } from './panel';

type Mutable = Record<string, unknown>;

/** Los valores por defecto de la clásica (solo las partes que lee la versión nueva). */
export function classicDefaults(): Mutable {
  return {
    ver: 5,
    view: 'hub',
    mdl: { id: '', sub: '', custom: '', base: 'auto', at: 0 },
    idea: { name: '', pitch: '', audience: '', sector: 'auto' },
    landing: { endpoint: '' },
    valida: { step: 1, seen: [true, false, false, false], pub: [false, false, false, false], res: null },
    compite: {
      brief: { text: '', budget: 2000, scope: 'auto', adj: { model: 'auto', budget: '', st: 'auto' } },
      autoName: '',
      ran: null,
      adopt: {},
      road: {},
      sel: null,
      rivals: [],
      star: {},
    },
    lanza: { biz: '', emp: false, loc: false, eu: false, status: {}, touched: false },
    genera: { visited: false, tweaked: false, exported: false, pub: null, url: '' },
    est: { ver: 1 },
    me: {
      v: 1,
      name: '',
      occ: '',
      res: [],
      goal: '',
      goalTxt: '',
      hours: 0,
      when: [],
      cap: '',
      done: false,
      skip: false,
      at: 0,
    },
    route: { done: {}, sig: '', at: 0, open: false },
  };
}

/** La mezcla de la clásica: los objetos se mezclan por dentro; lo demás (listas incluidas) se sustituye. */
function merge(target: Mutable, source: Readonly<Record<string, unknown>>): Mutable {
  for (const [key, value] of Object.entries(source)) {
    const current = target[key];
    if (isRecord(value) && isRecord(current)) merge(current, value);
    else if (isRecord(value)) target[key] = merge({}, value);
    else target[key] = Array.isArray(value) ? [...(value as unknown[])] : value;
  }
  return target;
}

/** Lo que ve la clásica al cargar tus datos. */
export function effectivePanel(panel: PanelObject | null): PanelObject {
  return merge(classicDefaults(), panel ?? {});
}

// Lectores con tipo: si un dato no es lo que se espera, se lee como vacío (nunca rompe la pantalla).
export const recordAt = (value: unknown, key: string): Readonly<Record<string, unknown>> => {
  const inner = isRecord(value) ? value[key] : undefined;
  return isRecord(inner) ? inner : {};
};
export const textAt = (value: unknown, key: string): string => {
  const inner = isRecord(value) ? value[key] : undefined;
  return typeof inner === 'string' ? inner : '';
};
export const listAt = (value: unknown, key: string): readonly unknown[] => {
  const inner = isRecord(value) ? value[key] : undefined;
  return Array.isArray(inner) ? (inner as unknown[]) : [];
};
export const flagAt = (value: unknown, key: string): boolean => isRecord(value) && Boolean(value[key]);
export const numberAt = (value: unknown, key: string): number => {
  const inner = isRecord(value) ? value[key] : undefined;
  return typeof inner === 'number' && Number.isFinite(inner) ? inner : Number(inner) || 0;
};
