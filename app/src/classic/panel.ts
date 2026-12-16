/**
 * Los datos que la versión nueva comparte con la clásica, en el MISMO formato que ella
 * (`lv_panel_v1` y dos claves de la entrada). Todo son funciones puras: reciben el estado y devuelven
 * uno nuevo, sin tocar nada de lo que no les corresponde. Así la clásica sigue leyendo tus datos igual.
 */
import { clean } from '../domain/idea/text';

export const PANEL_KEY = 'lv_panel_v1';
/** La clásica ya no enseña su bienvenida. */
export const WELCOME_KEY = 'lv_splash_welcome_v1';
/** Cómo entró la persona la primera vez (la clásica lo usa para no repetir la entrada). */
export const FIRST_ENTRY_KEY = 'lv_v3_perfil_inicial';

/** Las únicas claves de la clásica que la versión nueva escribe (y que «Recuperar una copia» repone). */
export const SHARED_KEYS: readonly string[] = [PANEL_KEY, WELCOME_KEY, FIRST_ENTRY_KEY];

/** Versión del formato de la clásica. Con una menor, la clásica «migraría» y podría borrar campos. */
export const PANEL_VERSION = 5;

export type PanelObject = Readonly<Record<string, unknown>>;

export type ParsedPanel = { readonly ok: true; readonly panel: PanelObject } | { readonly ok: false };

/**
 * Lee `lv_panel_v1`. Si no existe, se empieza con lo mínimo. Si existe pero está roto, NO se puede
 * escribir encima: se perdería lo que hubiera.
 */
export function parsePanel(raw: string | null): ParsedPanel {
  if (raw === null) return { ok: true, panel: { ver: PANEL_VERSION } };
  try {
    const value: unknown = JSON.parse(raw);
    return isRecord(value) ? { ok: true, panel: value } : { ok: false };
  } catch {
    return { ok: false };
  }
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function section(panel: PanelObject, key: string): Readonly<Record<string, unknown>> {
  const value = panel[key];
  return isRecord(value) ? value : {};
}

const text = (value: unknown): string => (typeof value === 'string' ? value : '');

/* ---------------- Modelo de negocio ---------------- */

export interface ModelChoice {
  readonly id: string;
  /** Solo para «info»: «crea» si es creador de contenido. */
  readonly sub?: string;
  /** Solo para «otro»: cómo lo describe la persona. */
  readonly custom?: string;
  /** Solo para «otro»: a qué modelo se parece («auto» si no se sabe). */
  readonly base?: string;
}

const KNOWN_MODELS = new Set(['saas', 'trade', 'serv', 'shop', 'info', 'otro']);

/** La clave del modelo activo, como `LV.model.key()` de la clásica («» si no hay). */
export function modelKey(panel: PanelObject): string {
  const mdl = section(panel, 'mdl');
  const id = text(mdl['id']);
  if (!id || !KNOWN_MODELS.has(id)) return '';
  return id === 'info' && text(mdl['sub']) === 'crea' ? 'crea' : id;
}

/** Igual que «Continuar con este modelo» de la clásica. */
export function withModel(panel: PanelObject, choice: ModelChoice, now: number): PanelObject {
  const before = modelKey(panel);
  const mdl = {
    id: choice.id,
    sub: choice.id === 'info' ? (choice.sub ?? '') : '',
    custom: choice.id === 'otro' ? clean(choice.custom ?? '').slice(0, 60) : '',
    base: (choice.id === 'otro' && choice.base) || 'auto',
    at: now,
  };
  let next: Record<string, unknown> = { ...panel, mdl };
  if (modelKey(next) !== before) {
    // Al cambiar de modelo, la clásica olvida el precio de prueba que no tocaste y la estructura elegida.
    const est = section(panel, 'est');
    if (Object.keys(est).length > 0 && est['touched'] !== true) next = { ...next, est: { ver: 1 } };
    const compite = section(panel, 'compite');
    const brief = section(compite, 'brief');
    const adj = section(brief, 'adj');
    if (isRecord(compite['brief']) && isRecord(brief['adj'])) {
      next = { ...next, compite: { ...compite, brief: { ...brief, adj: { ...adj, st: 'auto' } } } };
    }
  }
  return next;
}

/* ---------------- Entrada: «¿Cuál es tu idea?» ---------------- */

export interface EntryIdea {
  /** La idea tal como la escribió la persona (vacía si entra sin idea). */
  readonly idea: string;
  /** Nombre corto deducido («» si no hay). */
  readonly name: string;
}

/** Primera frase de la idea, como la guarda la clásica (hasta 200 letras). */
export function firstSentence(idea: string): string {
  const first = idea.split(/(?<=[.!?])\s+/)[0];
  return (first ? first : idea).slice(0, 200);
}

/** Igual que «Empezar» de la entrada de la clásica: guarda la idea, su frase y su nombre. */
export function withEntryIdea(panel: PanelObject, entry: EntryIdea): PanelObject {
  if (!entry.idea) return panel;
  const compite = section(panel, 'compite');
  const brief = section(compite, 'brief');
  const idea = section(panel, 'idea');
  return {
    ...panel,
    compite: { ...compite, brief: { ...brief, text: entry.idea } },
    idea: {
      ...idea,
      pitch: firstSentence(entry.idea),
      ...(entry.name ? { name: clean(entry.name).slice(0, 60) } : {}),
    },
  };
}

/** La clásica marca que ya no hace falta su perfil de bienvenida (`LV.me.set({ skip: true })`). */
export function withProfileSkipped(panel: PanelObject, now: number): PanelObject {
  return { ...panel, me: { ...section(panel, 'me'), skip: true, v: 1, at: now } };
}

/** Lo que la clásica guarda sobre cómo fue la primera entrada. */
export function firstEntryRecord(deduced: boolean, now: Date): string {
  return JSON.stringify({
    v: 1,
    estado: 'rapido',
    modelo: deduced ? 'deducido' : 'nose',
    fecha: now.toISOString(),
  });
}

/** ¿Hay ya una idea con nombre y frase? (`LV.hasIdea()` de la clásica). */
export function hasIdea(panel: PanelObject): boolean {
  const idea = section(panel, 'idea');
  return Boolean(text(idea['name']).trim() && text(idea['pitch']).trim());
}

/** ¿Hace falta la pantalla de entrada? Igual que la clásica: sin idea, sin modelo y sin perfil hecho. */
export function needsEntry(panel: PanelObject, astroWelcomed: boolean): boolean {
  const me = section(panel, 'me');
  const modelId = text(section(panel, 'mdl')['id']);
  return !me['done'] && !me['skip'] && !astroWelcomed && !modelId && !hasIdea(panel);
}
