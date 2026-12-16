/**
 * Estado de la app (tu proyecto, ajustes y datos) y las acciones que lo cambian.
 * Los componentes solo leen estas señales y llaman a estas funciones.
 */
import { signal } from '@preact/signals';
import { exportFileName, buildExport, parseImport } from '../storage/backup';
import { DEFAULT_SETTINGS, openDatabase, type Database, type LegacyMeta, type Settings } from '../storage/db';
import {
  collectLegacy,
  projectFromLegacy,
  redactSecrets,
  type Project,
  type StorageLike,
} from '../storage/legacy';
import {
  applyImportFile,
  importClassic,
  loadState,
  resetNewData,
  saveSettings,
  undoLast,
} from '../storage/repo';
import { downloadText } from '../lib/download';
import { attachErrorDatabase, reportError } from './errors';
import { showToast } from './toasts';

/** loading: abriendo · ready: todo bien · memory: el navegador no deja guardar (modo privado, por ejemplo). */
export type StoreStatus = 'loading' | 'ready' | 'memory';

export const status = signal<StoreStatus>('loading');
export const project = signal<Project | null>(null);
export const settings = signal<Settings>(DEFAULT_SETTINGS);
export const legacyMeta = signal<LegacyMeta | null>(null);
export const classicChanged = signal(false);

let database: Database | null = null;
let classicStorage: StorageLike | null = null;

function storage(): StorageLike {
  return classicStorage ?? window.localStorage;
}

export async function initStore(
  options: { readonly dbName?: string; readonly storage?: StorageLike } = {},
): Promise<void> {
  classicStorage = options.storage ?? null;
  try {
    database = await openDatabase(options.dbName);
    attachErrorDatabase(database);
    const loaded = await loadState(database, storage());
    project.value = loaded.project;
    settings.value = loaded.settings;
    legacyMeta.value = loaded.legacyMeta;
    classicChanged.value = loaded.classicChanged;
    status.value = 'ready';
  } catch (error) {
    // Sin base de datos la app sigue funcionando: lee tu proyecto de la versión clásica y no guarda nada.
    database = null;
    status.value = 'memory';
    try {
      project.value = projectFromLegacy(collectLegacy(storage()));
    } catch {
      project.value = null;
    }
    reportError(error, 'abrir la base de datos', { notify: false });
  }
}

function requireDb(): Database | null {
  if (database === null) {
    showToast('Este navegador no deja guardar datos ahora mismo (¿modo privado?). No he cambiado nada.', {
      tone: 'error',
    });
  }
  return database;
}

async function refreshFromDb(db: Database): Promise<void> {
  const loaded = await loadState(db, storage());
  project.value = loaded.project;
  settings.value = loaded.settings;
  legacyMeta.value = loaded.legacyMeta;
  classicChanged.value = loaded.classicChanged;
}

export async function updateSettings(change: Partial<Settings>): Promise<void> {
  const next: Settings = { ...settings.value, ...change };
  settings.value = next;
  if (database === null) return;
  try {
    await saveSettings(database, next);
  } catch (error) {
    reportError(error, 'guardar ajustes');
  }
}

/** Copia otra vez los datos de la versión clásica (si has seguido usándola). */
export async function bringClassicChanges(): Promise<void> {
  const db = requireDb();
  if (db === null) return;
  try {
    await importClassic(db, collectLegacy(storage()), 'reimport');
    await refreshFromDb(db);
    showToast('Listo: he traído tus cambios de la versión clásica.');
  } catch (error) {
    reportError(error, 'traer cambios de la versión clásica');
  }
}

export function exportMyData(now: Date = new Date()): void {
  try {
    const legacy = redactSecrets(collectLegacy(storage(), now).entries);
    const file = buildExport(project.value, settings.value, legacy, now);
    downloadText(exportFileName(now), JSON.stringify(file, null, 2));
    showToast('Archivo descargado. No lleva tus claves ni tu sesión.');
  } catch (error) {
    reportError(error, 'exportar mis datos');
  }
}

async function undo(): Promise<void> {
  const db = requireDb();
  if (db === null) return;
  try {
    const undone = await undoLast(db);
    await refreshFromDb(db);
    showToast(undone ? 'Deshecho: todo está como antes.' : 'No había nada que deshacer.');
  } catch (error) {
    reportError(error, 'deshacer');
  }
}

const UNDO = { label: 'Deshacer', run: () => void undo() } as const;

export async function importMyData(text: string): Promise<boolean> {
  const parsed = parseImport(text);
  if (!parsed.ok) {
    showToast(parsed.error, { tone: 'error' });
    return false;
  }
  const db = requireDb();
  if (db === null) return false;
  try {
    await applyImportFile(db, parsed.file);
    await refreshFromDb(db);
    showToast('Datos importados.', { action: UNDO });
    return true;
  } catch (error) {
    reportError(error, 'importar mis datos');
    return false;
  }
}

/** Borra los datos de la versión nueva. La versión clásica y las copias no se tocan. */
export async function resetMyData(): Promise<void> {
  const db = requireDb();
  if (db === null) return;
  try {
    await resetNewData(db);
    await refreshFromDb(db);
    showToast('He borrado los datos de la versión nueva.', { action: UNDO });
  } catch (error) {
    reportError(error, 'borrar mis datos');
  }
}
