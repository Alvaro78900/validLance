/**
 * Datos de la versión clásica (las claves `lv_*` y `vlc_*` de localStorage).
 *
 * Reglas:
 * - Aquí solo se LEEN. Las pocas claves que la versión nueva comparte y escribe (tu idea, tu modelo y
 *   tu perfil) se escriben desde `src/classic/`, siempre con copia previa y «Deshacer».
 * - Todo lo de este archivo son funciones puras (sin efectos), para poder probarlas.
 */

/** Lo mínimo de `localStorage` que necesitamos (así se puede probar con un objeto falso). */
export interface StorageLike {
  readonly length: number;
  key(index: number): string | null;
  getItem(key: string): string | null;
}

/** Foto de todas las claves de la versión clásica en un momento dado. */
export interface LegacySnapshot {
  readonly takenAt: string;
  readonly entries: Readonly<Record<string, string>>;
}

/** El proyecto tal como lo entiende la versión nueva (por ahora, lo básico). */
export interface Project {
  readonly name: string;
  readonly pitch: string;
  readonly audience: string;
  readonly sector: string;
  readonly modelId: string | null;
  readonly ownerName: string | null;
}

export const LEGACY_KEY_PATTERN = /^(lv_|vlc_)/;

export function collectLegacy(storage: StorageLike, now: Date = new Date()): LegacySnapshot {
  const entries: Record<string, string> = {};
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (key === null || !LEGACY_KEY_PATTERN.test(key)) continue;
    const value = storage.getItem(key);
    if (value !== null) entries[key] = value;
  }
  return { takenAt: now.toISOString(), entries };
}

export function legacyKeyCount(snapshot: LegacySnapshot): number {
  return Object.keys(snapshot.entries).length;
}

/** Huella corta (FNV-1a de 32 bits) para saber si los datos clásicos han cambiado. */
export function fingerprint(snapshot: LegacySnapshot): string {
  let hash = 0x811c9dc5;
  const keys = Object.keys(snapshot.entries).sort();
  for (const key of keys) {
    const text = `${key}=${snapshot.entries[key] ?? ''}\n`;
    for (let i = 0; i < text.length; i++) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193) >>> 0;
    }
  }
  return hash.toString(16).padStart(8, '0');
}

function parseJson(text: string | undefined): unknown {
  if (text === undefined) return undefined;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function text(value: unknown, max = 500): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

/**
 * Saca el proyecto del contenido de `lv_panel_v1` (formato `ver: 5` de la versión clásica).
 * Devuelve null si no hay proyecto o el formato no se reconoce: nunca lanza errores.
 */
export function projectFromPanel(panel: unknown): Project | null {
  if (!isRecord(panel)) return null;
  const idea = isRecord(panel['idea']) ? panel['idea'] : {};
  const model = isRecord(panel['mdl']) ? panel['mdl'] : {};
  const me = isRecord(panel['me']) ? panel['me'] : {};
  const project: Project = {
    name: text(idea['name'], 120),
    pitch: text(idea['pitch'], 600),
    audience: text(idea['audience'], 300),
    sector: text(idea['sector'], 60),
    modelId: text(model['id'], 30) || null,
    ownerName: text(me['name'], 60) || null,
  };
  return project.name || project.pitch ? project : null;
}

export function projectFromLegacy(snapshot: LegacySnapshot): Project | null {
  return projectFromPanel(parseJson(snapshot.entries['lv_panel_v1']));
}

/** Claves que nunca deben salir del navegador en un archivo exportado. */
const SECRET_ENTRY_KEYS = new Set(['vlc_cuenta_v1']);
const SECRET_FIELD = /^(key|apikey|api_key|token|secret|password|pass|auth|authorization|bearer)$/i;
const SECRET_VALUE = /^(AIza[0-9A-Za-z_-]{20,}|vl1\.[A-Za-z0-9_.-]{20,}|sk-[A-Za-z0-9_-]{16,})$/;

function redactValue(value: unknown): unknown {
  if (typeof value === 'string') return SECRET_VALUE.test(value.trim()) ? '[quitado]' : value;
  if (Array.isArray(value)) return value.map(redactValue);
  if (isRecord(value)) {
    const out: Record<string, unknown> = {};
    for (const [field, inner] of Object.entries(value)) {
      out[field] =
        SECRET_FIELD.test(field) && inner !== '' && inner !== null ? '[quitado]' : redactValue(inner);
    }
    return out;
  }
  return value;
}

/**
 * Quita claves de API, sesiones y contraseñas antes de exportar a un archivo.
 * Los valores que no son JSON se revisan como texto.
 */
export function redactSecrets(entries: Readonly<Record<string, string>>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, raw] of Object.entries(entries)) {
    if (SECRET_ENTRY_KEYS.has(key)) continue;
    const parsed = parseJson(raw);
    out[key] = parsed === undefined ? String(redactValue(raw)) : JSON.stringify(redactValue(parsed));
  }
  return out;
}
