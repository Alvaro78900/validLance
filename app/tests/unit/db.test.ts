import { describe, expect, it } from 'vitest';
import {
  MAX_LEGACY_BACKUPS,
  MIGRATIONS,
  SCHEMA_VERSION,
  addLegacyBackup,
  listLegacyBackups,
  migrationsBetween,
  openDatabase,
  readKv,
  writeKv,
} from '../../src/storage/db';
import { freshDbName } from './helpers';

describe('migraciones', () => {
  it('están numeradas seguidas desde 1', () => {
    MIGRATIONS.forEach((m, i) => {
      expect(m.version).toBe(i + 1);
    });
    expect(SCHEMA_VERSION).toBe(MIGRATIONS.length);
  });

  it('de cero a la última se aplican todas, y de la última a la última ninguna', () => {
    expect(migrationsBetween(0, SCHEMA_VERSION)).toHaveLength(SCHEMA_VERSION);
    expect(migrationsBetween(SCHEMA_VERSION, SCHEMA_VERSION)).toHaveLength(0);
  });

  it('crea los almacenes al abrir por primera vez', async () => {
    const db = await openDatabase(freshDbName());
    expect([...db.objectStoreNames].sort()).toEqual(['errors', 'kv', 'legacyBackups']);
    db.close();
  });

  it('volver a abrir no borra lo guardado', async () => {
    const name = freshDbName();
    const db = await openDatabase(name);
    await writeKv(db, 'settings', { hapticsEnabled: false, installHintDismissed: false });
    db.close();
    const again = await openDatabase(name);
    expect(await readKv(again, 'settings')).toEqual({ hapticsEnabled: false, installHintDismissed: false });
    again.close();
  });
});

describe('copias de la versión clásica', () => {
  it(`guarda como máximo ${String(MAX_LEGACY_BACKUPS)} y borra las más antiguas`, async () => {
    const db = await openDatabase(freshDbName());
    for (let i = 0; i < MAX_LEGACY_BACKUPS + 3; i++) {
      await addLegacyBackup(db, { takenAt: String(i), entries: {}, fingerprint: 'f', reason: 'reimport' });
    }
    const list = await listLegacyBackups(db);
    expect(list).toHaveLength(MAX_LEGACY_BACKUPS);
    expect(list[0]?.takenAt).toBe('3');
    expect(list.at(-1)?.takenAt).toBe(String(MAX_LEGACY_BACKUPS + 2));
    db.close();
  });
});
