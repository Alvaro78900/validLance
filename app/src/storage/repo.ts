/**
 * Operaciones con los datos guardados en la versión nueva: cargar al abrir, guardar copias de la
 * versión clásica, ajustes, importar un archivo y borrar. Todo pasa por aquí para que sea fácil de probar.
 */
import { readQuality } from '../engine/quality';
import {
  DEFAULT_SETTINGS,
  addLegacyBackup,
  listLegacyBackups,
  readKv,
  writeKv,
  type BackupReason,
  type Database,
  type LegacyMeta,
  type Settings,
} from './db';
import { collectLegacy, fingerprint, legacyKeyCount, type LegacySnapshot, type StorageLike } from './legacy';
import type { ExportFile } from './backup';

export interface LoadedState {
  readonly settings: Settings;
  readonly legacyMeta: LegacyMeta | null;
}

/**
 * Al abrir: lee tus ajustes y, la primera vez que hay datos de la versión clásica, guarda una copia
 * de todos ellos (esa copia no se borra nunca). La versión clásica no se toca.
 */
export async function loadState(db: Database, storage: StorageLike): Promise<LoadedState> {
  // Se mezcla con los valores por defecto por si una versión anterior guardó menos campos.
  const settings = await currentSettings(db);
  let legacyMeta = (await readKv(db, 'legacyMeta')) ?? null;
  const snapshot = collectLegacy(storage);
  if (legacyMeta === null && legacyKeyCount(snapshot) > 0) {
    legacyMeta = await saveBackup(db, snapshot, 'first-import');
  }
  return { settings, legacyMeta };
}

/**
 * Guarda una copia de los datos de la versión clásica. Si la última copia es idéntica, no la repite.
 * La primera copia de todas apunta además cuándo se hizo (`legacyMeta`).
 */
export async function saveBackup(
  db: Database,
  snapshot: LegacySnapshot,
  reason: BackupReason,
  options: {
    /** Cambios pequeños (marcar un paso): si hay una copia de hace menos de esto, no se hace otra. */
    readonly reuseRecentMs?: number;
  } = {},
): Promise<LegacyMeta> {
  const print = fingerprint(snapshot);
  const last = (await listLegacyBackups(db)).at(-1);
  // Así, marcar muchos pasos seguidos no echa de la lista (solo caben 10) las copias más antiguas.
  const recent =
    options.reuseRecentMs !== undefined &&
    last !== undefined &&
    Date.parse(snapshot.takenAt) - Date.parse(last.takenAt) < options.reuseRecentMs;
  if (reason === 'first-import' || (last?.fingerprint !== print && !recent)) {
    await addLegacyBackup(db, { ...snapshot, fingerprint: print, reason });
  }
  let meta = (await readKv(db, 'legacyMeta')) ?? null;
  if (meta === null) {
    meta = { importedAt: snapshot.takenAt, fingerprint: print, keyCount: legacyKeyCount(snapshot) };
    await writeKv(db, 'legacyMeta', meta);
  }
  return meta;
}

export async function saveSettings(db: Database, settings: Settings): Promise<void> {
  await writeKv(db, 'settings', settings);
}

async function currentSettings(db: Database): Promise<Settings> {
  const saved = { ...DEFAULT_SETTINGS, ...(await readKv(db, 'settings')) };
  return { ...saved, quality: readQuality(saved.quality) };
}

/**
 * Guarda los ajustes de un archivo importado y una copia de los datos clásicos que trae.
 * Devuelve los ajustes que había, para poder deshacerlo.
 */
export async function applyImportFile(
  db: Database,
  file: ExportFile,
  now: Date = new Date(),
): Promise<Settings> {
  const previous = await currentSettings(db);
  await writeKv(db, 'settings', file.data.settings);
  if (Object.keys(file.data.legacy).length > 0) {
    const snapshot: LegacySnapshot = { takenAt: now.toISOString(), entries: file.data.legacy };
    await addLegacyBackup(db, { ...snapshot, fingerprint: fingerprint(snapshot), reason: 'imported-file' });
  }
  return previous;
}

/**
 * Borra lo que es solo de la versión nueva (por ahora, tus ajustes). Tu idea, tu modelo y tu perfil se
 * comparten con la versión clásica y no se borran aquí. Devuelve lo que había, para poder deshacerlo.
 */
export async function resetNewData(db: Database): Promise<Settings> {
  const previous = await currentSettings(db);
  await writeKv(db, 'settings', DEFAULT_SETTINGS);
  return previous;
}
