/**
 * El centro de control de Tu proyecto, como el «hub» de la clásica (`LV.hub`): los 6 apartados en orden,
 * el estado de cada uno, cuánto llevas y qué te recomienda Astro hacer ahora.
 */
import { hasIdea, modelKey, type PanelObject } from '../../classic/panel';
import { effectivePanel, flagAt, recordAt, textAt } from '../../classic/state';
import type { IconName } from '../../ui/Icon';
import { routeInfo, type RouteInfo } from '../route/profile';
import { isStepDone } from '../route/route';
import { modelInfo } from './model';
import { projectProgress, type ProjectProgress } from './progress';

export type HubModuleId = 'eco' | 'est' | 'gen' | 'val' | 'lan' | 'pan';
/** Apartado de la clásica que abre cada módulo. */
export type HubTarget = 'compite' | 'genera' | 'valida' | 'lanza' | 'panel';
/** `ok`: hecho; `acc`: en marcha o toca ya; `''`: sin empezar. */
export type HubTone = 'ok' | 'acc' | '';

export interface HubModule {
  readonly id: HubModuleId;
  readonly to: HubTarget;
  readonly title: string;
  /** Nombre corto («Competencia»…). */
  readonly short: string;
  /** Paso 1 a 5 (0: «Siempre a mano»). */
  readonly step: number;
  readonly description: string;
  /** «Consigues: …». */
  readonly get: string;
  readonly icon: IconName;
}

export const HUB_MODULES: readonly HubModule[] = [
  {
    id: 'eco',
    to: 'compite',
    title: 'Análisis de competencia',
    short: 'Competencia',
    step: 1,
    description: 'Tamaño del mercado, rivales y el hueco que puedes ocupar.',
    get: 'Viabilidad /100 y rivales reales',
    icon: 'compare',
  },
  {
    id: 'est',
    to: 'compite',
    title: 'Estrategia de precios y target',
    short: 'Precios y target',
    step: 2,
    description: 'Cuánto cobrar y a quién. Y cuántos clientes necesitas para cubrir costes.',
    get: 'Tu precio y cuántos clientes necesitas',
    icon: 'euro',
  },
  {
    id: 'gen',
    to: 'genera',
    title: 'Generador de landings',
    short: 'Landings',
    step: 3,
    description: 'Tu página de captación, con vista previa en directo y hecha para tu modelo.',
    get: 'Una landing lista para captar',
    icon: 'pen',
  },
  {
    id: 'val',
    to: 'valida',
    title: 'Validación de demanda',
    short: 'Validación',
    step: 4,
    description: 'Publica la landing y una encuesta. Mide si hay interés real antes de gastar.',
    get: 'Saber si hay demanda real',
    icon: 'valida',
  },
  {
    id: 'lan',
    to: 'lanza',
    title: 'Trámites y lanzamiento',
    short: 'Trámites',
    step: 5,
    description: 'Trámites, costes y plazos para arrancar con todo en orden.',
    get: 'Tu ruta legal con costes y plazos',
    icon: 'lanza',
  },
  {
    id: 'pan',
    to: 'panel',
    title: 'Panel y decisión Go / No-Go',
    short: 'el Panel',
    step: 0,
    description: 'Tu progreso, tus métricas y el veredicto: ¿merece la pena seguir?',
    get: 'La decisión: seguir, ajustar o parar',
    icon: 'trend',
  },
];

const moduleById = (id: HubModuleId): HubModule => {
  const found = HUB_MODULES.find((m) => m.id === id);
  if (!found) throw new Error(`Módulo desconocido: ${id}`);
  return found;
};

/** «En tu modelo: …» del análisis de competencia, según el modelo. */
const ECO_NOTES: Readonly<Record<string, string>> = {
  saas: 'En tu modelo: otras herramientas de software de tu nicho.',
  trade: 'En tu modelo: comunidades, canales de señales y formación.',
  serv: 'En tu modelo: freelances y agencias de tu nicho.',
  shop: 'En tu modelo: tiendas y marcas del mismo producto.',
  info: 'En tu modelo: cursos, comunidades y creadores de tu tema.',
  otro: 'Detecto tu modelo a partir de la idea que cuentes.',
};

/** Consejo para empezar según el modelo, si no hay idea ni ruta. */
const MODEL_ADVICE: Readonly<Record<string, string>> = {
  saas: 'En software mandan el precio por plan y la baja mensual. Empieza viendo qué hacen los rivales.',
  trade:
    'En finanzas pesa la confianza. Mira qué ofrece el resto y dónde queda hueco, sin prometer rentabilidades.',
  serv: 'Tus horas son tu límite. Mira cuánto cobran en tu nicho y a quién vendes.',
  shop: 'El margen por pedido lo decide todo. Compara precios y rivales antes de comprar stock.',
  info: 'Se produce una vez y se vende muchas. Mira qué cobran los cursos y comunidades de tu tema.',
  otro: 'Cuéntame tu idea y detecto el modelo al que más se parece.',
};

