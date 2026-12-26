/**
 * Astro como mentor del proyecto entero (fuera de los apartados de Compite). Responde con reglas y con
 * tus datos guardados: si algo no lo sabe, lo dice.
 */
import type { PanelObject } from '../../classic/panel';
import { areasLine, summaryLine } from '../project/competitionLine';
import {
  demandLine,
  demandResults,
  journey,
  nextStep,
  zones,
  type Destination,
  type ToolId,
} from '../project/journey';
import { ORION, TASKS } from '../project/places';
import { formatHours, routeInfo } from '../route/profile';

export interface MentorAnswer {
  readonly text: string;
  readonly go?: { readonly label: string; readonly to: Destination };
}

export interface MentorContext {
  readonly panel: PanelObject | null;
  readonly agentIdeaText: string;
}

export const MENTOR_QUESTIONS = [
  '¿Qué hago ahora?',
  '¿Cómo voy?',
  '¿Qué me falta?',
  '¿Qué toca esta semana?',
] as const;

export const MENTOR_UNKNOWN =
  'Eso aún no lo sé. Hoy respondo con reglas y con lo que has guardado; todavía no soy una IA. Prueba con una de las preguntas de abajo.';

const PRICE: Destination = { route: { kind: 'tab', tab: 'ruta', sub: 'precio' } };

const fold = (value: string): string =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

interface Rule {
  readonly words: RegExp;
  answer(context: MentorContext): MentorAnswer;
}

const tool = (id: ToolId, text: string): Rule['answer'] => {
  return ({ panel, agentIdeaText }) => {
    const found = journey(panel, agentIdeaText).find((t) => t.id === id);
    if (!found) return { text };
    return { text: `${text} Ahora: ${found.status}.`, go: { label: `Ir a ${found.name}`, to: found.to } };
  };
};

/** En orden: la primera que encaja, responde. */
const RULES: readonly Rule[] = [
  {
    // Lo de invertir es de Orión, que tiene sus propias protecciones: aquí no se contesta.
    words: /\b(invertir|inversion(es)?|bolsa|cripto\w*|bitcoin|trading|etfs?|fondos?|acciones de)\b/,
    answer: () => ({
      text: 'De inversión y trading se ocupa Orión: enseña con ejemplos y no te dice qué comprar ni vender.',
      go: { label: 'Ir a Orión', to: ORION },
    }),
  },
  {
    words: /semana|tareas?|tiempo|horas/,
    answer: ({ panel, agentIdeaText }) => {
      const info = routeInfo(panel, agentIdeaText !== '');
      if (!info)
        return {
          text: 'Aún no sé cuánto tiempo tienes. Cuéntame tu situación y te divido el proyecto en tareas.',
          go: { label: 'Preparar mis tareas', to: TASKS },
        };
      const steps = info.rows.length ? info.rows : info.next.slice(0, 2);
      if (info.finished || !steps.length)
        return { text: 'Has terminado todas tus tareas.', go: { label: 'Ver mis tareas', to: TASKS } };
      return {
        text: `Esta semana: ${steps.map((s) => `${s.t} (${formatHours(s.h)})`).join('; ')}.`,
        go: { label: 'Ver mis tareas', to: TASKS },
      };
    },
  },
  {
    words: /como (voy|vamos)|progreso|avance|resumen/,
    answer: ({ panel, agentIdeaText }) => ({
      text: `Así vas: ${journey(panel, agentIdeaText)
        .map((t) => `${t.name}, ${t.status.charAt(0).toLowerCase()}${t.status.slice(1)}`)
        .join('; ')}.`,
      go: { label: 'Ver mi ruta', to: { route: { kind: 'tab', tab: 'ruta' } } },
    }),
  },
  {
    words: /falta|pendiente/,
    answer: ({ panel, agentIdeaText }) => {
      const todo = zones(panel, agentIdeaText !== '').filter((z) => z.pending);
      return {
        text: todo.length
          ? `Tienes pendiente: ${todo.map((z) => z.name).join(', ')}.`
          : 'Los cuatro apartados de tu proyecto ya tienen datos.',
      };
    },
  },
  {
    words: /precio|cobr(o|ar)|tarifa/,
    answer: () => ({
      text: 'El precio lo decides tú. Que cubra lo que te cuesta cada venta y míralo al lado de tus rivales.',
      go: { label: 'Ir a Precio', to: PRICE },
    }),
  },
  {
    words: /compet|rival/,
    answer: (context) => {
      const known = [summaryLine(context.panel), areasLine(context.panel)].filter(Boolean).join('. ');
      return tool('compite', known ? `${known}.` : 'Aún no has mirado contra quién compites.')(context);
    },
  },
  {
    words: /encuesta|landing|pagina/,
    answer: tool('genera', 'En Genera creas tu landing y tu encuesta para medir interés sin gastar.'),
  },
  {
    words: /valid|demanda|lo quiere|clientes/,
    answer: (context) => {
      const results = demandResults(context.panel);
      return tool(
        'valida',
        results
          ? `Has medido ${demandLine(results)}.`
          : 'Aún no has medido si alguien lo quiere: enséñalo a gente de tu público y apunta cuántos se interesan.',
      )(context);
    },
  },
  {
    words: /decid|decision|seguir|parar|dejarlo/,
    answer: tool(
      'decision',
      'Decide con tres datos: tu competencia, tu precio y la demanda que hayas medido.',
    ),
  },
  {
    words: /tramite|autonomo|sociedad|\bsl\b|legal|lanz/,
    answer: tool(
      'lanza',
      'En Lanza tienes los trámites con costes y plazos orientativos. No es asesoramiento legal: confírmalo con una gestoría.',
    ),
  },
  {
    words: /que (hago|hacer)|siguiente|ahora|empiez|empezar|ayud/,
    answer: ({ panel, agentIdeaText }) => {
      const step = nextStep(panel, agentIdeaText);
      return {
        text: `${step.title.replace(/[.:]?$/, '.')} ${step.why}`.trim(),
        go: { label: step.button, to: step.to },
      };
    },
  },
];

export function mentorAnswer(text: string, context: MentorContext): MentorAnswer {
  const words = fold(text);
  return RULES.find((r) => r.words.test(words))?.answer(context) ?? { text: MENTOR_UNKNOWN };
}
