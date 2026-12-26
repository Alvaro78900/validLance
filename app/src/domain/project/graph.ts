/**
 * Tu proyecto como un universo de puntos: cada punto es algo tuyo de verdad (una tarea, un competidor, una cifra,
 * un dato de tu perfil) y cada línea, una relación real entre dos de ellos. Encendido = ya está hecho o tiene
 * datos; apagado = pendiente. No se añade nada de relleno.
 */
import type { SubId } from '../../app/router';
import type { PanelObject } from '../../classic/panel';
import { effectivePanel, recordAt } from '../../classic/state';
import { myRivals } from '../compite/myRivals';
import type { SectionId } from '../compite/sectionIds';
import { SECTIONS, sectionStatus } from '../compite/sections';
import { profileSummary, readProfile, routeInfo } from '../route/profile';
import { isStepDone } from '../route/route';
import { demandResults, nextStep, type Destination, type ZoneId } from './journey';
import { TASKS } from './places';
import { lanzaSteps, projectChecks } from './progress';

export interface GraphNode {
  readonly id: string;
  readonly zone: ZoneId;
  /** Qué es: «Tarea», «Competidor»… */
  readonly kind: string;
  readonly label: string;
  /** Una línea más, si la hay. */
  readonly detail: string;
  /** Hecho o con datos. */
  readonly lit: boolean;
  readonly to: Destination;
  /** El botón que lleva allí. */
  readonly button: string;
  /** Tu siguiente paso. */
  readonly next?: true;
}

export type GraphLink = readonly [a: string, b: string];

export interface ProjectGraph {
  readonly nodes: readonly GraphNode[];
  readonly links: readonly GraphLink[];
}

const ruta = (sub: SubId): Destination => ({ route: { kind: 'tab', tab: 'ruta', sub } });
const section = (id: SectionId): string => `apartado-${id}`;

/** Con qué se hace cada tarea de tu hoja de ruta: de ahí salen las líneas entre zonas. */
const TASK_WITH: Readonly<Record<string, string>> = {
  compete: section('competidores'),
  income: section('precio'),
  price: section('precio'),
  land: 'valida-1',
  survey: 'valida-2',
  measure: 'valida-3',
  decide: section('estrategia'),
};

