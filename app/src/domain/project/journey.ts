/**
 * La ruta de tu proyecto: las 5 herramientas en orden, las 4 zonas de Tu proyecto y tu siguiente paso.
 * Todo sale de lo que ya tienes guardado; si no hay datos, lo dice («Pendiente») y no se inventa nada.
 */
import type { Route } from '../../app/router';
import type { PanelObject } from '../../classic/panel';
import { effectivePanel, flagAt, numberAt, recordAt } from '../../classic/state';
import type { IconName } from '../../ui/Icon';
import { myRivals } from '../compite/myRivals';
import { SECTIONS, sectionStatus } from '../compite/sections';
import { readProfile, routeInfo } from '../route/profile';
import { hubCards, hubSuggestion, type HubModuleId } from './hub';

export type ToolId = 'compite' | 'valida' | 'decision' | 'genera' | 'lanza';

/** A dónde lleva algo: una pantalla de aquí o un apartado que aún vive en la versión clásica. */
export type Destination = { readonly route: Route } | { readonly classic: string };

export interface Tool {
  readonly id: ToolId;
  readonly name: string;
  /** La pregunta que responde. */
  readonly question: string;
  readonly icon: IconName;
  readonly to: Destination;
  /** De 0 a 100. */
  readonly percent: number;
  readonly status: string;
  /** Es la que toca ahora. */
  readonly next: boolean;
}

const compite: Destination = { route: { kind: 'tab', tab: 'ruta', sub: 'compite' } };
const precio: Destination = { route: { kind: 'tab', tab: 'ruta', sub: 'precio' } };

const TOOLS: readonly Pick<Tool, 'id' | 'name' | 'question' | 'icon' | 'to'>[] = [
  { id: 'compite', name: 'Compite', question: '¿Contra quién compites?', icon: 'compare', to: compite },
  {
    id: 'valida',
    name: 'Valida',
    question: '¿Alguien lo quiere?',
    icon: 'valida',
    to: { classic: 'valida' },
  },
  {
    id: 'decision',
    name: 'Decisión',
    question: '¿Sigues, ajustas o paras?',
    icon: 'trend',
    to: { classic: 'panel' },
  },
  {
    id: 'genera',
    name: 'Genera',
    question: 'Crea tu landing y tu encuesta',
    icon: 'pen',
    to: { classic: 'genera' },
  },
  {
    id: 'lanza',
    name: 'Lanza',
    question: 'Trámites y puesta en marcha',
    icon: 'lanza',
    to: { classic: 'lanza' },
  },
];

/** Lo que mediste en Valida (las cifras que anotaste), o `null` si aún no hay nada. */
export interface DemandResults {
  readonly visits: number;
  readonly signups: number;
  readonly surveys: number;
}

export function demandResults(panel: PanelObject | null): DemandResults | null {
  const res = recordAt(recordAt(effectivePanel(panel), 'valida'), 'res');
  const out = { visits: numberAt(res, 'V'), signups: numberAt(res, 'R'), surveys: numberAt(res, 'E') };
  return out.visits || out.signups || out.surveys ? out : null;
}

const plural = (n: number, one: string, many: string): string => `${String(n)} ${n === 1 ? one : many}`;

export function demandLine(results: DemandResults): string {
  return results.visits
    ? `${plural(results.signups, 'registro', 'registros')} de ${plural(results.visits, 'visita', 'visitas')}`
    : plural(results.surveys || results.signups, 'respuesta', 'respuestas');
}

const analyzed = (panel: PanelObject | null): boolean =>
  Boolean(recordAt(effectivePanel(panel), 'compite')['ran']);
const priced = (panel: PanelObject | null): boolean =>
  flagAt(recordAt(effectivePanel(panel), 'est'), 'touched') ||
  sectionStatus('precio', panel).state === 'done';

function compiteProgress(panel: PanelObject | null): readonly [number, string] {
  const essentials = SECTIONS.filter((s) => s.essential);
  const ready = essentials.filter((s) => sectionStatus(s.id, panel).state === 'done').length;
  const percent = Math.round((((analyzed(panel) ? 1 : 0) + ready) / (essentials.length + 1)) * 100);
  if (percent === 100) return [100, 'Completado'];
  if (ready) return [percent, `${String(ready)} de ${String(essentials.length)} esenciales`];
  return percent ? [percent, 'Análisis hecho'] : [0, 'Sin empezar'];
}

