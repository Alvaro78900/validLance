/**
 * La primera vez: las preguntas de Astro, sus opciones y cómo queda tu proyecto con lo que contestas.
 * Las opciones y los campos son los de la clásica (`LV.v3hello`), así que las dos versiones leen lo mismo.
 */
import {
  FIRST_ENTRY_KEY,
  WELCOME_KEY,
  withEntryIdea,
  withModel,
  withProfileSkipped,
  type PanelObject,
} from '../../classic/panel';
import type { PickableModel } from '../idea/businessModel';
import { readProfile, routeInfo, withProfile } from '../route/profile';
import { ROUTE_OPTIONS } from '../route/route';
import { planEntry } from './entry';
import { MODEL_CHOICES, modelInfo } from './model';
import { QUESTIONS, type QuestionId } from './questions';

export { QUESTIONS, type QuestionId };

/** Texto: contestada · `null`: saltada · sin valor: todavía no se ha preguntado. */
export type Answers = Readonly<Partial<Record<QuestionId, string | null>>> & {
  /** Con «Otro», cómo lo llamas tú. */
  readonly otro?: string;
};

export interface Option {
  readonly id: string;
  readonly label: string;
  readonly hint?: string;
  readonly icon?: string;
}

const fromProfile = (key: 'hours' | 'cap'): Option[] =>
  ROUTE_OPTIONS[key].map((o) => ({ id: String(o.id), label: o.l }));

export const NO_MODEL = 'nose';

/** Las opciones de cada pregunta (la idea se escribe). */
export const OPTIONS: Readonly<Record<Exclude<QuestionId, 'idea'>, readonly Option[]>> = {
  experiencia: [
    { id: 'nunca', label: 'Nunca' },
    { id: 'dejado', label: 'Lo intenté y lo dejé' },
    { id: 'pequeno', label: 'Tengo un negocio pequeño' },
    { id: 'varios', label: 'Ya he montado varios' },
  ],
  negocio: [
    ...MODEL_CHOICES.map((m) => ({ id: m.id, label: m.bar, icon: m.icon })),
    { id: NO_MODEL, label: 'Aún no lo sé' },
  ],
  tiempo: fromProfile('hours'),
  presupuesto: fromProfile('cap'),
  objetivo: [
    { id: 'demanda', label: 'Comprobar si hay demanda' },
    { id: 'clientes', label: 'Conseguir mis primeros clientes' },
    { id: 'competencia', label: 'Entender a mi competencia' },
    { id: 'nose', label: 'Aún no lo sé' },
  ],
};

export const QUESTION_TEXT: Readonly<Record<QuestionId, { readonly ask: string; readonly name: string }>> = {
  experiencia: { ask: '¿Has emprendido alguna vez?', name: 'Experiencia' },
  negocio: { ask: '¿Qué tipo de negocio tienes en mente?', name: 'Negocio' },
  idea: { ask: '¿Cuál es tu idea?', name: 'Idea' },
  tiempo: { ask: '¿Cuánto tiempo tienes a la semana?', name: 'Tiempo' },
  presupuesto: { ask: '¿Con qué presupuesto empiezas?', name: 'Presupuesto' },
  objetivo: { ask: '¿Qué quieres conseguir primero?', name: 'Objetivo' },
};

/** Cada estrella de «tu perfil»: encendida si has contestado. */
export const answeredList = (answers: Answers): boolean[] => QUESTIONS.map((q) => Boolean(answers[q]));

interface FirstPlan {
  readonly model: PickableModel;
  /** De dónde sale el modelo: lo elegiste, salió de tu idea o no se sabe (queda «Otro»). */
  readonly source: 'elegido' | 'deducido' | 'nose';
  readonly name: string;
  readonly idea: string;
}

export function planFirst(answers: Answers): FirstPlan {
  const entry = planEntry(answers.idea ?? '');
  const { idea, name } = entry;
  const picked = MODEL_CHOICES.find((m) => m.id === answers.negocio);
  if (picked) return { idea, name, model: picked.id as PickableModel, source: 'elegido' };
  return { idea, name, model: entry.model, source: entry.deduced ? 'deducido' : 'nose' };
}

