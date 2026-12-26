import { describe, expect, it } from 'vitest';
import { buildExport } from '../../src/storage/backup';
import { DEFAULT_SETTINGS, listLegacyBackups, openDatabase, readKv } from '../../src/storage/db';
import { applyImportFile, loadState, resetNewData, saveBackup, saveSettings } from '../../src/storage/repo';
import { collectLegacy } from '../../src/storage/legacy';
import { FakeStorage, PANEL_V5, freshDbName } from './helpers';

describe('primera vez que se abre la versión nueva', () => {
  it('guarda una copia de los datos de la clásica y no la toca', async () => {
    const db = await openDatabase(freshDbName());
    const storage = new FakeStorage({ lv_panel_v1: PANEL_V5, lv_xp_v1: '{"xp":10}' });
    const before = storage.snapshot();

    const state = await loadState(db, storage);

    expect(state.legacyMeta?.keyCount).toBe(2);
    const backups = await listLegacyBackups(db);
    expect(backups).toHaveLength(1);
    expect(backups[0]?.reason).toBe('first-import');
    expect(backups[0]?.entries).toEqual(before);
    expect(storage.snapshot()).toEqual(before);
    db.close();
  });

  it('sin datos clásicos empieza vacía y con los ajustes por defecto', async () => {
    const db = await openDatabase(freshDbName());
    const state = await loadState(db, new FakeStorage());
    expect(state).toEqual({ settings: DEFAULT_SETTINGS, legacyMeta: null });
    expect(await listLegacyBackups(db)).toHaveLength(0);
    db.close();
  });

  it('al volver a abrir no repite la copia de la primera vez', async () => {
    const db = await openDatabase(freshDbName());
    const storage = new FakeStorage({ lv_panel_v1: PANEL_V5 });
    await loadState(db, storage);
    storage.setItem('lv_xp_v1', '2');
    await loadState(db, storage);
    expect(await listLegacyBackups(db)).toHaveLength(1);
    db.close();
  });
});

describe('copias antes de escribir', () => {
  it('no repite una copia idéntica a la anterior', async () => {
    const db = await openDatabase(freshDbName());
    const storage = new FakeStorage({ lv_panel_v1: PANEL_V5 });
    await loadState(db, storage);
    await saveBackup(db, collectLegacy(storage), 'before-write');
    expect(await listLegacyBackups(db)).toHaveLength(1);
    storage.setItem('lv_panel_v1', '{"ver":5}');
    await saveBackup(db, collectLegacy(storage), 'before-write');
    const list = await listLegacyBackups(db);
    expect(list.map((b) => b.reason)).toEqual(['first-import', 'before-write']);
    db.close();
  });

  it('en cambios pequeños (marcar pasos) reutiliza una copia de hace menos de 10 minutos', async () => {
    const db = await openDatabase(freshDbName());
    const storage = new FakeStorage({ lv_panel_v1: PANEL_V5 });
    await loadState(db, storage);
    const at = (time: string) => new Date(`2026-12-17T${time}:00Z`);
    const small = { reuseRecentMs: 10 * 60 * 1000 };
    storage.setItem('lv_panel_v1', '{"ver":5,"a":1}');
    await saveBackup(db, collectLegacy(storage, at('10:00')), 'before-write');
    storage.setItem('lv_panel_v1', '{"ver":5,"a":2}');
    await saveBackup(db, collectLegacy(storage, at('10:05')), 'before-write', small);
    expect(await listLegacyBackups(db)).toHaveLength(2);
    storage.setItem('lv_panel_v1', '{"ver":5,"a":3}');
    await saveBackup(db, collectLegacy(storage, at('10:20')), 'before-write', small);
    expect(await listLegacyBackups(db)).toHaveLength(3);
    db.close();
  });

  it('apunta la fecha de la primera copia aunque no hubiera datos al abrir', async () => {
    const db = await openDatabase(freshDbName());
    await loadState(db, new FakeStorage());
    const storage = new FakeStorage({ lv_panel_v1: PANEL_V5 });
    const meta = await saveBackup(
      db,
      collectLegacy(storage, new Date('2026-12-01T10:00:00Z')),
      'before-write',
    );
    expect(meta.importedAt).toBe('2026-12-01T10:00:00.000Z');
    expect(await readKv(db, 'legacyMeta')).toEqual(meta);
    db.close();
  });
});

describe('importar y borrar', () => {
  it('importar guarda los ajustes, copia los datos clásicos del archivo y devuelve los de antes', async () => {
    const db = await openDatabase(freshDbName());
    await loadState(db, new FakeStorage({ lv_panel_v1: PANEL_V5 }));
    const previous = await applyImportFile(
      db,
      buildExport(
        null,
        { ...DEFAULT_SETTINGS, hapticsEnabled: false, installHintDismissed: false },
        { lv_a: '1' },
      ),
    );
    expect(previous).toEqual(DEFAULT_SETTINGS);
    expect(await readKv(db, 'settings')).toEqual({
      ...DEFAULT_SETTINGS,
      hapticsEnabled: false,
      installHintDismissed: false,
    });
    expect((await listLegacyBackups(db)).at(-1)?.reason).toBe('imported-file');
    db.close();
  });

  it('borrar deja los ajustes por defecto, devuelve los de antes y no toca las copias', async () => {
    const db = await openDatabase(freshDbName());
    await loadState(db, new FakeStorage({ lv_panel_v1: PANEL_V5 }));
    await saveSettings(db, { ...DEFAULT_SETTINGS, hapticsEnabled: false, installHintDismissed: true });
    const previous = await resetNewData(db);
    expect(previous).toEqual({ ...DEFAULT_SETTINGS, hapticsEnabled: false, installHintDismissed: true });
    expect(await readKv(db, 'settings')).toEqual(DEFAULT_SETTINGS);
    expect(await listLegacyBackups(db)).toHaveLength(1);
    db.close();
  });
});