/** Lo que hace falta para decidir con datos: competencia, precio y demanda medida. */
function decisionProgress(panel: PanelObject | null): readonly [number, string] {
  const have = [analyzed(panel), priced(panel), demandResults(panel) !== null].filter(Boolean).length;
  if (have === 3) return [100, 'Tienes los datos para decidir'];
  return [Math.round((have / 3) * 100), have ? `Tienes ${String(have)} de 3 datos` : 'Faltan datos'];
}

const HUB_TOOL: Readonly<Record<HubModuleId, ToolId>> = {
  eco: 'compite',
  est: 'compite',
  gen: 'genera',
  val: 'valida',
  lan: 'lanza',
  pan: 'decision',
};

export function journey(panel: PanelObject | null, agentIdeaText = ''): readonly Tool[] {
  const cards = hubCards(panel);
  const next = HUB_TOOL[hubSuggestion(panel, agentIdeaText).id];
  const fromHub = (id: HubModuleId): readonly [number, string] => {
    const card = cards.find((c) => c.id === id);
    return card ? [card.percent, card.status] : [0, 'Sin empezar'];
  };
  const progress: Readonly<Record<ToolId, readonly [number, string]>> = {
    compite: compiteProgress(panel),
    valida: fromHub('val'),
    decision: decisionProgress(panel),
    genera: fromHub('gen'),
    lanza: fromHub('lan'),
  };
  return TOOLS.map((tool) => {
    const [percent, status] = progress[tool.id];
    return { ...tool, percent, status, next: tool.id === next };
  });
}

/* ——— Tu siguiente paso ——— */

export interface NextStep {
  readonly title: string;
  readonly why: string;
  readonly button: string;
  readonly to: Destination;
}

const STEP: Readonly<Record<HubModuleId, Pick<NextStep, 'title' | 'button' | 'to'>>> = {
  eco: { title: 'Mira contra quién compites', button: 'Ir a Compite', to: compite },
  est: { title: 'Prueba tu precio', button: 'Ir a Precio', to: precio },
  gen: { title: 'Crea tu landing', button: 'Ir a Genera', to: { classic: 'genera' } },
  val: { title: 'Comprueba si alguien lo quiere', button: 'Ir a Valida', to: { classic: 'valida' } },
  lan: { title: 'Ordena tus trámites', button: 'Ir a Lanza', to: { classic: 'lanza' } },
  pan: { title: 'Decide: sigues, ajustas o paras', button: 'Ir a Decisión', to: { classic: 'panel' } },
};

export function nextStep(panel: PanelObject | null, agentIdeaText = ''): NextStep {
  const rec = hubSuggestion(panel, agentIdeaText);
  const base = STEP[rec.id];
  const info = rec.source === 'ruta' ? routeInfo(panel, agentIdeaText !== '') : null;
  const task = info?.route.phases.flatMap((p) => p.steps).find((s) => s.id === rec.step);
  // La tarea del precio nombra un apartado de la clásica que aquí se llama «Precio».
  if (task && rec.id !== 'est') return { ...base, title: task.t, why: task.why };
  return { ...base, why: task?.why ?? rec.why };
}

/* ——— Las 4 zonas de Tu proyecto ——— */

export type ZoneId = 'validacion' | 'competencia' | 'informacion' | 'organizacion';

export interface Zone {
  readonly id: ZoneId;
  readonly name: string;
  readonly side: 'left' | 'right';
  /** Lo que hay, en pocas palabras. «Pendiente» si no hay nada. */
  readonly line: string;
  readonly pending: boolean;
}

export const PENDING = 'Pendiente';

export function zones(panel: PanelObject | null, agentIdea = false): readonly Zone[] {
  const results = demandResults(panel);
  const rivals = myRivals(panel).length;
  const profile = readProfile(panel);
  const tasks = routeInfo(panel, agentIdea);
  const zone = (id: ZoneId, name: string, side: Zone['side'], line: string): Zone => ({
    id,
    name,
    side,
    line: line || PENDING,
    pending: !line,
  });
  return [
    zone('validacion', 'Validación', 'left', results ? demandLine(results) : ''),
    zone(
      'competencia',
      'Competencia',
      'left',
      rivals ? plural(rivals, 'competidor', 'competidores') : analyzed(panel) ? 'Análisis hecho' : '',
    ),
    zone('informacion', 'Información', 'right', profile.done ? 'Tu perfil está listo' : ''),
    zone(
      'organizacion',
      'Organización y estrategia',
      'right',
      tasks ? `${String(tasks.progress.n)} de ${String(tasks.progress.total)} tareas` : '',
    ),
  ];
}
