/**
 * Tu perfil para Astro («Contarle a Astro mi situación») y tu ruta guardada, en el formato de la
 * clásica (`me` y `route` dentro de `lv_panel_v1`). Mismas reglas que `LV.me.set` y `LV.rt`.
 */
import { hasIdea, isRecord, modelKey, type PanelObject } from '../../classic/panel';
import { effectivePanel, flagAt, listAt, numberAt, recordAt, textAt } from '../../classic/state';
import { projectProgress } from '../project/progress';
import {
  ROUTE_OPTIONS,
  autoDone,
  buildRoute,
  isStepDone,
  nextSteps,
  optionLabel,
  routeProgress,
  routeSignature,
  thisWeek,
  weekSlots,
  type Profile,
  type ProfileQuestion,
  type Route,
  type RouteContext,
  type RouteProgress,
  type RouteStep,
  type RouteThisWeek,
} from './route';

/** Quita lo peligroso, junta espacios y corta (como `H()` del perfil de la clásica). */
export function cleanText(value: string | undefined, max: number): string {
  return (
    (value ?? '')
      // eslint-disable-next-line no-control-regex -- igual que la clásica: fuera caracteres de control
      .replace(/[<>&"`\u0000-\u001f]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, max)
  );
}

/** Tu nombre como lo guarda la clásica: hasta 30 letras y, si está todo en minúsculas o mayúsculas, «Así». */
export function cleanName(value: string | undefined): string {
  const name = cleanText(value, 30);
  if (!name) return '';
  if (name !== name.toLowerCase() && name !== name.toUpperCase()) return name;
  return name
    .toLowerCase()
    .replace(
      /(^|[\s\-'’])([a-záéíóúüñ])/g,
      (_all, before: string, letter: string) => before + letter.toUpperCase(),
    );
}

export const firstName = (name: string): string => name.split(' ')[0] ?? '';

const strings = (list: readonly unknown[]): string[] =>
  list.filter((v): v is string => typeof v === 'string');

/** Tu perfil, leído como la clásica (con sus valores por defecto). */
export function readProfile(panel: PanelObject | null): Profile {
  const me = recordAt(effectivePanel(panel), 'me');
  return {
    name: textAt(me, 'name'),
    occ: textAt(me, 'occ'),
    res: strings(listAt(me, 'res')),
    goal: textAt(me, 'goal'),
    goalTxt: textAt(me, 'goalTxt'),
    hours: numberAt(me, 'hours'),
    when: strings(listAt(me, 'when')),
    cap: textAt(me, 'cap'),
    done: flagAt(me, 'done'),
    skip: flagAt(me, 'skip'),
  };
}

/** Lo que se puede cambiar del perfil (cualquier parte). */
export type ProfilePatch = Partial<Omit<Profile, 'hours'> & { readonly hours: number | string }>;

const valid = (question: ProfileQuestion, id: unknown): boolean =>
  ROUTE_OPTIONS[question].some((option) => String(option.id) === String(id));
const unique = <T>(value: T, index: number, list: readonly T[]): boolean => list.indexOf(value) === index;

/**
 * Aplica cambios al perfil con las reglas de `LV.me.set`: solo opciones que existen, sin repetidas,
 * «primera vez» y «ya he emprendido» no van juntas (gana la nueva), y se apunta cuándo cambió.
 */
export function patchProfile(
  me: Readonly<Record<string, unknown>>,
  patch: ProfilePatch,
  now: number,
): Record<string, unknown> {
  const next: Record<string, unknown> = { ...me };
  if ('name' in patch) next['name'] = cleanName(patch.name);
  if ('occ' in patch) next['occ'] = valid('occ', patch.occ) ? patch.occ : '';
  if ('res' in patch) {
    let res = (patch.res ?? []).filter((id, i, list) => valid('res', id) && unique(id, i, list));
    if (res.includes('nov') && res.includes('exp')) {
      const before = strings(listAt(me, 'res'));
      const old = before.includes('nov') ? 'nov' : 'exp';
      res = res.filter((id) => id !== old);
    }
    next['res'] = res;
  }
  if ('goal' in patch) next['goal'] = valid('goal', patch.goal) ? patch.goal : '';
  if ('goalTxt' in patch) next['goalTxt'] = cleanText(patch.goalTxt, 160);
  if ('hours' in patch) next['hours'] = valid('hours', Number(patch.hours)) ? Number(patch.hours) : 0;
  if ('when' in patch) {
    next['when'] = (patch.when ?? []).filter((id, i, list) => valid('when', id) && unique(id, i, list));
  }
  if ('cap' in patch) next['cap'] = valid('cap', patch.cap) ? patch.cap : '';
  // Como la clásica, vale cualquier «sí» (true, 1…), aunque venga de datos antiguos.
  if ('done' in patch) next['done'] = Boolean(patch.done as unknown);
  if ('skip' in patch) next['skip'] = Boolean(patch.skip as unknown);
  next['v'] = 1;
  next['at'] = now;
  return next;
}

/** Lo que la ruta sabe de tu proyecto (`LV.rt.ctx()`). `agentIdea`: le contaste tu idea a Astro en el chat. */
export function routeContext(panel: PanelObject | null, agentIdea = false): RouteContext {
  const full = effectivePanel(panel);
  const key = modelKey(full);
  const base = textAt(recordAt(full, 'mdl'), 'base');
  const compite = recordAt(full, 'compite');
  const genera = recordAt(full, 'genera');
  const brief = textAt(recordAt(compite, 'brief'), 'text').trim();
  const progress = projectProgress(panel);
  return {
    fam: key === 'otro' ? (base && base !== 'auto' ? base : '') : key,
    idea: hasIdea(full) || agentIdea || brief.length > 12,
    ran: Boolean(compite['ran']),
    est: flagAt(recordAt(full, 'est'), 'touched'),
    landPub: Boolean(genera['pub']),
    landVisited: flagAt(genera, 'visited') || flagAt(genera, 'tweaked'),
    progress: { valida: progress.valida, lanza: progress.lanza },
  };
}

/** Lo que pinta la tarjeta de la ruta (`LV.rt.info()`), o `null` si aún no hay perfil hecho. */
export interface RouteInfo {
  readonly profile: Profile;
  readonly route: Route;
  readonly signature: string;
  readonly done: Readonly<Record<string, unknown>>;
  readonly auto: Readonly<Record<string, 1>>;
  readonly progress: RouteProgress;
  readonly week: RouteThisWeek;
  /** Pasos de la semana actual (hechos o no), para poder desmarcarlos. */
  readonly rows: readonly RouteStep[];
  readonly next: readonly RouteStep[];
  readonly pending: readonly RouteStep[];
  readonly finished: boolean;
  readonly slots: readonly string[];
  /** ¿Abriste «Ver la ruta completa»? */
  readonly open: boolean;
}

export function routeInfo(panel: PanelObject | null, agentIdea = false): RouteInfo | null {
  const profile = readProfile(panel);
  if (!profile.done) return null;
  const ctx = routeContext(panel, agentIdea);
  const route = buildRoute(profile, ctx);
  const saved = recordAt(effectivePanel(panel), 'route');
  const done = recordAt(saved, 'done');
  const auto = autoDone(ctx);
  const pending = route.steps.filter((step) => !isStepDone(step.id, done, auto));
  const week = thisWeek(route, done, auto);
  const current = week.n || pending[0]?.w || 1;
  return {
    profile,
    route,
    signature: routeSignature(profile, ctx),
    done,
    auto,
    progress: routeProgress(route, done, auto),
    week,
    rows: route.steps.filter((step) => step.w <= current && step.we >= current),
    next: nextSteps(route, done, auto, 3),
    pending,
    finished: pending.length === 0,
    slots: weekSlots(profile, route),
    open: flagAt(saved, 'open'),
  };
}

/** Resumen del perfil con textos (`LV.me.parts()`). */
export interface ProfileSummary {
  readonly name: string;
  readonly occ: string;
  readonly res: readonly string[];
  readonly goal: string;
  readonly goalTxt: string;
  readonly hours: string;
  readonly when: readonly string[];
  readonly cap: string;
}

export function profileSummary(profile: Omit<Profile, 'done' | 'skip'>): ProfileSummary {
  return {
    name: profile.name,
    occ: optionLabel('occ', profile.occ),
    res: profile.res.map((id) => optionLabel('res', id)).filter(Boolean),
    goal: optionLabel('goal', profile.goal),
    goalTxt: profile.goalTxt,
    hours: profile.hours ? `${optionLabel('hours', profile.hours)} a la semana` : '',
    when: profile.when.map((id) => optionLabel('when', id).toLowerCase()),
    cap: profile.cap ? optionLabel('cap', profile.cap) : '',
  };
}

/** «3,5 h» (`hrs` de la clásica). */
export function formatHours(hours: number): string {
  return `${String(Math.round(hours * 2) / 2).replace('.', ',')} h`;
}

/** Acorta un texto sin cortar palabras («Paso hecho. Siguiente: …»). */
export function shorten(text: string, max: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  return clean.length > max ? `${clean.slice(0, max - 1).replace(/\s+\S*$/, '')}…` : clean;
}

// ——— Escrituras (devuelven tus datos con el cambio; el resto queda igual) ———

const asRecord = (value: unknown): Record<string, unknown> => (isRecord(value) ? { ...value } : {});

function withRouteSigned(
  route: Record<string, unknown>,
  signature: string,
  now: number,
): Record<string, unknown> {
  // Igual que `LV.rt.get()`: la primera vez apunta cuándo empezó la ruta; siempre, su huella.
  return { ...route, at: numberAt(route, 'at') || now, sig: signature };
}

/** Guarda el perfil. Con `finish`, queda hecho (y se prepara la ruta), como «Preparar mi ruta». */
export function withProfile(
  panel: PanelObject,
  patch: ProfilePatch,
  options: { readonly now: number; readonly finish?: boolean; readonly agentIdea?: boolean },
): PanelObject {
  const me = patchProfile(
    asRecord(panel['me']),
    options.finish ? { ...patch, done: true, skip: false } : patch,
    options.now,
  );
  const next: Record<string, unknown> = { ...panel, me };
  if (!options.finish) return next;
  const profile = readProfile(next);
  const signature = routeSignature(profile, routeContext(next, options.agentIdea));
  next['route'] = withRouteSigned(asRecord(panel['route']), signature, options.now);
  return next;
}

/** «Borrar mi perfil de este navegador»: perfil vacío y ruta desde cero (`LV.me.clear` + `LV.rt.reset`). */
export function withoutProfile(panel: PanelObject): PanelObject {
  return {
    ...panel,
    me: {
      ...asRecord(panel['me']),
      name: '',
      occ: '',
      res: [],
      goal: '',
      goalTxt: '',
      hours: 0,
      when: [],
      cap: '',
      done: false,
      skip: false,
    },
    route: { done: {}, sig: '', at: 0, open: false },
  };
}

/** Marca o desmarca un paso de tu ruta. `null` si ese paso no está en tu ruta. */
export function withRouteStep(
  panel: PanelObject,
  id: string,
  done: boolean,
  options: { readonly now: number; readonly agentIdea?: boolean },
): PanelObject | null {
  const info = routeInfo(panel, options.agentIdea);
  if (!info?.route.steps.some((step) => step.id === id)) return null;
  const route = withRouteSigned(asRecord(panel['route']), info.signature, options.now);
  const others = Object.entries(asRecord(route['done'])).filter(([key]) => key !== id);
  const marks = Object.fromEntries(done ? [...others, [id, options.now]] : others);
  return { ...panel, route: { ...route, done: marks } };
}

/** «Ver / Ocultar la ruta completa» (la clásica lo recuerda). */
export function withRouteOpen(panel: PanelObject, open: boolean): PanelObject {
  return { ...panel, route: { done: {}, sig: '', at: 0, ...asRecord(panel['route']), open } };
}