/** Cómo queda `lv_panel_v1`. Lo que no has contestado se queda como estaba. */
export function firstPanel(
  panel: PanelObject,
  answers: Answers,
  now: number,
  agentIdea = false,
): PanelObject {
  const plan = planFirst(answers);
  const custom = plan.source === 'elegido' && plan.model === 'otro' ? (answers.otro ?? '') : '';
  const next = withModel(withEntryIdea(panel, plan), { id: plan.model, custom }, now);
  const { experiencia, tiempo, presupuesto, objetivo } = answers;
  if (!experiencia && !tiempo && !presupuesto && !objetivo)
    return { ...withProfileSkipped(next, now), view: 'hub' };
  const profile = readProfile(next);
  const others = profile.res.filter((id) => id !== 'nov' && id !== 'exp');
  const patch = {
    ...(experiencia ? { res: [experiencia === 'nunca' ? 'nov' : 'exp', ...others] } : {}),
    ...(tiempo ? { hours: tiempo } : {}),
    ...(presupuesto ? { cap: presupuesto } : {}),
    ...(objetivo === 'demanda' && !profile.goal ? { goal: 'validar' } : {}),
  };
  return { ...withProfile(next, patch, { now, finish: true, agentIdea }), view: 'hub' };
}

/** Las otras dos claves que escribe la clásica al terminar sus preguntas. */
export function firstExtras(answers: Answers, now: Date): Readonly<Record<string, string>> {
  return {
    [FIRST_ENTRY_KEY]: JSON.stringify({
      v: 1,
      estado: 'hecho',
      exp: answers.experiencia ?? null,
      primero: answers.objetivo ?? null,
      modelo: planFirst(answers).source,
      fecha: now.toISOString(),
    }),
    [WELCOME_KEY]: '1',
  };
}

export interface ProcessStep {
  readonly text: string;
  /** Las respuestas que usa este paso: son las estrellas que Astro recoge. */
  readonly uses: readonly QuestionId[];
}

const listText = (items: readonly string[]): string =>
  items.length < 2 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} y ${items.at(-1) ?? ''}`;

/** Lo que se ha hecho de verdad al guardar, para contarlo. `panel`: cómo ha quedado tu proyecto. */
export function processSteps(answers: Answers, panel: PanelObject, agentIdea = false): ProcessStep[] {
  const plan = planFirst(answers);
  const missing = QUESTIONS.filter((q) => !answers[q]);
  const model = modelInfo(plan.model)?.bar ?? '';
  const tasks = routeInfo(panel, agentIdea)?.route.steps.length ?? 0;
  const steps: ProcessStep[] = [
    {
      text: `Leo tus respuestas: ${String(QUESTIONS.length - missing.length)} de ${String(QUESTIONS.length)}`,
      uses: ['experiencia'],
    },
  ];
  if (missing.length)
    steps.push({
      text: `Sin contestar: ${listText(missing.map((q) => QUESTION_TEXT[q].name.toLowerCase()))}`,
      uses: [],
    });
  steps.push({
    text:
      plan.source === 'elegido'
        ? `Guardo tu negocio: ${model}`
        : plan.source === 'deducido'
          ? `Por tu idea, lo guardo como ${model}`
          : `Negocio sin decidir: lo dejo en ${model}`,
    uses: ['negocio'],
  });
  if (plan.idea) steps.push({ text: `Guardo tu idea${plan.name ? `: ${plan.name}` : ''}`, uses: ['idea'] });
  if (tasks)
    steps.push({ text: `Preparo tus tareas: ${String(tasks)}`, uses: ['tiempo', 'presupuesto', 'objetivo'] });
  steps.push({ text: 'Tu proyecto está listo', uses: [...QUESTIONS] });
  return steps;
}
