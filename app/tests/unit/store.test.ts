import { describe, expect, it, vi } from 'vitest';
import { buildExport } from '../../src/storage/backup';
import { DEFAULT_SETTINGS } from '../../src/storage/db';
import * as db from '../../src/storage/db';
import { project } from '../../src/state/classic';
import {
  importMyData,
  initStore,
  legacyMeta,
  listBackups,
  resetMyData,
  settings,
  status,
  updateSettings,
} from '../../src/state/store';
import { runToastAction, toasts } from '../../src/state/toasts';
import { FakeStorage, PANEL_V5, freshDbName } from './helpers';

const lastToast = () => toasts.value.at(-1);

describe('estado de la app', () => {
  it('al arrancar lee tu proyecto de los datos compartidos y guarda la primera copia', async () => {
    await initStore({ dbName: freshDbName(), storage: new FakeStorage({ lv_panel_v1: PANEL_V5 }) });
    expect(status.value).toBe('ready');
    expect(project.value?.name).toBe('Café en bici');
    expect(legacyMeta.value?.keyCount).toBe(1);
    expect((await listBackups()).map((b) => b.reason)).toEqual(['first-import']);
  });

  it('importar un archivo trae tu proyecto y tus ajustes, y «Deshacer» lo deja como estaba', async () => {
    const storage = new FakeStorage({ lv_panel_v1: PANEL_V5 });
    await initStore({ dbName: freshDbName(), storage });
    const otherPanel = JSON.stringify({ ver: 5, idea: { name: 'Otra idea', pitch: 'p' } });
    const file = buildExport(
      null,
      { ...DEFAULT_SETTINGS, hapticsEnabled: false, installHintDismissed: false },
      {
        lv_panel_v1: otherPanel,
      },
    );
    expect(await importMyData(JSON.stringify(file))).toBe(true);
    expect(project.value?.name).toBe('Otra idea');
    expect(storage.getItem('lv_panel_v1')).toBe(otherPanel);
    expect(settings.value.hapticsEnabled).toBe(false);
    // La copia de antes de escribir coincide con la de la primera vez, así que no se repite.
    expect((await listBackups()).map((b) => b.reason)).toEqual(['imported-file', 'first-import']);

    const toast = lastToast();
    expect(toast?.action?.label).toBe('Deshacer');
    if (toast) runToastAction(toast);
    await vi.waitFor(() => {
      expect(project.value?.name).toBe('Café en bici');
    });
    expect(storage.getItem('lv_panel_v1')).toBe(PANEL_V5);
    expect(settings.value).toEqual(DEFAULT_SETTINGS);
  });

  it('un archivo que no vale no cambia nada y avisa', async () => {
    await initStore({ dbName: freshDbName(), storage: new FakeStorage({ lv_panel_v1: PANEL_V5 }) });
    expect(await importMyData('esto no es json')).toBe(false);
    expect(project.value?.name).toBe('Café en bici');
    expect(lastToast()?.tone).toBe('error');
  });

  it('un archivo con el proyecto dañado no cambia nada', async () => {
    const storage = new FakeStorage({ lv_panel_v1: PANEL_V5 });
    await initStore({ dbName: freshDbName(), storage });
    const file = buildExport(null, DEFAULT_SETTINGS, { lv_panel_v1: '{roto' });
    expect(await importMyData(JSON.stringify(file))).toBe(false);
    expect(storage.getItem('lv_panel_v1')).toBe(PANEL_V5);
    expect(lastToast()?.tone).toBe('error');
  });

  it('borrar solo quita los ajustes de la nueva (tu proyecto compartido sigue) y se puede deshacer', async () => {
    const storage = new FakeStorage({ lv_panel_v1: PANEL_V5 });
    await initStore({ dbName: freshDbName(), storage });
    await updateSettings({ hapticsEnabled: false });
    await resetMyData();
    expect(settings.value).toEqual(DEFAULT_SETTINGS);
    expect(project.value?.name).toBe('Café en bici');
    expect(storage.getItem('lv_panel_v1')).toBe(PANEL_V5);
    const toast = lastToast();
    if (toast) runToastAction(toast);
    await vi.waitFor(() => {
      expect(settings.value.hapticsEnabled).toBe(false);
    });
  });

  it('si el navegador no deja guardar, sigue funcionando con tu proyecto compartido', async () => {
    const spy = vi.spyOn(db, 'openDatabase').mockRejectedValueOnce(new Error('bloqueado'));
    await initStore({ storage: new FakeStorage({ lv_panel_v1: PANEL_V5 }) });
    expect(status.value).toBe('memory');
    expect(project.value?.name).toBe('Café en bici');
    expect(await listBackups()).toEqual([]);
    spy.mockRestore();
  });
});
