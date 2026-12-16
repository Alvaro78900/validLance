import { afterEach, describe, expect, it, vi } from 'vitest';
import { withModel, type PanelObject } from '../../src/classic/panel';
import * as db from '../../src/storage/db';
import {
  classic,
  fromPanel,
  project,
  restoreBackup,
  startClassicSync,
  writeClassic,
} from '../../src/state/classic';
import { initStore, listBackups } from '../../src/state/store';
import { runToastAction, toasts } from '../../src/state/toasts';
import { FakeStorage, PANEL_V5, freshDbName } from './helpers';

const lastToast = () => toasts.value.at(-1);
const toShop = fromPanel((panel: PanelObject) => withModel(panel, { id: 'shop' }, 42));
const texts = { done: 'Modelo guardado.', where: 'prueba' };
const modelIn = (storage: FakeStorage): unknown =>
  (JSON.parse(storage.getItem('lv_panel_v1') ?? '{}') as { mdl?: { id?: string } }).mdl?.id;

async function start(initial: Record<string, string> = { lv_panel_v1: PANEL_V5 }) {
  const storage = new FakeStorage(initial);
  await initStore({ dbName: freshDbName(), storage });
  return storage;
}

function storageEvent(storage: FakeStorage, url: string): void {
  window.dispatchEvent(
    new StorageEvent('storage', { key: 'lv_panel_v1', newValue: storage.getItem('lv_panel_v1'), url }),
  );
}

let stopSync: (() => void) | null = null;
afterEach(() => {
  stopSync?.();
  stopSync = null;
});

describe('escribir en los datos compartidos', () => {
  it('escribe en el formato de la clásica, sin tocar lo demás, y «Deshacer» lo deja como estaba', async () => {
    const storage = await start();
    expect(await writeClassic(toShop, texts)).toBe(true);
    expect(modelIn(storage)).toBe('shop');
    expect(project.value?.modelId).toBe('shop');
    const panel = JSON.parse(storage.getItem('lv_panel_v1') ?? '{}') as Record<string, unknown>;
    expect(panel['idea']).toEqual((JSON.parse(PANEL_V5) as Record<string, unknown>)['idea']);

    const toast = lastToast();
    expect(toast?.message).toBe('Modelo guardado.');
    expect(toast?.action?.label).toBe('Deshacer');
    if (toast) runToastAction(toast);
    await vi.waitFor(() => {
      expect(storage.getItem('lv_panel_v1')).toBe(PANEL_V5);
    });
    expect(lastToast()?.message).toBe('Deshecho: todo está como antes.');
  });

  it('antes de cada cambio hay una copia de lo que había (sin repetir copias iguales)', async () => {
    const storage = await start();
    await writeClassic(toShop, texts);
    // Lo de antes era igual que la copia de la primera vez: no se repite.
    expect((await listBackups()).map((b) => b.reason)).toEqual(['first-import']);
    await writeClassic(
      fromPanel((panel: PanelObject) => withModel(panel, { id: 'serv' }, 43)),
      texts,
    );
    const [latest] = await listBackups();
    expect(latest?.reason).toBe('before-write');
    expect(modelIn(new FakeStorage(latest?.entries))).toBe('shop');
    expect(modelIn(storage)).toBe('serv');
  });

  it('«Deshacer» no pisa un cambio hecho después', async () => {
    const storage = await start();
    await writeClassic(toShop, texts);
    const toast = lastToast();
    storage.setItem('lv_panel_v1', JSON.stringify({ ver: 5, mdl: { id: 'serv' } }));
    if (toast) runToastAction(toast);
    await vi.waitFor(() => {
      expect(lastToast()?.tone).toBe('error');
    });
    expect(modelIn(storage)).toBe('serv');
  });

  it('con los datos dañados no escribe y lo explica', async () => {
    const storage = await start({ lv_panel_v1: '{roto' });
    expect(classic.value.broken).toBe(true);
    expect(await writeClassic(toShop, texts)).toBe(false);
    expect(storage.getItem('lv_panel_v1')).toBe('{roto');
    expect(lastToast()?.message).toMatch(/dañados/);
  });

  it('si el navegador se queda sin espacio, no deja nada a medias', async () => {
    const storage = await start();
    storage.failOn = 'lv_v3_perfil_inicial';
    const build = fromPanel((panel) => withModel(panel, { id: 'shop' }, 1), { lv_v3_perfil_inicial: '{}' });
    expect(await writeClassic(build, texts)).toBe(false);
    expect(storage.getItem('lv_panel_v1')).toBe(PANEL_V5);
    expect(project.value?.modelId).toBe('saas');
  });

  it('dos cambios seguidos se hacen uno detrás de otro, sin perder ninguno', async () => {
    const storage = await start();
    const named = fromPanel((panel) => ({ ...panel, idea: { name: 'Otra', pitch: 'p' } }));
    await Promise.all([writeClassic(toShop, texts), writeClassic(named, texts)]);
    expect(modelIn(storage)).toBe('shop');
    expect(project.value?.name).toBe('Otra');
  });

  it('sin base de datos y con datos que proteger, no escribe (no podría hacer copia)', async () => {
    const spy = vi.spyOn(db, 'openDatabase').mockRejectedValueOnce(new Error('bloqueado'));
    const storage = new FakeStorage({ lv_panel_v1: PANEL_V5 });
    await initStore({ storage });
    expect(await writeClassic(toShop, texts)).toBe(false);
    expect(storage.getItem('lv_panel_v1')).toBe(PANEL_V5);
    spy.mockRestore();
  });

  it('sin base de datos pero sin nada que perder, sí escribe', async () => {
    const spy = vi.spyOn(db, 'openDatabase').mockRejectedValueOnce(new Error('bloqueado'));
    const storage = new FakeStorage();
    await initStore({ storage });
    expect(await writeClassic(toShop, texts)).toBe(true);
    expect(JSON.parse(storage.getItem('lv_panel_v1') ?? '{}')).toMatchObject({ ver: 5, mdl: { id: 'shop' } });
    spy.mockRestore();
  });
});

