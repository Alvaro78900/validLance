/**
 * Operaciones con los datos guardados: cargar al abrir, traer los datos de la versión clásica,
 * importar un archivo, borrar y deshacer. Todo pasa por aquí para que sea fácil de probar.
 */
import {
  DEFAULT_SETTINGS,
  addLegacyBackup,
  readKv,
  writeKv,
  type Database,
  type LegacyMeta,
  type Settings,
  type UndoState,
} from './db';
import {
  collectLegacy,
  fingerprint,
  legacyKeyCount,
  projectFromLegacy,
  type LegacySnapshot,
  type Project,
  type StorageLike,
} from './legacy';
import type { ExportFile } from './backup';

export interface LoadedState {
  readonly project: Project | null;
  readonly settings: Settings;
  readonly legacyMeta: LegacyMeta | null;
  /** La versión clásica tiene cambios que aún no están en la nueva. */
  readonly classicChanged: boolean;
  readonly undo: UndoState | null;
}

/**
 * Copia los datos de la versión clásica (sin tocarlos) y actualiza el proyecto con lo que traen.
 * Si la versión clásica no tiene proyecto, se conserva el que ya hubiera en la nueva.
 */
export async function importClassic(
  db: Database,
  snapshot: LegacySnapshot,
  reason: 'first-import' | 'reimport',
): Promise<{ project: Project | null; meta: LegacyMeta }> {
  const print = fingerprint(snapshot);
  await addLegacyBackup(db, { ...snapshot, fingerprint: print, reason });
  const fromClassic = projectFromLegacy(snapshot);
  const current = (await readKv(db, 'project')) ?? null;
  const project = fromClassic ?? current;
  const meta: LegacyMeta = {
    importedAt: snapshot.takenAt,
    fingerprint: print,
    keyCount: legacyKeyCount(snapshot),
  };
  await writeKv(db, 'project', project);
  await writeKv(db, 'legacyMeta', meta);
  return { project, meta };
}

export async function loadState(db: Database, storage: StorageLike): Promise<LoadedState> {
  // Se mezcla con los valores por defecto por si una versión anterior guardó menos campos.
  const settings: Settings = { ...DEFAULT_SETTINGS, ...(await readKv(db, 'settings')) };
  const undo = (await readKv(db, 'undo')) ?? null;
  let project = (await readKv(db, 'project')) ?? null;
  let legacyMeta = (await readKv(db, 'legacyMeta')) ?? null;
  const snapshot = collectLegacy(storage);
  let classicChanged = false;
  if (legacyMeta === null && legacyKeyCount(snapshot) > 0) {
    ({ project, meta: legacyMeta } = await importClassic(db, snapshot, 'first-import'));
  } else if (legacyMeta !== null && legacyKeyCount(snapshot) > 0) {
    classicChanged = fingerprint(snapshot) !== legacyMeta.fingerprint;
  }
  return { project, settings, legacyMeta, classicChanged, undo };
}

export async function saveSettings(db: Database, settings: Settings): Promise<void> {
  await writeKv(db, 'settings', settings);
}

async function rememberForUndo(db: Database, reason: UndoState['reason'], now: Date): Promise<UndoState> {
  const undo: UndoState = {
    savedAt: now.toISOString(),
    reason,
    project: (await readKv(db, 'project')) ?? null,
    settings: (await readKv(db, 'settings')) ?? DEFAULT_SETTINGS,
  };
  await writeKv(db, 'undo', undo);
  return undo;
}

/** Aplica un archivo importado. Antes guarda lo que había para poder deshacerlo. */
export async function applyImportFile(db: Database, file: ExportFile, now: Date = new Date()): Promise<void> {
  await rememberForUndo(db, 'import', now);
  await writeKv(db, 'project', file.data.project);
  await writeKv(db, 'settings', file.data.settings);
  if (Object.keys(file.data.legacy).length > 0) {
    const snapshot: LegacySnapshot = { takenAt: now.toISOString(), entries: file.data.legacy };
    await addLegacyBackup(db, { ...snapshot, fingerprint: fingerprint(snapshot), reason: 'imported-file' });
  }
}

/** Borra los datos de la versión nueva (no los de la clásica). Se puede deshacer. */
export async function resetNewData(db: Database, now: Date = new Date()): Promise<void> {
  await rememberForUndo(db, 'reset', now);
  await writeKv(db, 'project', null);
  await writeKv(db, 'settings', DEFAULT_SETTINGS);
}

/** Vuelve a dejar lo que había antes del último «importar» o «borrar». */
export async function undoLast(db: Database): Promise<UndoState | null> {
  const undo = (await readKv(db, 'undo')) ?? null;
  if (undo === null) return null;
  await writeKv(db, 'project', undo.project);
  await writeKv(db, 'settings', undo.settings);
  await writeKv(db, 'undo', null);
  return undo;
}
