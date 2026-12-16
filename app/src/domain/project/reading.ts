/**
 * La lectura de tu idea tal como está guardada (el texto de «¿Cuál es tu idea?», que la clásica guarda
 * en `compite.brief.text`), con el presupuesto de tu perfil si se lo contaste a Astro.
 */
import { isRecord, type PanelObject } from '../../classic/panel';
import { readIdea, type IdeaReading } from '../idea/readIdea';

/** Presupuesto en euros de cada respuesta del perfil (`LV.route.capEur` de la clásica). */
export const CAP_EUR: Readonly<Record<string, number>> = { c0: 0, c1: 300, c2: 1500, c3: 5000 };

function section(value: unknown): Readonly<Record<string, unknown>> {
  return isRecord(value) ? value : {};
}

export function ideaText(panel: PanelObject | null): string {
  const text = section(section(panel?.['compite'])['brief'])['text'];
  return typeof text === 'string' ? text.trim() : '';
}

export function profileBudget(panel: PanelObject | null): number | null {
  const cap = section(panel?.['me'])['cap'];
  return typeof cap === 'string' && cap in CAP_EUR ? (CAP_EUR[cap] ?? null) : null;
}

/** `null` si aún no has escrito tu idea. */
export function readProjectIdea(panel: PanelObject | null): IdeaReading | null {
  const text = ideaText(panel);
  if (!text) return null;
  const reading = readIdea(text, { profileBudget: profileBudget(panel) });
  return reading.empty ? null : reading;
}
