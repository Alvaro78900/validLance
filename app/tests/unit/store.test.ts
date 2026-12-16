import { describe, expect, it, vi } from 'vitest';
import { buildExport } from '../../src/storage/backup';
import { DEFAULT_SETTINGS } from '../../src/storage/db';
import * as db from '../../src/storage/db';
import {
  classicChanged,
  importMyData,
  initStore,
  legacyMeta,
  project,
  resetMyData,
  settings,
  status,
  updateSettings,
} from '../../src/state/store';
import { runToastAction, toasts } from '../../src/state/toasts';
import { FakeStorage, PANEL_V5, freshDbName } from './helpers';

describe('estado de la app', () => {
  it('al arrancar copia tu proyecto de la versión clásica', async () => {
    await initStore({ dbName: freshDbName(), storage: new FakeStorage({ lv_panel_v1: PANEL_V5 }) });
    expect(status.value).toBe('ready');
    expect(project.value?.name).toBe('Café en bici');
    expect(legacyMeta.value?.keyCount).toBe(1);
    expect(classicChanged.value).toBe(false);
  });

  it('importar un archivo avisa con «Deshacer», y deshacer lo deja como estaba', async () => {
    await initStore({ dbName: freshDbName(), storage: new FakeStorage({ lv_panel_v1: PANEL_V5 }) });
    const other = { name: 'Otra idea', pitch: 'p', audience: '', sector: '', modelId: null, ownerName: null };
    expect(await importMyData(JSON.stringify(buildExport(other, DEFAULT_SETTINGS, {})))).toBe(true);
    expect(project.value?.name).toBe('Otra idea');
    const toast = toasts.value.at(-1);
    expect(toast?.action?.label).toBe('Deshacer');
    if (toast) runToastAction(toast);
    await vi.waitFor(() => {
      expect(project.value?.name).toBe('Café en bici');
    });
  });

  it('un archivo que no vale no cambia nada y avisa', async () => {
    await initStore({ dbName: freshDbName(), storage: new FakeStorage({ lv_panel_v1: PANEL_V5 }) });
    expect(await importMyData('esto no es json')).toBe(false);
    expect(project.value?.name).toBe('Café en bici');
    expect(toasts.value.at(-1)?.tone).toBe('error');
  });

  it('borrar se puede deshacer y los ajustes se guardan', async () => {
    const name = freshDbName();
    await initStore({ dbName: name, storage: new FakeStorage({ lv_panel_v1: PANEL_V5 }) });
    await updateSettings({ hapticsEnabled: false });
    await resetMyData();
    expect(project.value).toBeNull();
    expect(settings.value).toEqual(DEFAULT_SETTINGS);
    const toast = toasts.value.at(-1);
    if (toast) runToastAction(toast);
    await vi.waitFor(() => {
      expect(project.value?.name).toBe('Café en bici');
    });
    expect(settings.value.hapticsEnabled).toBe(false);
  });

  it('si el navegador no deja guardar, sigue funcionando con tu proyecto de la clásica', async () => {
    const spy = vi.spyOn(db, 'openDatabase').mockRejectedValueOnce(new Error('bloqueado'));
    await initStore({ storage: new FakeStorage({ lv_panel_v1: PANEL_V5 }) });
    expect(status.value).toBe('memory');
    expect(project.value?.name).toBe('Café en bici');
    spy.mockRestore();
  });
});
