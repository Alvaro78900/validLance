/**
 * El ÚNICO punto de conexión de Astro dentro del análisis de competencia. Hoy responde con reglas
 * fijas (y lo dice en pantalla). El día que haya IA propia, se cambia `astro` por otra implementación
 * de `AstroBrain` y no hay que tocar nada más.
 */
import type { PanelObject } from '../../classic/panel';
import { competitorsAction, MIN_RIVALS } from '../compite/competitors';
import { MAX_SHEET, myRivals, RIVAL_TYPES } from '../compite/myRivals';
import { precioAction, salesAnswer } from '../compite/precio';
import { INTERVIEW_QUESTIONS, publicoAction } from '../compite/publico';
import type { SectionId } from '../compite/sectionIds';
import { sectionDef, sectionStatus } from '../compite/sections';

export interface AstroQuestion {
  readonly section: SectionId;
  readonly text: string;
  readonly panel: PanelObject | null;
}

export interface AstroAnswer {
  readonly text: string;
  readonly source: 'reglas' | 'ia';
  /** Ofrecer «Llévame ahí» (la acción del apartado). */
  readonly go?: true;
}

export interface AstroBrain {
  ask(question: AstroQuestion): Promise<AstroAnswer>;
}

/** Preguntas que se ofrecen con un toque en cada apartado. */
const SUGGESTED: Partial<Record<SectionId, readonly string[]>> = {
  competidores: [
    '¿Qué hago ahora?',
    '¿Qué es un competidor indirecto?',
    '¿Cuántos apunto?',
    '¿Dónde miro el tamaño?',
  ],
  publico: ['¿Qué hago ahora?', '¿Cómo elijo mi público?', '¿Qué les pregunto?', '¿Qué me falta?'],
  precio: ['¿Qué hago ahora?', '¿Cómo pongo el precio?', '¿Cuántas ventas necesito?', '¿Qué me falta?'],
  estrategia: ['¿Qué hago ahora?', '¿Qué es un DAFO?', '¿Cómo elijo mis 3 acciones?', '¿Qué me falta?'],
};

export function suggestedQuestions(section: SectionId): readonly string[] {
  return SUGGESTED[section] ?? ['¿Qué hago ahora?', '¿Qué es esto?', '¿Qué me falta?'];
}

export const UNKNOWN =
  'Eso aún no lo sé. Hoy respondo con reglas sencillas, no soy una IA. Prueba con una de las preguntas de arriba.';

const fold = (value: string): string =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

const help = (id: (typeof RIVAL_TYPES)[number]['id']): string =>
  RIVAL_TYPES.find((t) => t.id === id)?.help ?? '';

const WHERE: Readonly<Record<SectionId, string>> = {
  competidores: 'Busca en Google, en Google Maps y en las tiendas de apps lo que buscaría tu cliente.',
  mercado:
    'En el INE y en los informes del sector. La herramienta «Mercado y captación» enseña las cifras con su fuente.',
  publico: 'En las reseñas de tus rivales y preguntando a 5 posibles clientes.',
  precio: 'En las webs de tus rivales o pidiéndoles presupuesto.',
  producto: 'En sus webs, probando su servicio si puedes y en sus reseñas.',
  marketing: 'En sus redes y en las bibliotecas de anuncios de Meta y Google.',
  web: 'Busca en Google lo que escribiría tu cliente y mira quién sale primero.',
  opiniones: 'En Google Maps, en las tiendas de apps y en webs de opiniones.',
  estrategia: 'Sale de los demás apartados: rellénalos y toca una caja del diagnóstico.',
};

interface Rule {
  readonly words: RegExp;
  readonly sections?: readonly SectionId[];
  answer(q: AstroQuestion): Omit<AstroAnswer, 'source'>;
}