describe('otra pestaña abierta', () => {
  it('ve al momento lo que cambia otra pestaña', async () => {
    const storage = await start();
    stopSync = startClassicSync();
    storage.setItem('lv_panel_v1', JSON.stringify({ ver: 5, idea: { name: 'Desde la otra', pitch: 'p' } }));
    storageEvent(storage, 'http://localhost/validLance/');
    expect(project.value?.name).toBe('Desde la otra');
  });

  it('avisa si la clásica, abierta en otra pestaña, pisa lo que acabas de cambiar', async () => {
    const storage = await start();
    stopSync = startClassicSync();
    await writeClassic(toShop, texts);
    storage.setItem('lv_panel_v1', PANEL_V5);
    storageEvent(storage, 'http://localhost/validLance/');
    expect(lastToast()?.message).toMatch(/ha pisado/);
    expect(project.value?.modelId).toBe('saas');
  });

  it('después de ver a la clásica en otra pestaña, avisa al guardar para que la recargues', async () => {
    const storage = await start();
    stopSync = startClassicSync();
    storageEvent(storage, 'http://localhost/validLance/');
    await writeClassic(toShop, texts);
    expect(lastToast()?.message).toMatch(/recárgala/);
  });

  it('otra pestaña de la versión nueva no da ese aviso (siempre lee antes de escribir)', async () => {
    const storage = await start();
    stopSync = startClassicSync();
    storageEvent(storage, 'http://localhost/validLance/nueva/');
    await writeClassic(toShop, texts);
    expect(lastToast()?.message).toBe('Modelo guardado.');
  });
});

describe('recuperar una copia', () => {
  it('deja tu idea, tu modelo y tu perfil como en la copia, y se puede deshacer', async () => {
    const storage = await start({ lv_panel_v1: PANEL_V5, lv_xp_v1: '5' });
    await writeClassic(toShop, texts);
    storage.setItem('lv_xp_v1', '9');
    const first = (await listBackups()).find((b) => b.reason === 'first-import');
    expect(first).toBeDefined();

    expect(await restoreBackup(first?.id ?? -1)).toBe(true);
    expect(storage.getItem('lv_panel_v1')).toBe(PANEL_V5);
    // Solo se reponen las claves compartidas: el resto de la clásica sigue como estaba.
    expect(storage.getItem('lv_xp_v1')).toBe('9');

    const toast = lastToast();
    if (toast) runToastAction(toast);
    await vi.waitFor(() => {
      expect(modelIn(storage)).toBe('shop');
    });
  });

  it('una copia que ya no existe no cambia nada', async () => {
    const storage = await start();
    expect(await restoreBackup(9999)).toBe(false);
    expect(storage.getItem('lv_panel_v1')).toBe(PANEL_V5);
  });
});
