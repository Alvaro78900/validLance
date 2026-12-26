import { describe, expect, it } from 'vitest';
import {
  MAX_LEGACY_BACKUPS,
  MIGRATIONS,
  DEFAULT_SETTINGS,
  SCHEMA_VERSION,
  addLegacyBackup,
  getLegacyBackup,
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
    await writeKv(db, 'settings', {
      ...DEFAULT_SETTINGS,
      hapticsEnabled: false,
      installHintDismissed: false,
    });
    db.close();
    const again = await openDatabase(name);
    expect(await readKv(again, 'settings')).toEqual({
      ...DEFAULT_SETTINGS,
      hapticsEnabled: false,
      installHintDismissed: false,
    });
    again.close();
  });
});

describe('copias de la versión clásica', () => {
  it(`guarda la de la primera vez para siempre y las ${String(MAX_LEGACY_BACKUPS)} últimas`, async () => {
    const db = await openDatabase(freshDbName());
    await addLegacyBackup(db, { takenAt: 'primera', entries: {}, fingerprint: 'f', reason: 'first-import' });
    for (let i = 0; i < MAX_LEGACY_BACKUPS + 3; i++) {
      await addLegacyBackup(db, {
        takenAt: String(i),
        entries: {},
        fingerprint: 'f',
        reason: 'before-write',
      });
    }
    const list = await listLegacyBackups(db);
    expect(list).toHaveLength(MAX_LEGACY_BACKUPS + 1);
    expect(list[0]?.takenAt).toBe('primera');
    expect(list[1]?.takenAt).toBe('3');
    expect(list.at(-1)?.takenAt).toBe(String(MAX_LEGACY_BACKUPS + 2));
    db.close();
  });

  it('la de la primera vez nunca se repite (por ejemplo, si recargas justo al abrir)', async () => {
    const db = await openDatabase(freshDbName());
    await addLegacyBackup(db, { takenAt: 'a', entries: {}, fingerprint: 'f', reason: 'first-import' });
    await addLegacyBackup(db, { takenAt: 'b', entries: {}, fingerprint: 'f', reason: 'first-import' });
    expect((await listLegacyBackups(db)).map((b) => b.takenAt)).toEqual(['a']);
    db.close();
  });

  it('cada copia tiene su número para poder recuperarla', async () => {
    const db = await openDatabase(freshDbName());
    await addLegacyBackup(db, {
      takenAt: 'a',
      entries: { lv_a: '1' },
      fingerprint: 'f',
      reason: 'before-write',
    });
    const [first] = await listLegacyBackups(db);
    expect(first).toBeDefined();
    expect(await getLegacyBackup(db, first?.id ?? -1)).toEqual({
      takenAt: 'a',
      entries: { lv_a: '1' },
      fingerprint: 'f',
      reason: 'before-write',
    });
    db.close();
  });
});
