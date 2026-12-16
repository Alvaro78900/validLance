import { readFile } from 'node:fs/promises';
import { CLASSIC_DATA, expect, openWithClassicData, test } from './fixtures';

test('exportar descarga un archivo sin claves ni sesión', async ({ page }) => {
  await openWithClassicData(page, '#/ajustes');
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exportar mis datos' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^validlance-mis-datos-\d{4}-\d{2}-\d{2}\.json$/);
  const text = await readFile(await download.path(), 'utf8');
  const file = JSON.parse(text) as {
    app: string;
    data: { project: { name: string }; legacy: Record<string, string> };
  };
  expect(file.app).toBe('validlance');
  expect(file.data.project.name).toBe('Café en bici');
  expect(file.data.legacy['vlc_cuenta_v1']).toBeUndefined();
  expect(text).not.toContain('AIzaFAKE');
  expect(text).not.toContain('sesion-de-mentira');
  expect(Object.keys(file.data.legacy).sort()).toEqual(['lv_brain_v1', 'lv_panel_v1', 'lv_xp_v1']);
  await expect(page.getByText('Archivo descargado. No lleva tus claves ni tu sesión.')).toBeVisible();
  // Y la versión clásica sigue teniendo su clave (no se toca nada).
  expect(await page.evaluate(() => localStorage.getItem('lv_brain_v1'))).toBe(CLASSIC_DATA['lv_brain_v1']);
});

test('importar un archivo y deshacerlo', async ({ page }) => {
  await openWithClassicData(page, '#/ajustes');
  const file = {
    app: 'validlance',
    format: 1,
    exportedAt: '2026-12-01T10:00:00.000Z',
    data: {
      project: { name: 'Huerto urbano', pitch: 'Kits para huertos en balcones', audience: '', sector: '' },
      settings: { hapticsEnabled: true },
      legacy: {},
    },
  };
  await page.locator('input[type=file]').setInputFiles({
    name: 'copia.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(file)),
  });
  const toast = page.getByRole('status').filter({ hasText: 'Datos importados.' });
  await expect(toast).toBeVisible();
  await page.getByRole('button', { name: 'Volver' }).click();
  await expect(page.getByRole('heading', { name: 'Huerto urbano' })).toBeVisible();
  await toast.getByRole('button', { name: 'Deshacer' }).click();
  await expect(page.getByRole('heading', { name: 'Café en bici' })).toBeVisible();
});

test('un archivo que no es de ValidLance se rechaza con un mensaje claro', async ({ page }) => {
  await openWithClassicData(page, '#/ajustes');
  await page.locator('input[type=file]').setInputFiles({
    name: 'otra.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"hola":1}'),
  });
  await expect(
    page.getByRole('alert').filter({ hasText: 'Ese archivo no es una copia de ValidLance.' }),
  ).toBeVisible();
});

test('borrar pide confirmación en una hoja que se cierra con «atrás», y se puede deshacer', async ({
  page,
}) => {
  await openWithClassicData(page, '#/ajustes');
  await page.getByRole('button', { name: 'Borrar datos de esta versión' }).click();
  const sheet = page.getByRole('dialog', { name: '¿Borrar los datos de la versión nueva?' });
  await expect(sheet).toBeVisible();
  await page.goBack();
  await expect(sheet).toBeHidden();
  await expect(page).toHaveURL(/#\/ajustes$/);

  await page.getByRole('button', { name: 'Borrar datos de esta versión' }).click();
  await sheet.getByRole('button', { name: 'Sí, borrar' }).click();
  const toast = page.getByRole('status').filter({ hasText: 'He borrado los datos de la versión nueva.' });
  await expect(toast).toBeVisible();
  await toast.getByRole('button', { name: 'Deshacer' }).click();
  await page.getByRole('button', { name: 'Volver' }).click();
  await expect(page.getByRole('heading', { name: 'Café en bici' })).toBeVisible();
});

test('la hoja se cierra deslizando hacia abajo y con Escape', async ({ page }) => {
  await openWithClassicData(page, '#/ajustes');
  const open = page.getByRole('button', { name: 'Borrar datos de esta versión' });
  const sheet = page.getByRole('dialog');
  await open.click();
  await expect(sheet).toBeVisible();
  const head = sheet.locator('.sheet-head');
  const box = await head.boundingBox();
  if (!box) throw new Error('sin cabecera');
  await page.mouse.move(box.x + box.width / 2, box.y + 10);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, box.y + 70, { steps: 4 });
  await page.mouse.move(box.x + box.width / 2, box.y + 200, { steps: 4 });
  await page.mouse.up();
  await expect(sheet).toBeHidden();

  await open.click();
  await expect(sheet).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
  await expect(open).toBeFocused();
});

test('vibración: el ajuste se guarda', async ({ page }) => {
  await page.goto('./#/ajustes');
  const toggle = page.getByRole('switch', { name: 'Vibración al tocar' });
  if (await toggle.isDisabled()) test.skip(true, 'Este navegador no permite vibrar');
  await expect(toggle).toBeChecked();
  await toggle.uncheck();
  await expect(toggle).not.toBeChecked();
  // Espera a que se guarde en la base de datos del navegador antes de recargar.
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          new Promise<unknown>((resolve) => {
            const open = indexedDB.open('validlance');
            open.onsuccess = () => {
              const get = open.result.transaction('kv').objectStore('kv').get('settings');
              get.onsuccess = () => {
                resolve((get.result as { hapticsEnabled?: boolean } | undefined)?.hapticsEnabled);
                open.result.close();
              };
            };
          }),
      ),
    )
    .toBe(false);
  await page.reload();
  await expect(page.getByRole('switch', { name: 'Vibración al tocar' })).not.toBeChecked();
});