/** En orden: la primera que encaja, responde. */
const RULES: readonly Rule[] = [
  {
    words: /dafo|foda/,
    answer: () => ({
      text: 'Es una foto en 4 cajas: fortalezas y debilidades (lo tuyo) y oportunidades y amenazas (lo de fuera). Toca una caja para ver sus puntos.',
    }),
  },
  {
    words: /\bcame\b/,
    answer: () => ({
      text: 'Qué hacer con cada caja: Corregir debilidades, Afrontar amenazas, Mantener fortalezas y Explotar oportunidades.',
    }),
  },
  {
    words: /(elijo|elegir|escojo|escoger|priori).*accion|3 acciones|tres acciones/,
    sections: ['estrategia'],
    answer: () => ({
      text: 'Elige las que acercan tu primera venta, cuestan poco y puedes empezar esta semana. Si dudas, empieza por explotar una queja que se repita.',
    }),
  },
  {
    words: /compar(a|o|en)|argument|que (les )?digo/,
    sections: ['estrategia'],
    answer: () => ({
      text: 'Toca un rival en la comparativa: verás frases para decir y en qué te gana. Di solo lo que sea verdad.',
    }),
  },
  {
    words: /indirect/,
    answer: () => ({ text: `Indirecto: ${help('indirect')}` }),
  },
  {
    words: /sustitut/,
    answer: () => ({ text: `Sustituto: ${help('substitute')}` }),
  },
  {
    words: /\bdirect/,
    answer: () => ({ text: `Directo: ${help('direct')}` }),
  },
  {
    words: /tamano|grande|pequen|emplead/,
    sections: ['competidores'],
    answer: () => ({
      text: 'Mira la página «equipo» o «sobre nosotros» de su web, o cuántas reseñas tiene. Pequeño: de 1 a 10 personas; mediano: hasta 100; grande: más.',
    }),
  },
  {
    words: /grupo/,
    sections: ['competidores'],
    answer: () => ({
      text: 'Un grupo son rivales con precio y tamaño parecidos, así que juegan a lo mismo. Donde hay muchos, cuesta más entrar; donde no hay nadie, mira si es porque no hay clientes.',
    }),
  },
  {
    words: /cuant/,
    sections: ['competidores'],
    answer: () => ({
      text: `Con ${String(MIN_RIVALS)} ya tienes una conclusión, con 5 una buena foto. El máximo son ${String(MAX_SHEET)}.`,
    }),
  },
  {
    words: /(elijo|elegir|escojo|escoger).*(publico|cliente)|a quien (le )?vendo/,
    sections: ['publico'],
    answer: () => ({
      text: 'Elige el grupo que más sufre el problema, puede pagar y sabes dónde encontrarlo. Si además pocos rivales van a por él, mejor. Compruébalo hablando con 5 personas.',
    }),
  },
  {
    words: /pregunt/,
    sections: ['publico'],
    answer: () => ({
      text: `Pregunta por lo que ya han hecho, no por tu idea: ${INTERVIEW_QUESTIONS.slice(0, 2).join(' ')} Las demás están en «Tu cliente», listas para copiar.`,
    }),
  },
  {
    words: /(pongo|poner|decido|calculo|elijo|elegir).*precio|cuanto cobr/,
    sections: ['precio'],
    answer: () => ({
      text: 'Primero que cubra lo que cuesta cada venta y tus gastos; luego míralo al lado de tus rivales. No hace falta ser el más barato: puedes dar más y cobrarlo.',
    }),
  },
  {
    words: /ventas|cubr|equilibrio|rentab|gano|ganar/,
    sections: ['precio'],
    answer: ({ panel }) => ({ text: salesAnswer(panel) }),
  },
  {
    words: /que (hago|hacer)|siguiente|ahora|empiez|ayud/,
    answer: ({ section, panel }) => {
      if (section === 'competidores') {
        const action = competitorsAction(myRivals(panel));
        return { text: `${action.label}.`, go: true };
      }
      if (section === 'publico') return { text: `${publicoAction(panel).label}.`, go: true };
      if (section === 'precio') return { text: `${precioAction(panel).label}.`, go: true };
      return {
        text: `${sectionStatus(section, panel).note} Pulsa el botón de «Qué hacer con esto».`,
        go: true,
      };
    },
  },
  {
    words: /falta|listo|conclusion/,
    answer: ({ section, panel }) => ({
      text: sectionStatus(section, panel).note || 'No falta nada: está listo.',
    }),
  },
  {
    words: /donde|como (lo )?(miro|busco|encuentro|se)/,
    answer: ({ section }) => ({ text: WHERE[section] }),
  },
  {
    words: /invent|fiable|verdad|de donde|real/,
    answer: () => ({
      text: 'Solo uso lo que escribes y datos con su fuente. Si no hay dato, pone «Sin dato» y cómo conseguirlo.',
    }),
  },
  {
    words: /que es|significa|para que|explica|no entiendo/,
    answer: ({ section }) => ({ text: sectionDef(section).what }),
  },
];

export const rulesBrain: AstroBrain = {
  ask(question) {
    const text = fold(question.text);
    const rule = RULES.find(
      (r) => r.words.test(text) && (!r.sections || r.sections.includes(question.section)),
    );
    const answer = rule ? rule.answer(question) : { text: UNKNOWN };
    return Promise.resolve({ ...answer, source: 'reglas' as const });
  },
};

/** El Astro que usa la app. Aquí (y solo aquí) se conectará la IA propia. */
export const astro: AstroBrain = rulesBrain;
