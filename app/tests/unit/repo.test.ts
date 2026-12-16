import { describe, expect, it } from 'vitest';
import { buildExport } from '../../src/storage/backup';
import { DEFAULT_SETTINGS, listLegacyBackups, openDatabase, readKv } from '../../src/storage/db';
import {
  applyImportFile,
  importClassic,
  loadState,
  resetNewData,
  saveSettings,
  undoLast,
} from '../../src/storage/repo';
import { collectLegacy } from '../../src/storage/legacy';
import { FakeStorage, PANEL_V5, freshDbName } from './helpers';

describe('primera vez que se abre la versión nueva', () => {
  it('copia los datos de la clásica, hace una copia previa y no toca la clásica', async () => {
    const db = await openDatabase(freshDbName());
    const storage = new FakeStorage({ lv_panel_v1: PANEL_V5, lv_xp_v1: '{"xp":10}' });
    const before = storage.snapshot();

    const state = await loadState(db, storage);

    expect(state.project?.name).toBe('Café en bici');
    expect(state.legacyMeta?.keyCount).toBe(2);
    expect(state.classicChanged).toBe(false);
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
    expect(state).toEqual({
      project: null,
      settings: DEFAULT_SETTINGS,
      legacyMeta: null,
      classicChanged: false,
      undo: null,
    });
    expect(await listLegacyBackups(db)).toHaveLength(0);
    db.close();
  });
});

describe('volver a abrir', () => {
  it('no vuelve a copiar si la clásica no ha cambiado', async () => {
    const db = await openDatabase(freshDbName());
    const storage = new FakeStorage({ lv_panel_v1: PANEL_V5 });
    await loadState(db, storage);
    const second = await loadState(db, storage);
    expect(second.classicChanged).toBe(false);
    expect(await listLegacyBackups(db)).toHaveLength(1);
    db.close();
  });

  it('avisa si la clásica ha cambiado y «Traer cambios» los copia', async () => {
    const db = await openDatabase(freshDbName());
    const storage = new FakeStorage({ lv_panel_v1: PANEL_V5 });
    await loadState(db, storage);
    const panel = JSON.parse(PANEL_V5) as { idea: { name: string } };
    panel.idea.name = 'Café en patinete';
    storage.setItem('lv_panel_v1', JSON.stringify(panel));

    const second = await loadState(db, storage);
    expect(second.classicChanged).toBe(true);
    expect(second.project?.name).toBe('Café en bici');

    const { project } = await importClassic(db, collectLegacy(storage), 'reimport');
    expect(project?.name).toBe('Café en patinete');
    expect((await loadState(db, storage)).classicChanged).toBe(false);
    expect(await listLegacyBackups(db)).toHaveLength(2);
    db.close();
  });

  it('si la clásica ya no tiene proyecto, se conserva el de la nueva', async () => {
    const db = await openDatabase(freshDbName());
    await loadState(db, new FakeStorage({ lv_panel_v1: PANEL_V5 }));
    const { project } = await importClassic(
      db,
      collectLegacy(new FakeStorage({ lv_xp_v1: '1' })),
      'reimport',
    );
    expect(project?.name).toBe('Café en bici');
    db.close();
  });
});

describe('importar, borrar y deshacer', () => {
  it('importar un archivo se puede deshacer', async () => {
    const db = await openDatabase(freshDbName());
    await loadState(db, new FakeStorage({ lv_panel_v1: PANEL_V5 }));
    const otro = { name: 'Otra idea', pitch: 'p', audience: '', sector: '', modelId: null, ownerName: null };
    await applyImportFile(
      db,
      buildExport(otro, { hapticsEnabled: false, installHintDismissed: false }, { lv_a: '1' }),
    );
    expect((await readKv(db, 'project'))?.name).toBe('Otra idea');
    expect((await listLegacyBackups(db)).at(-1)?.reason).toBe('imported-file');

    const undone = await undoLast(db);
    expect(undone?.reason).toBe('import');
    expect((await readKv(db, 'project'))?.name).toBe('Café en bici');
    expect(await readKv(db, 'settings')).toEqual(DEFAULT_SETTINGS);
    expect(await undoLast(db)).toBeNull();
    db.close();
  });

  it('borrar los datos nuevos se puede deshacer y no toca las copias', async () => {
    const db = await openDatabase(freshDbName());
    await loadState(db, new FakeStorage({ lv_panel_v1: PANEL_V5 }));
    await saveSettings(db, { hapticsEnabled: false, installHintDismissed: false });
    await resetNewData(db);
    expect(await readKv(db, 'project')).toBeNull();
    expect(await readKv(db, 'settings')).toEqual(DEFAULT_SETTINGS);
    expect(await listLegacyBackups(db)).toHaveLength(1);

    await undoLast(db);
    expect((await readKv(db, 'project'))?.name).toBe('Café en bici');
    expect(await readKv(db, 'settings')).toEqual({ hapticsEnabled: false, installHintDismissed: false });
    db.close();
  });
});
