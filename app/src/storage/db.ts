/**
 * Base de datos local (IndexedDB) de la versión nueva.
 *
 * Cada cambio de estructura es una migración numerada. Nunca se edita una migración ya publicada:
 * se añade la siguiente. Así nadie pierde datos al actualizar.
 */
import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { Quality } from '../engine/quality';
import type { LegacySnapshot } from './legacy';

export interface Settings {
  /** Vibración corta al tocar (solo en móviles que la tienen). */
  readonly hapticsEnabled: boolean;
  /** La persona ya cerró la tarjeta de «Instala la app». */
  readonly installHintDismissed: boolean;
  /** «Calidad visual»: cuánto espectáculo hay detrás de la interfaz. */
  readonly quality: Quality;
  /** Enseñar los fotogramas por segundo encima del fondo. */
  readonly showFps: boolean;
}

export interface LegacyMeta {
  readonly importedAt: string;
  readonly fingerprint: string;
  readonly keyCount: number;
}

/**
 * Por qué se guardó una copia:
 * - first-import: la primera vez que abriste la versión nueva (se guarda para siempre).
 * - before-write: justo antes de que la versión nueva cambiara tus datos compartidos.
 * - imported-file: los datos de un archivo que importaste.
 */
export type BackupReason = 'first-import' | 'before-write' | 'imported-file';

export interface LegacyBackup extends LegacySnapshot {
  readonly fingerprint: string;
  readonly reason: BackupReason;
}

/** Una copia guardada, con su número para poder recuperarla. */
export interface StoredBackup extends LegacyBackup {
  readonly id: number;
}

export interface ChatMessage {
  readonly who: 'tu' | 'astro';
  readonly text: string;
  /** Enlace que ofrece Astro con su respuesta (`#/…` de esta versión o un apartado de la clásica). */
  readonly go?: { readonly label: string; readonly hash?: string; readonly classic?: string };
}

export interface ErrorEntry {
  readonly at: string;
  readonly where: string;
  readonly message: string;
  readonly stack: string;
}

/**
 * Lo que se guarda en el almacén `kv`. (Hasta la Fase 2 también había `project` y `undo`: ya no se
 * usan porque tu proyecto se lee de la versión clásica y «Deshacer» va en cada aviso.)
 */
export interface KvValues {
  settings: Settings;
  legacyMeta: LegacyMeta | null;
  /** Tu conversación con Astro (la misma en Tu proyecto y en su pestaña). */
  chat: readonly ChatMessage[];
}

export type KvKey = keyof KvValues;

export interface ValidLanceDB extends DBSchema {
  kv: { key: KvKey; value: KvValues[KvKey] };
  legacyBackups: { key: number; value: LegacyBackup };
  errors: { key: number; value: ErrorEntry };
}

export const DB_NAME = 'validlance';

interface Migration {
  readonly version: number;
  readonly description: string;
  run(db: IDBPDatabase<ValidLanceDB>): void;
}

export const MIGRATIONS: readonly Migration[] = [
  {
    version: 1,
    description:
      'Almacenes iniciales: ajustes y proyecto, copias de la versión clásica y registro de errores',
    run(db) {
      db.createObjectStore('kv');
      db.createObjectStore('legacyBackups', { autoIncrement: true });
      db.createObjectStore('errors', { autoIncrement: true });
    },
  },
];

export const SCHEMA_VERSION = MIGRATIONS.length;

/** Qué migraciones hay que aplicar para pasar de `from` a `to` (función pura, con pruebas). */
export function migrationsBetween(from: number, to: number): readonly Migration[] {
  return MIGRATIONS.filter((m) => m.version > from && m.version <= to);
}

export type Database = IDBPDatabase<ValidLanceDB>;

export function openDatabase(name: string = DB_NAME): Promise<Database> {
  return openDB<ValidLanceDB>(name, SCHEMA_VERSION, {
    upgrade(db, oldVersion, newVersion) {
      for (const migration of migrationsBetween(oldVersion, newVersion ?? SCHEMA_VERSION)) migration.run(db);
    },
  });
}

export const DEFAULT_SETTINGS: Settings = {
  hapticsEnabled: true,
  installHintDismissed: false,
  quality: 'auto',
  showFps: false,
};

export async function readKv<K extends KvKey>(db: Database, key: K): Promise<KvValues[K] | undefined> {
  return (await db.get('kv', key)) as KvValues[K] | undefined;
}

export async function writeKv<K extends KvKey>(db: Database, key: K, value: KvValues[K]): Promise<void> {
  await db.put('kv', value, key);
}

/**
 * Cuántas copias se guardan como máximo, sin contar la de la primera vez (esa no se borra nunca).
 * Al pasar de aquí se borran las más antiguas.
 */
export const MAX_LEGACY_BACKUPS = 10;
/** Cuántos errores se guardan como máximo en el registro local. */
export const MAX_ERRORS = 50;

export async function addLegacyBackup(db: Database, backup: LegacyBackup): Promise<void> {
  const tx = db.transaction('legacyBackups', 'readwrite');
  const existing = await tx.store.getAll();
  // La de la primera vez solo hay una (si cierras o recargas justo al abrir, no se repite).
  if (backup.reason === 'first-import' && existing.some((b) => b.reason === 'first-import')) {
    await tx.done;
    return;
  }
  await tx.store.add(backup);
  const keys = await tx.store.getAllKeys();
  const values = await tx.store.getAll();
  const removable = keys.filter((_, i) => values[i]?.reason !== 'first-import');
  for (const key of removable.slice(0, Math.max(0, removable.length - MAX_LEGACY_BACKUPS))) {
    await tx.store.delete(key);
  }
  await tx.done;
}

/** Todas las copias, de la más antigua a la más nueva. */
export async function listLegacyBackups(db: Database): Promise<StoredBackup[]> {
  const tx = db.transaction('legacyBackups', 'readonly');
  const [keys, values] = await Promise.all([tx.store.getAllKeys(), tx.store.getAll()]);
  await tx.done;
  return values.map((value, i) => ({ ...value, id: keys[i] ?? -1 }));
}

export async function getLegacyBackup(db: Database, id: number): Promise<LegacyBackup | undefined> {
  return db.get('legacyBackups', id);
}