/** Qué módulo lleva cada paso de la ruta (`H` de `LV.rt`). */
const ROUTE_HUB: Readonly<Record<string, HubModuleId>> = {
  compete: 'eco',
  income: 'est',
  price: 'est',
  land: 'gen',
  survey: 'val',
  traffic: 'val',
  measure: 'val',
  presell: 'val',
  talk: 'val',
  decide: 'pan',
  legal: 'lan',
  idea: 'eco',
};

const lowerFirst = (text: string): string => text.charAt(0).toLowerCase() + text.slice(1);

/** Lo que el centro de control necesita de tus datos, calculado una vez. */
interface HubFacts {
  readonly full: PanelObject;
  readonly ran: boolean;
  readonly priced: boolean;
  readonly idea: boolean;
  readonly progress: ProjectProgress;
}

function facts(panel: PanelObject | null): HubFacts {
  const full = effectivePanel(panel);
  return {
    full,
    ran: Boolean(recordAt(full, 'compite')['ran']),
    priced: flagAt(recordAt(full, 'est'), 'touched'),
    idea: hasIdea(full),
    progress: projectProgress(panel),
  };
}

export interface HubCard extends HubModule {
  readonly tone: HubTone;
  readonly status: string;
  /** «En tu modelo: …» (vacío si no aplica). */
  readonly note: string;
  /** Avance de 0 a 100 (la barrita de la tarjeta). */
  readonly percent: number;
}

function status(id: HubModuleId, f: HubFacts): readonly [HubTone, string] {
  const genera = recordAt(f.full, 'genera');
  const pct = (value: number): readonly [HubTone, string] =>
    value >= 100 ? ['ok', 'Completado'] : value > 0 ? ['acc', `${String(value)} %`] : ['', 'Sin empezar'];
  switch (id) {
    case 'eco':
      return f.ran ? ['ok', 'Informe listo'] : f.idea ? ['acc', 'Listo para analizar'] : ['', 'Sin empezar'];
    case 'est':
      return f.priced ? ['ok', 'Probado'] : f.ran ? ['acc', 'Por probar'] : ['', 'Tras el análisis'];
    case 'gen':
      return genera['pub']
        ? ['ok', 'Publicada']
        : flagAt(genera, 'visited') || flagAt(genera, 'tweaked')
          ? ['acc', 'En marcha']
          : ['', 'Sin empezar'];
    case 'val':
      return pct(f.progress.valida);
    case 'lan':
      return pct(f.progress.lanza);
    case 'pan':
      return f.idea ? ['acc', `${String(f.progress.total)} %`] : ['', 'Sin datos'];
  }
}

function percent(id: HubModuleId, f: HubFacts): number {
  const genera = recordAt(f.full, 'genera');
  const value =
    id === 'eco'
      ? f.ran
        ? 100
        : f.idea
          ? 15
          : 0
      : id === 'est'
        ? f.priced
          ? 100
          : f.ran
            ? 30
            : 0
        : id === 'gen'
          ? genera['pub']
            ? 100
            : flagAt(genera, 'visited') || flagAt(genera, 'tweaked')
              ? 60
              : 0
          : id === 'val'
            ? f.progress.valida
            : id === 'lan'
              ? f.progress.lanza
              : f.progress.total;
  return Math.max(0, Math.min(100, Math.round(value)));
}

function note(id: HubModuleId, full: PanelObject): string {
  const key = modelKey(full);
  const model = modelInfo(key);
  if (id === 'eco') return ECO_NOTES[model?.id ?? ''] ?? '';
  if (id === 'est') return model?.adapts[2] ? `En tu modelo: ${lowerFirst(model.adapts[2])}` : '';
  if (id === 'val') return model?.adapts[1] ? `En tu modelo: ${lowerFirst(model.adapts[1])}` : '';
  if (id === 'lan') return model?.legalStep ? `En tu modelo: ${lowerFirst(model.legalStep[1])}.` : '';
  return '';
}

/** Las 6 tarjetas con su estado. */
export function hubCards(panel: PanelObject | null): readonly HubCard[] {
  const f = facts(panel);
  return HUB_MODULES.map((module) => {
    const [tone, text] = status(module.id, f);
    return { ...module, tone, status: text, note: note(module.id, f.full), percent: percent(module.id, f) };
  });
}

/** De dónde sale la recomendación: tu ruta, cómo vas, lo que cuenta tu idea o tu modelo. */
export type HubSource = 'ruta' | 'estado' | 'idea' | 'modelo';

export interface HubSuggestion {
  readonly id: HubModuleId;
  readonly to: HubTarget;
  readonly title: string;
  readonly short: string;
  readonly why: string;
  readonly source: HubSource;
  readonly icon: IconName;
  /** Paso de la ruta del que sale (si sale de la ruta). */
  readonly step?: string;
}

const suggest = (id: HubModuleId, why: string, source: HubSource, step?: string): HubSuggestion => {
  const m = moduleById(id);
  return {
    id,
    to: m.to,
    title: m.title,
    short: m.short,
    why,
    source,
    icon: m.icon,
    ...(step === undefined ? {} : { step }),
  };
};

