/**
 * Base de datos local (IndexedDB) de la versión nueva.
 *
 * Cada cambio de estructura es una migración numerada. Nunca se edita una migración ya publicada:
 * se añade la siguiente. Así nadie pierde datos al actualizar.
 */
import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { LegacySnapshot, Project } from './legacy';

export interface Settings {
  /** Vibración corta al tocar (solo en móviles que la tienen). */
  readonly hapticsEnabled: boolean;
  /** La persona ya cerró la tarjeta de «Instala la app». */
  readonly installHintDismissed: boolean;
}

export interface LegacyMeta {
  readonly importedAt: string;
  readonly fingerprint: string;
  readonly keyCount: number;
}

export interface LegacyBackup extends LegacySnapshot {
  readonly fingerprint: string;
  readonly reason: 'first-import' | 'reimport' | 'imported-file';
}

export interface ErrorEntry {
  readonly at: string;
  readonly where: string;
  readonly message: string;
  readonly stack: string;
}

/** Lo que había antes de importar un archivo o de borrar, para poder deshacerlo. */
export interface UndoState {
  readonly savedAt: string;
  readonly reason: 'import' | 'reset';
  readonly project: Project | null;
  readonly settings: Settings;
}

export interface KvValues {
  project: Project | null;
  settings: Settings;
  legacyMeta: LegacyMeta | null;
  undo: UndoState | null;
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

export const DEFAULT_SETTINGS: Settings = { hapticsEnabled: true, installHintDismissed: false };

export async function readKv<K extends KvKey>(db: Database, key: K): Promise<KvValues[K] | undefined> {
  return (await db.get('kv', key)) as KvValues[K] | undefined;
}

export async function writeKv<K extends KvKey>(db: Database, key: K, value: KvValues[K]): Promise<void> {
  await db.put('kv', value, key);
}

/** Cuántas copias de la versión clásica se guardan como máximo (las más antiguas se borran). */
export const MAX_LEGACY_BACKUPS = 5;
/** Cuántos errores se guardan como máximo en el registro local. */
export const MAX_ERRORS = 50;

export async function addLegacyBackup(db: Database, backup: LegacyBackup): Promise<void> {
  const tx = db.transaction('legacyBackups', 'readwrite');
  await tx.store.add(backup);
  const keys = await tx.store.getAllKeys();
  for (const key of keys.slice(0, Math.max(0, keys.length - MAX_LEGACY_BACKUPS))) await tx.store.delete(key);
  await tx.done;
}

export async function listLegacyBackups(db: Database): Promise<LegacyBackup[]> {
  return db.getAll('legacyBackups');
}
