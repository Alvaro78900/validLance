/**
 * Leer y escribir claves de la versión clásica en `localStorage`, guardando lo que había para poder
 * deshacerlo. Solo se deshace si nadie ha cambiado esas claves después (si no, se perdería ese cambio).
 */
import type { StorageLike } from '../storage/legacy';
import { PANEL_KEY, isRecord, parsePanel, type PanelObject } from './panel';

export interface WritableStorage extends StorageLike {
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** Valor de cada clave (`null`: la clave no existe). */
export type ClassicValues = Readonly<Record<string, string | null>>;

export interface ClassicChange {
  readonly before: ClassicValues;
  readonly after: ClassicValues;
}

export function readValues(storage: StorageLike, keys: readonly string[]): ClassicValues {
  return Object.fromEntries(keys.map((key) => [key, storage.getItem(key)]));
}

function apply(storage: WritableStorage, values: ClassicValues): void {
  for (const [key, value] of Object.entries(values)) {
    if (value === null) storage.removeItem(key);
    else storage.setItem(key, value);
  }
}

/**
 * Escribe los valores y devuelve lo que había antes (para «Deshacer»). Si falla a medias (por ejemplo,
 * el navegador se queda sin espacio), vuelve a dejar lo que había y avisa con el error.
 */
export function writeValues(storage: WritableStorage, values: ClassicValues): ClassicChange {
  const before = readValues(storage, Object.keys(values));
  try {
    apply(storage, values);
  } catch (error) {
    try {
      apply(storage, before);
    } catch {
      // Si ni siquiera se puede volver atrás, queda la copia de seguridad hecha antes de escribir.
    }
    throw error;
  }
  return { before, after: values };
}

export type UndoResult = 'undone' | 'changed-since';

export function undoChange(storage: WritableStorage, change: ClassicChange): UndoResult {
  const now = readValues(storage, Object.keys(change.after));
  const untouched = Object.entries(change.after).every(([key, value]) => now[key] === value);
  if (!untouched) return 'changed-since';
  apply(storage, change.before);
  return 'undone';
}

/** Lo que la versión nueva necesita saber de la clásica para pintar tus pantallas. */
export interface ClassicView {
  /** El contenido de `lv_panel_v1` (null si aún no existe). */
  readonly panel: PanelObject | null;
  /** `lv_panel_v1` existe pero está dañado: se enseña lo que se pueda y no se escribe encima. */
  readonly broken: boolean;
  /** Astro ya te dio la bienvenida en la clásica (`lv_agent_v1.wel`). */
  readonly astroWelcomed: boolean;
  /** Le contaste tu idea a Astro en el chat de la clásica (`lv_agent_v1.idea`). */
  readonly agentIdea: boolean;
  /** Esa idea, tal cual (vacío si no hay). */
  readonly agentIdeaText: string;
}

export function readClassicView(storage: StorageLike): ClassicView {
  const raw = storage.getItem(PANEL_KEY);
  const parsed = parsePanel(raw);
  let astroWelcomed = false;
  let agentIdeaText = '';
  try {
    const agent: unknown = JSON.parse(storage.getItem('lv_agent_v1') ?? '{}');
    astroWelcomed = isRecord(agent) && Boolean(agent['wel']);
    agentIdeaText = isRecord(agent) && typeof agent['idea'] === 'string' ? agent['idea'].trim() : '';
  } catch {
    astroWelcomed = false;
  }
  return {
    panel: parsed.ok && raw !== null ? parsed.panel : null,
    broken: !parsed.ok,
    astroWelcomed,
    agentIdea: agentIdeaText !== '',
    agentIdeaText,
  };
}

/** Cada dato «hoja» de un objeto, con su ruta (`mdl.id`, `idea.name`…). Las listas cuentan como un dato. */
function leaves(value: unknown, prefix = '', out = new Map<string, string>()): Map<string, string> {
  if (isRecord(value)) {
    for (const [key, inner] of Object.entries(value)) leaves(inner, prefix ? `${prefix}.${key}` : key, out);
  } else if (prefix) {
    out.set(prefix, value === undefined ? 'undefined' : JSON.stringify(value));
  }
  return out;
}

function panelOf(raw: string | null | undefined): PanelObject {
  const parsed = parsePanel(raw ?? null);
  return parsed.ok ? parsed.panel : {};
}

/**
 * ¿Otra pestaña ha pisado del todo lo que acabamos de escribir? Pasa cuando la versión clásica estaba
 * abierta antes del cambio: guarda lo que tenía en memoria y borra el cambio sin darse cuenta.
 * Se mira solo lo que cambió nuestra escritura; si TODO ha vuelto a ser distinto, se avisa.
 */
export function overwrittenElsewhere(change: ClassicChange, current: ClassicValues): boolean {
  if (!(PANEL_KEY in change.after)) return false;
  const before = leaves(panelOf(change.before[PANEL_KEY]));
  const after = leaves(panelOf(change.after[PANEL_KEY]));
  const now = leaves(panelOf(current[PANEL_KEY]));
  const changed = [...new Set([...before.keys(), ...after.keys()])].filter(
    (path) => before.get(path) !== after.get(path),
  );
  return changed.length > 0 && changed.every((path) => now.get(path) !== after.get(path));
}
