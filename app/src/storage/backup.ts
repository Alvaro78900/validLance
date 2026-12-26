/**
 * Exportar e importar «mis datos» en un archivo.
 *
 * - El archivo nunca lleva claves de API, sesiones ni contraseñas (ver `redactSecrets`).
 * - Importar nunca ejecuta nada: solo lee JSON, lo comprueba campo a campo y descarta lo desconocido.
 */
import type { Project } from './legacy';
import type { Settings } from './db';

export const EXPORT_FORMAT = 1;
export const MAX_IMPORT_BYTES = 5 * 1024 * 1024;

export interface ExportFile {
  readonly app: 'validlance';
  readonly format: typeof EXPORT_FORMAT;
  readonly exportedAt: string;
  readonly data: {
    readonly project: Project | null;
    readonly settings: Settings;
    /** Copia de los datos de la versión clásica, ya sin secretos. */
    readonly legacy: Readonly<Record<string, string>>;
  };
}

export type ImportResult =
  { readonly ok: true; readonly file: ExportFile } | { readonly ok: false; readonly error: string };

export function buildExport(
  project: Project | null,
  settings: Settings,
  redactedLegacy: Readonly<Record<string, string>>,
  now: Date = new Date(),
): ExportFile {
  return {
    app: 'validlance',
    format: EXPORT_FORMAT,
    exportedAt: now.toISOString(),
    data: { project, settings, legacy: redactedLegacy },
  };
}

export function exportFileName(now: Date = new Date()): string {
  return `validlance-mis-datos-${now.toISOString().slice(0, 10)}.json`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function str(value: unknown, max: number): string | null {
  return typeof value === 'string' ? value.slice(0, max) : null;
}

function readProject(value: unknown): Project | null | undefined {
  if (value === null) return null;
  if (!isRecord(value)) return undefined;
  const name = str(value['name'], 120);
  const pitch = str(value['pitch'], 600);
  if (name === null || pitch === null) return undefined;
  return {
    name,
    pitch,
    audience: str(value['audience'], 300) ?? '',
    sector: str(value['sector'], 60) ?? '',
    modelId: str(value['modelId'], 30),
    ownerName: str(value['ownerName'], 60),
  };
}

const QUALITIES: readonly Settings['quality'][] = ['auto', 'alto', 'medio', 'ligero', 'fijo'];

function readSettings(value: unknown): Settings | undefined {
  if (!isRecord(value)) return undefined;
  return {
    hapticsEnabled: value['hapticsEnabled'] !== false,
    installHintDismissed: value['installHintDismissed'] === true,
    quality: QUALITIES.find((q) => q === value['quality']) ?? 'auto',
    showFps: value['showFps'] === true,
  };
}

function readLegacy(value: unknown): Record<string, string> | undefined {
  if (!isRecord(value)) return undefined;
  const out: Record<string, string> = {};
  for (const [key, inner] of Object.entries(value)) {
    if (/^(lv_|vlc_)[A-Za-z0-9_.:-]{1,60}$/.test(key) && typeof inner === 'string') out[key] = inner;
  }
  return out;
}

/** Lee y comprueba un archivo exportado. Los mensajes de error son para la persona, no técnicos. */
export function parseImport(textContent: string): ImportResult {
  if (textContent.length > MAX_IMPORT_BYTES)
    return { ok: false, error: 'El archivo es demasiado grande (más de 5 MB).' };
  let raw: unknown;
  try {
    raw = JSON.parse(textContent);
  } catch {
    return { ok: false, error: 'Ese archivo no es una copia de ValidLance (no se puede leer).' };
  }
  if (!isRecord(raw) || raw['app'] !== 'validlance') {
    return { ok: false, error: 'Ese archivo no es una copia de ValidLance.' };
  }
  if (raw['format'] !== EXPORT_FORMAT) {
    return { ok: false, error: 'Esta copia es de otra versión de ValidLance que esta no sabe leer.' };
  }
  const data = raw['data'];
  if (!isRecord(data)) return { ok: false, error: 'La copia está incompleta.' };
  const project = readProject(data['project']);
  const settings = readSettings(data['settings']);
  const legacy = readLegacy(data['legacy']);
  if (project === undefined || settings === undefined || legacy === undefined) {
    return { ok: false, error: 'La copia está dañada o incompleta.' };
  }
  const exportedAt = str(raw['exportedAt'], 40) ?? '';
  return {
    ok: true,
    file: { app: 'validlance', format: EXPORT_FORMAT, exportedAt, data: { project, settings, legacy } },
  };
}
