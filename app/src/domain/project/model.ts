/**
 * El modelo de negocio activo y sus nombres, igual que `LV.model` de la clásica
 * (`he`, `se` y `ae`: clave, nombre largo de la cabecera y nombre corto).
 */
import { MODELS } from '../../data/classic.generated';
import type { ClassicModel } from '../../data/classic.types';
import { PICKABLE_MODELS, type PickableModel } from '../idea/businessModel';
import { isRecord, modelKey, type PanelObject } from '../../classic/panel';

export interface ActiveModel {
  /** «saas», «crea», «otro»… o «» si no hay modelo. */
  readonly key: string;
  readonly id: string;
  readonly sub: string;
  readonly custom: string;
  readonly base: string;
}

const text = (value: unknown): string => (typeof value === 'string' ? value : '');

export function activeModel(panel: PanelObject | null): ActiveModel {
  const mdl = panel && isRecord(panel['mdl']) ? panel['mdl'] : {};
  return {
    key: panel ? modelKey(panel) : '',
    id: text(mdl['id']),
    sub: text(mdl['sub']),
    custom: text(mdl['custom']).trim(),
    base: text(mdl['base']) || 'auto',
  };
}

export function modelInfo(key: string): ClassicModel | null {
  return MODELS[key] ?? null;
}

/** Nombre del modelo en la cabecera de la clásica («Otro: lo que escribiste» si es «otro»). */
export function modelBarLabel(model: ActiveModel): string {
  if (!model.key) return '';
  if (model.key === 'otro' && model.custom) {
    return `Otro: ${model.custom.length > 26 ? `${model.custom.slice(0, 25).trim()}…` : model.custom}`;
  }
  return modelInfo(model.key)?.bar ?? '';
}

/** Las 6 tarjetas para elegir, en el orden de la clásica. */
export const MODEL_CHOICES: readonly ClassicModel[] = PICKABLE_MODELS.map((id) => {
  const model = MODELS[id];
  if (!model) throw new Error(`Falta el modelo ${id} en los datos de la clásica`);
  return model;
});

/** Para «Infoproductos»: qué se parece más a lo tuyo. */
export const INFO_SUBS = [
  { id: '', name: 'Infoproducto', hint: 'Curso, ebook, plantillas, taller' },
  { id: 'crea', name: 'Creador de contenido', hint: 'Canal, newsletter, comunidad, podcast' },
] as const;

/** Para «Otro»: a qué modelo se parece (la clásica lo usa para sus cálculos). */
export const OTHER_BASES = [
  { id: 'auto', name: 'Detectar según mi idea' },
  { id: 'saas', name: 'Software / SaaS' },
  { id: 'trade', name: 'Trading e inversión' },
  { id: 'serv', name: 'Servicios y freelance' },
  { id: 'shop', name: 'Producto físico' },
  { id: 'info', name: 'Infoproductos y formación' },
  { id: 'crea', name: 'Creador de contenido' },
  { id: 'colab', name: 'Economía colaborativa' },
  { id: 'local', name: 'Negocio local' },
  { id: 'pers', name: 'Proyecto personal' },
] as const;

/** Qué tarjeta está elegida al abrir «Cambiar modelo» («crea» se ve como «Infoproductos» + creador). */
export function pickedCard(model: ActiveModel): { readonly id: PickableModel | ''; readonly sub: string } {
  if (model.key === 'crea') return { id: 'info', sub: 'crea' };
  const id = (PICKABLE_MODELS as readonly string[]).includes(model.key) ? (model.key as PickableModel) : '';
  return { id, sub: '' };
}
