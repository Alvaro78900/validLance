/**
 * Cuánto llevas hecho de cada módulo, igual que `LV.checks()` y `LV.progress()` de la clásica.
 * Cada módulo tiene unas tareas con un avance de 0 a 1; su porcentaje es la media.
 */
import { LANZA_STEPS } from '../../data/classic.generated';
import type { LanzaStep } from '../../data/classic.types';
import { flagAt, listAt, recordAt, textAt, effectivePanel } from '../../classic/state';
import { modelKey, type PanelObject } from '../../classic/panel';
import { modelInfo } from './model';

export type ModuleId = 'valida' | 'compite' | 'lanza' | 'genera';

export interface ProjectCheck {
  readonly module: ModuleId;
  readonly label: string;
  /** De 0 (sin empezar) a 1 (hecho). */
  readonly done: number;
}

export interface ProjectProgress {
  readonly valida: number;
  readonly compite: number;
  readonly lanza: number;
  readonly genera: number;
  readonly total: number;
}

/** El modelo con el que Lanza filtra sus trámites (`ae()` de Lanza: «otro» usa su base; «crea», «info»). */
function lanzaModel(panel: PanelObject): string {
  const key = modelKey(panel);
  const base = textAt(recordAt(panel, 'mdl'), 'base');
  const family = key === 'otro' ? (base && base !== 'auto' ? base : '') : key;
  return family === 'crea' ? 'info' : family;
}

/** Los trámites que te tocan en Lanza, según tu forma jurídica, los extras marcados y tu modelo. */
export function lanzaSteps(fullPanel: PanelObject): readonly LanzaStep[] {
  const lanza = recordAt(fullPanel, 'lanza');
  const form = textAt(lanza, 'biz');
  if (!form) return [];
  const model = lanzaModel(fullPanel);
  return LANZA_STEPS.filter(
    (step) =>
      (!step.forms || step.forms.includes(form)) &&
      (!step.extra || flagAt(lanza, step.extra)) &&
      (!step.models || step.models.includes(model)),
  );
}

/** `LV.lanzaStats()`: trámites hechos y totales. */
export function lanzaStats(fullPanel: PanelObject): { readonly done: number; readonly total: number } {
  const steps = lanzaSteps(fullPanel);
  const status = recordAt(recordAt(fullPanel, 'lanza'), 'status');
  return { done: steps.filter((step) => status[step.id] === 'done').length, total: steps.length };
}

const count = (value: unknown): number => Object.keys(value ?? {}).length;

/** Las tareas de cada módulo, en el orden de la clásica. Recibe tus datos tal cual (`lv_panel_v1`). */
export function projectChecks(panel: PanelObject | null): readonly ProjectCheck[] {
  const full = effectivePanel(panel);
  const valida = recordAt(full, 'valida');
  const compite = recordAt(full, 'compite');
  const genera = recordAt(full, 'genera');
  const lanza = recordAt(full, 'lanza');
  const idea = recordAt(full, 'idea');
  const seen = listAt(valida, 'seen');
  const published = listAt(valida, 'pub').filter(Boolean).length;
  const stats = lanzaStats(full);
  const model = modelInfo(modelKey(full));
  const legal = model?.legalStep ?? null;
  const legalStatus = legal ? recordAt(lanza, 'status')[legal[0]] : undefined;
  const lanzaChecks: ProjectCheck[] = [
    { module: 'lanza', label: 'Elegir el tipo de negocio', done: textAt(lanza, 'biz') ? 1 : 0 },
    {
      module: 'lanza',
      label: 'Completar los trámites de la ruta',
      done: stats.total ? stats.done / stats.total : 0,
    },
  ];
  if (legal) {
    lanzaChecks.push({
      module: 'lanza',
      label: legal[1],
      done: legalStatus === 'done' ? 1 : legalStatus === 'doing' ? 0.5 : 0,
    });
  }
  const pub = genera['pub'];
  return [
    {
      module: 'valida',
      label: 'Describir la idea con nombre y frase',
      done: textAt(idea, 'name').trim() && textAt(idea, 'pitch').trim() ? 1 : 0,
    },
    { module: 'valida', label: 'Revisar el estilo de la landing', done: seen[1] ? 1 : 0 },
    { module: 'valida', label: 'Revisar las preguntas de la encuesta', done: seen[2] ? 1 : 0 },
    { module: 'valida', label: 'Conectar un formulario y publicar', done: published / 4 },
    { module: 'compite', label: 'Describir tu idea y analizar el mercado', done: compite['ran'] ? 1 : 0 },
    {
      module: 'compite',
      label: 'Aplicar una propuesta de diferenciación',
      done: count(compite['adopt']) >= 1 ? 1 : 0,
    },
    {
      module: 'compite',
      label: 'Completar 3 hitos del plan de ejecución',
      done: Math.min(count(compite['road']), 3) / 3,
    },
    {
      module: 'compite',
      label: model
        ? 'Probar tu precio y tu público'
        : 'Elegir tu tipo de negocio y probar tu precio y tu público',
      done: flagAt(recordAt(full, 'est'), 'touched') ? 1 : 0,
    },
    { module: 'compite', label: 'Abrir un competidor en el mapa', done: compite['sel'] ? 1 : 0 },
    {
      module: 'compite',
      label: 'Marcar 3 recomendaciones como prioritarias',
      done: Math.min(count(compite['star']), 3) / 3,
    },
    {
      module: 'compite',
      label: 'Añadir un competidor real que conozcas',
      done: listAt(compite, 'rivals').length >= 1 ? 1 : 0,
    },
    ...lanzaChecks,
    { module: 'genera', label: 'Abrir el estudio de landings', done: flagAt(genera, 'visited') ? 1 : 0 },
    { module: 'genera', label: 'Ajustar tono, color o texto', done: flagAt(genera, 'tweaked') ? 1 : 0 },
    {
      module: 'genera',
      label: 'Publicar la landing y empezar a medir',
      done: pub ? 1 : flagAt(genera, 'exported') ? 0.5 : 0,
    },
    {
      module: 'genera',
      label: 'Poner dónde recibir las respuestas',
      done: textAt(recordAt(full, 'landing'), 'endpoint').trim() ? 1 : 0,
    },
  ];
}

/** Porcentaje de cada módulo y el total (la media de los cuatro), redondeados como la clásica. */
export function projectProgress(panel: PanelObject | null): ProjectProgress {
  const checks = projectChecks(panel);
  const pct = (module: ModuleId): number => {
    const mine = checks.filter((check) => check.module === module);
    return Math.round((mine.reduce((sum, check) => sum + check.done, 0) / mine.length) * 100);
  };
  const valida = pct('valida');
  const compite = pct('compite');
  const lanza = pct('lanza');
  const genera = pct('genera');
  return { valida, compite, lanza, genera, total: Math.round((valida + compite + lanza + genera) / 4) };
}
