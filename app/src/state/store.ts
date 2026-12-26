/**
 * Estado de la app (ajustes y datos) y las acciones que lo cambian.
 * Tu proyecto se comparte con la versión clásica: está en `./classic`.
 * Los componentes solo leen estas señales y llaman a estas funciones.
 */
import { signal } from '@preact/signals';
import type { WritableStorage } from '../classic/bridge';
import { PANEL_KEY, parsePanel } from '../classic/panel';
import { exportFileName, buildExport, parseImport } from '../storage/backup';
import {
  DEFAULT_SETTINGS,
  listLegacyBackups,
  openDatabase,
  type Database,
  type LegacyMeta,
  type Settings,
  type StoredBackup,
} from '../storage/db';
import { collectLegacy, redactSecrets } from '../storage/legacy';
import { applyImportFile, loadState, resetNewData, saveSettings } from '../storage/repo';
import { downloadText } from '../lib/download';
import { commitClassic, connectClassic, project, undoAction, type CommitResult } from './classic';
import { attachChatDatabase } from './chatStore';
import { attachErrorDatabase, reportError } from './errors';
import { showToast } from './toasts';

/** loading: abriendo · ready: todo bien · memory: el navegador no deja guardar (modo privado, por ejemplo). */
export type StoreStatus = 'loading' | 'ready' | 'memory';

export const status = signal<StoreStatus>('loading');
export const settings = signal<Settings>(DEFAULT_SETTINGS);
export const legacyMeta = signal<LegacyMeta | null>(null);

let database: Database | null = null;
let classicStorage: WritableStorage | null = null;

function storage(): WritableStorage {
  return classicStorage ?? window.localStorage;
}

export async function initStore(
  options: { readonly dbName?: string; readonly storage?: WritableStorage } = {},
): Promise<void> {
  classicStorage = options.storage ?? null;
  // Tu proyecto se lee ya, aunque la base de datos tarde o falle.
  connectClassic({ storage: options.storage, db: null });
  try {
    database = await openDatabase(options.dbName);
    attachErrorDatabase(database);
    attachChatDatabase(database);
    const loaded = await loadState(database, storage());
    settings.value = loaded.settings;
    legacyMeta.value = loaded.legacyMeta;
    connectClassic({ storage: options.storage, db: database });
    status.value = 'ready';
  } catch (error) {
    // Sin base de datos la app sigue funcionando: lee tu proyecto y no guarda copias.
    database = null;
    status.value = 'memory';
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

async function restoreSettings(previous: Settings): Promise<void> {
  settings.value = previous;
  if (database !== null) await saveSettings(database, previous);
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

/**
 * Importa un archivo: tus ajustes y, si lo trae, tu proyecto (`lv_panel_v1`, compartido con la clásica).
 * Antes guarda copias de todo, y el aviso trae «Deshacer».
 */
export async function importMyData(text: string): Promise<boolean> {
  const parsed = parseImport(text);
  if (!parsed.ok) {
    showToast(parsed.error, { tone: 'error' });
    return false;
  }
  const db = requireDb();
  if (db === null) return false;
  const panelRaw = parsed.file.data.legacy[PANEL_KEY];
  if (panelRaw !== undefined && !parsePanel(panelRaw).ok) {
    showToast('La copia trae tu proyecto dañado. No he cambiado nada.', { tone: 'error' });
    return false;
  }
  try {
    let result: CommitResult | null = null;
    if (panelRaw !== undefined) {
      result = await commitClassic(() => ({ [PANEL_KEY]: panelRaw }));
      if (!result.ok) {
        showToast(result.message, { tone: 'error' });
        return false;
      }
    }
    const previous = await applyImportFile(db, parsed.file);
    settings.value = parsed.file.data.settings;
    showToast('Datos importados.', {
      action: undoAction(result?.ok ? result.change : null, () => restoreSettings(previous)),
    });
    return true;
  } catch (error) {
    reportError(error, 'importar mis datos');
    return false;
  }
}

/** Borra los datos que son solo de la versión nueva (tus ajustes). Lo compartido con la clásica no se toca. */
export async function resetMyData(): Promise<void> {
  const db = requireDb();
  if (db === null) return;
  try {
    const previous = await resetNewData(db);
    settings.value = DEFAULT_SETTINGS;
    showToast('He borrado los ajustes de la versión nueva.', {
      action: undoAction(null, () => restoreSettings(previous)),
    });
  } catch (error) {
    reportError(error, 'borrar mis datos');
  }
}

/** Las copias de seguridad guardadas, de la más nueva a la más antigua. */
export async function listBackups(): Promise<StoredBackup[]> {
  if (database === null) return [];
  try {
    return (await listLegacyBackups(database)).reverse();
  } catch (error) {
    reportError(error, 'leer las copias de seguridad');
    return [];
  }
}