export function projectGraph(panel: PanelObject | null, agentIdeaText = ''): ProjectGraph {
  const full = effectivePanel(panel);
  const nodes: GraphNode[] = [];
  const links: GraphLink[] = [];

  // Validación: lo que falta por preparar y las cifras que anotaste.
  const valida: Destination = { classic: 'valida' };
  const checks = projectChecks(panel).filter((c) => c.module === 'valida');
  checks.forEach((check, i) => {
    nodes.push({
      id: `valida-${String(i)}`,
      zone: 'validacion',
      kind: 'Paso de Valida',
      label: check.label,
      detail: check.done === 1 ? 'Hecho' : check.done ? 'En marcha' : 'Pendiente',
      lit: check.done === 1,
      to: valida,
      button: 'Ir a Valida',
    });
    if (i) links.push([`valida-${String(i - 1)}`, `valida-${String(i)}`]);
  });
  const results = demandResults(panel);
  if (results) {
    for (const [id, name, value] of [
      ['visitas', 'visitas', results.visits],
      ['registros', 'registros', results.signups],
      ['encuestas', 'encuestas', results.surveys],
    ] as const) {
      if (!value) continue;
      nodes.push({
        id,
        zone: 'validacion',
        kind: 'Resultado',
        label: `${value.toLocaleString('es-ES')} ${name}`,
        detail: 'La cifra que anotaste en Valida',
        lit: true,
        to: valida,
        button: 'Ir a Valida',
      });
      links.push([`valida-${String(checks.length - 1)}`, id]);
    }
  }

  // Competencia: los 9 apartados y tus competidores, unidos a lo que ya sabes de cada uno.
  for (const s of SECTIONS) {
    const { state, conclusion } = sectionStatus(s.id, panel);
    nodes.push({
      id: section(s.id),
      zone: 'competencia',
      kind: 'Apartado de Compite',
      label: s.name,
      detail: conclusion || s.question,
      lit: state === 'done',
      to: ruta(s.id),
      button: `Abrir ${s.name}`,
    });
    if (s.essential && s.id !== 'estrategia') links.push([section(s.id), section('estrategia')]);
  }
  for (const r of myRivals(panel)) {
    const id = `rival-${r.id}`;
    nodes.push({
      id,
      zone: 'competencia',
      kind: 'Competidor',
      label: r.name,
      detail:
        r.price !== null ? `Cobra ${r.price.toLocaleString('es-ES')} €` : r.offer || 'Sin precio apuntado',
      lit: true,
      to: ruta('competidores'),
      button: 'Ver tus competidores',
    });
    links.push([section('competidores'), id]);
    if (r.price !== null) links.push([id, section('precio')]);
    if (r.good.trim() || r.bad.trim()) links.push([id, section('opiniones')]);
  }

  // Información: lo que contaste en tu perfil.
  const profile = readProfile(panel);
  if (profile.done) {
    const s = profileSummary(profile);
    const facts: readonly (readonly [string, string, string])[] = [
      ['situacion', 'Tu situación', s.occ],
      ['objetivo', 'Lo que quieres conseguir', s.goal],
      ['tiempo', 'Tu tiempo', s.hours],
      ['presupuesto', 'Tu presupuesto', s.cap],
      ...s.res.map((r, i) => [`tienes-${String(i)}`, 'Ya tienes', r] as const),
    ];
    for (const [id, kind, label] of facts) {
      if (!label) continue;
      nodes.push({
        id,
        zone: 'informacion',
        kind,
        label,
        detail: 'De tu perfil',
        lit: true,
        to: { route: { kind: 'tab', tab: 'tu' } },
        button: 'Ver tu perfil',
      });
      if (id !== 'situacion') links.push(['situacion', id]);
    }
  }

  // Organización: tu hoja de ruta, tarea a tarea, y tus trámites.
  const info = routeInfo(panel, agentIdeaText !== '');
  if (info) {
    let before = '';
    for (const step of info.route.steps) {
      const id = `tarea-${step.id}`;
      const done = isStepDone(step.id, info.done, info.auto);
      nodes.push({
        id,
        zone: 'organizacion',
        kind: `Tarea · semana ${String(step.w)}`,
        label: step.t,
        detail: done ? 'Hecha' : step.why,
        lit: done,
        to: TASKS,
        button: 'Ir a tus tareas',
      });
      if (before) links.push([before, id]);
      before = id;
      const tool = TASK_WITH[step.id];
      if (tool) links.push([id, tool]);
    }
    if (profile.hours) links.push(['tiempo', `tarea-${info.route.steps[0]?.id ?? ''}`]);
  }
  const status = recordAt(recordAt(full, 'lanza'), 'status');
  const papers = lanzaSteps(full);
  for (const step of papers) {
    const id = `tramite-${step.id}`;
    nodes.push({
      id,
      zone: 'organizacion',
      kind: 'Trámite',
      label: step.title,
      detail: status[step.id] === 'done' ? 'Hecho' : status[step.id] === 'doing' ? 'En marcha' : 'Pendiente',
      lit: status[step.id] === 'done',
      to: { classic: 'lanza' },
      button: 'Ir a Lanza',
    });
    for (const other of step.after) links.push([`tramite-${other}`, id]);
  }

  const next = nextNode(panel, agentIdeaText, nodes);
  const ids = new Set(nodes.map((n) => n.id));
  return {
    nodes: nodes.map((n) => (n.id === next ? { ...n, next: true as const } : n)),
    links: links.filter(([a, b]) => ids.has(a) && ids.has(b)),
  };
}

/** El punto que corresponde a «Tu siguiente paso» (el mismo que enseña el botón de abajo). */
function nextNode(panel: PanelObject | null, agentIdeaText: string, nodes: readonly GraphNode[]): string {
  const step = nextStep(panel, agentIdeaText);
  const task = nodes.find((n) => n.kind.startsWith('Tarea') && n.label === step.title);
  if (task) return task.id;
  if ('classic' in step.to) {
    return step.to.classic === 'valida'
      ? (nodes.find((n) => n.id.startsWith('valida-') && !n.lit)?.id ?? '')
      : '';
  }
  const { route } = step.to;
  return route.kind === 'tab' && route.sub === 'precio' ? section('precio') : section('competidores');
}

const plain = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

/** Busca en todo tu proyecto, sin que importen las tildes ni el orden de las palabras. */
export function searchGraph(graph: ProjectGraph, query: string): readonly GraphNode[] {
  const words = plain(query).split(/\s+/).filter(Boolean);
  return graph.nodes.filter((n) => {
    const text = plain(`${n.label} ${n.kind} ${n.detail}`);
    return words.every((w) => text.includes(w));
  });
}

/** Los puntos unidos a uno. */
export function neighbours(graph: ProjectGraph, id: string): readonly GraphNode[] {
  const near = new Set(graph.links.flatMap(([a, b]) => (a === id ? [b] : b === id ? [a] : [])));
  return graph.nodes.filter((n) => near.has(n.id));
}