/** Sin tildes, en minúsculas y con espacios simples (para buscar palabras). */
const normalize = (text: string): string =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

const shortText = (text: string, max: number): string => {
  const clean = text.replace(/\s+/g, ' ').trim();
  return clean.length > max ? `${clean.slice(0, max - 1).replace(/\s+\S*$/, '')}…` : clean;
};

/** El paso de tu ruta que lleva a un módulo (`LV.rt.hubStep()`). */
function routeHubStep(info: RouteInfo | null) {
  if (!info || info.finished) return null;
  const candidates = [
    ...info.week.steps.filter((step) => !isStepDone(step.id, info.done, info.auto)),
    ...info.pending,
  ];
  const step = candidates.find((s) => ROUTE_HUB[s.id]);
  const hub = step ? ROUTE_HUB[step.id] : undefined;
  return step && hub ? { hub, step } : null;
}

/**
 * Qué te recomienda Astro ahora (`LV.hub.recommend()`), por este orden:
 * 1) el siguiente paso de tu ruta; 2) cómo vas (análisis, precio, landing, validación, trámites);
 * 3) lo que dice tu idea; 4) tu modelo.
 * `agentIdeaText`: la idea que le contaste a Astro en el chat de la clásica.
 */
export function hubSuggestion(panel: PanelObject | null, agentIdeaText = ''): HubSuggestion {
  const f = facts(panel);
  const fromRoute = routeHubStep(routeInfo(panel, agentIdeaText !== ''));
  if (fromRoute) {
    const { step } = fromRoute;
    return suggest(
      fromRoute.hub,
      step.t.replace(/[.:;]?$/, '.') + (step.why ? ` ${step.why}` : ''),
      'ruta',
      step.id,
    );
  }
  if (f.ran) {
    if (!f.priced) {
      return suggest(
        'est',
        'Ya tienes tu análisis. Ahora prueba tu precio y tu público y mira cuántos clientes necesitas.',
        'estado',
      );
    }
    if (!recordAt(f.full, 'genera')['pub']) {
      return suggest(
        'gen',
        'Con precio y público claros, crea tu landing y publícala para medir interés.',
        'estado',
      );
    }
    if (f.progress.valida < 100) {
      return suggest(
        'val',
        'Tu landing ya está en marcha. Anota visitas, registros y encuestas para ver si hay demanda.',
        'estado',
      );
    }
    return textAt(recordAt(f.full, 'lanza'), 'biz')
      ? suggest('pan', 'Revisa tu progreso y la decisión Go / No-Go con lo que has anotado.', 'estado')
      : suggest('lan', 'Ya mides demanda. Ordena trámites, costes y plazos para arrancar.', 'estado');
  }
  const brief = textAt(recordAt(recordAt(f.full, 'compite'), 'brief'), 'text').trim();
  const idea = recordAt(f.full, 'idea');
  const told = agentIdeaText || (brief.length > 12 ? brief : '');
  const text =
    told.trim() || (f.idea ? `${textAt(idea, 'name').trim()}. ${textAt(idea, 'pitch').trim()}` : '');
  const words = normalize(`${text} ${textAt(recordAt(f.full, 'mdl'), 'custom')}`);
  const quoted = text ? `«${shortText(text, 64)}»` : '';
  if (words) {
    if (
      /\b(landing|pagina de ventas|pagina de captacion|mi pagina|sitio web|crear (una )?web)\b/.test(words)
    ) {
      return suggest(
        'gen',
        `Me hablas de tu página (${quoted}): en el generador la escribes y la ves en directo.`,
        'idea',
      );
    }
    if (
      /(tramites|papeleo|darme de alta|constituir|sociedad limitada|gestoria|licencia|cnmv|rgpd)/.test(words)
    ) {
      return suggest(
        'lan',
        `Mencionas trámites o papeleo (${quoted}): en Lanza tienes la ruta con costes y plazos.`,
        'idea',
      );
    }
    if (
      /(validar|validacion|encuesta|lista de espera|preventa|pre-venta|comprobar (la )?demanda|hay demanda)/.test(
        words,
      )
    ) {
      return suggest(
        'val',
        `Quieres comprobar si hay demanda (${quoted}): Valida mide visitas, registros y encuestas.`,
        'idea',
      );
    }
    const aboutPrice =
      /(precio|cobrar|cobraria|tarifa|cuota|suscripcion|margen|cliente ideal|publico|target)/.test(words);
    return suggest(
      'eco',
      `${quoted}: ${
        aboutPrice
          ? 'el análisis también calcula tu rango de precio, tu público y cuántos clientes necesitas.'
          : 'empieza viendo el mercado, los rivales y los huecos; de ahí salen también tu precio y tu público.'
      }`,
      'idea',
    );
  }
  return suggest(
    'eco',
    MODEL_ADVICE[modelKey(f.full)] ?? 'Es el primer paso de la ruta: mercado, rivales y huecos para tu idea.',
    'modelo',
  );
}
