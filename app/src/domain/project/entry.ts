/**
 * La pantalla de entrada «¿Cuál es tu idea?», igual que `LV.v3entrada` de la clásica:
 * guarda la idea, su primera frase y un nombre corto, deduce el modelo (o «Otro») y marca que ya
 * no hace falta la bienvenida. Todo en funciones puras: quien escribe es `src/state/project.ts`.
 */
import {
  FIRST_ENTRY_KEY,
  WELCOME_KEY,
  firstEntryRecord,
  withEntryIdea,
  withModel,
  withProfileSkipped,
  type PanelObject,
} from '../../classic/panel';
import { keywordModel, type PickableModel } from '../idea/businessModel';
import { entryModel, readIdea } from '../idea/readIdea';
import { clean } from '../idea/text';

export const IDEA_MAX = 600;
export const IDEA_MIN = 10;

export const IDEA_EXAMPLES = [
  'Clases de cocina online para estudiantes que viven solos',
  'Una app para que los vecinos alquilen huertos urbanos por meses',
  'Tienda online de ropa de segunda mano para niños',
] as const;

export const IDEA_TOO_SHORT =
  'Escribe tu idea en una frase corta (10 letras o más), o pulsa «Entrar sin idea».';

/** La idea limpia (espacios juntos, hasta 600 letras), o el aviso si es demasiado corta. */
export function checkIdea(
  raw: string,
): { readonly ok: true; readonly idea: string } | { readonly ok: false; readonly error: string } {
  const idea = clean(raw).slice(0, IDEA_MAX);
  return idea.length < IDEA_MIN ? { ok: false, error: IDEA_TOO_SHORT } : { ok: true, idea };
}

export interface EntryPlan {
  /** «» si entras sin idea. */
  readonly idea: string;
  readonly name: string;
  readonly model: PickableModel;
  /** El modelo salió de la idea (si no, queda «Otro»). */
  readonly deduced: boolean;
}

export function planEntry(idea: string): EntryPlan {
  if (!idea) return { idea: '', name: '', model: 'otro', deduced: false };
  const reading = readIdea(idea);
  const model = entryModel(reading, keywordModel(idea));
  return { idea, name: reading.name.v, model, deduced: model !== 'otro' };
}

/** Cómo queda `lv_panel_v1` después de entrar. */
export function entryPanel(panel: PanelObject, plan: EntryPlan, now: number): PanelObject {
  const withIdea = withEntryIdea(panel, { idea: plan.idea, name: plan.name });
  const skipped = withProfileSkipped(withIdea, now);
  return { ...withModel(skipped, { id: plan.model }, now), view: 'hub' };
}

/** Las otras dos claves que escribe la entrada de la clásica. */
export function entryExtras(plan: EntryPlan, now: Date): Readonly<Record<string, string>> {
  return { [FIRST_ENTRY_KEY]: firstEntryRecord(plan.deduced, now), [WELCOME_KEY]: '1' };
}
