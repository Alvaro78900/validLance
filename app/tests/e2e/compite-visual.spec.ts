/** La parte visual de Compite: la capa de energía, la espiral y los competidores como grupos de puntos. */
import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, openWithClassicData, test } from './fixtures';

const RIVALS = [
  { id: 'a', name: 'Tostador Uno', price: 24, type: 'direct', good: 'Buen café', bad: 'Tarda en llegar' },
  { id: 'b', name: 'Máquinas Dos', price: 39 },
  { id: 'c', name: 'Cafetería Tres' },
];

const withRivals = async (page: Page, sheet: readonly object[]) => {
  await page.evaluate((list) => {
    const panel = JSON.parse(localStorage.getItem('lv_panel_v1') ?? '{}') as Record<string, object>;
    panel['compite'] = { ...panel['compite'], sheet: list };
    localStorage.setItem('lv_panel_v1', JSON.stringify(panel));
  }, sheet);
  await page.reload();
};

const live = async (page: Page) => {
  await page.goto('./#/ajustes');
  await page
    .getByRole('group', { name: 'Movimiento y calidad' })
    .getByRole('button', { name: 'Ligero' })
    .click();
};

const map = (page: Page) => page.getByRole('group', { name: 'Mapa de tus competidores' });

test('sin movimiento: el mapa se recorre con el teclado, enseña lo apuntado y lleva a la ficha', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openWithClassicData(page, '#/ruta/analisis');
  await withRivals(page, RIVALS);
  await expect(map(page).getByRole('button')).toHaveCount(3);
  // Los nombres quedan dentro del mapa y se pueden tocar.
  const stage = await map(page).boundingBox();
  for (const name of await map(page).getByRole('button').all()) {
    const box = await name.boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(44);
    expect(box?.height).toBeGreaterThanOrEqual(44);
    expect(box?.x).toBeGreaterThanOrEqual((stage?.x ?? 0) - 1);
    expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual((stage?.x ?? 0) + (stage?.width ?? 0) + 1);
  }
  await map(page).getByRole('button', { name: 'Tostador Uno' }).focus();
  await page.keyboard.press('Enter');
  const sheet = page.getByRole('dialog', { name: 'Tostador Uno' });
  await expect(sheet.getByText('Tarda en llegar')).toBeVisible();
  await expect(sheet.getByRole('term')).toHaveCount(4);
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(violations).toEqual([]);

  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
  await expect(map(page).getByRole('button', { name: 'Tostador Uno' })).toBeFocused();

  // De quien no has apuntado nada, se dice.
  await map(page).getByRole('button', { name: 'Cafetería Tres' }).click();
  await expect(page.getByText('Todavía no has apuntado nada de este competidor.')).toBeVisible();
  await page.getByRole('button', { name: 'Abrir su ficha' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page).toHaveURL(/competidores/);
});

test('sin competidores no hay mapa ni puntos inventados', async ({ page }) => {
  await openWithClassicData(page, '#/ruta/analisis');
  await withRivals(page, []);
  await expect(page.getByRole('heading', { level: 2, name: 'Tu competencia', exact: true })).toBeVisible();
  await expect(map(page)).toHaveCount(0);
});

test('con movimiento: la capa se analiza, un toque lo salta, y se viaja hasta un competidor', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await openWithClassicData(page, '#/ruta');
  await withRivals(page, RIVALS);
  await live(page);
  await page.goto('./#/ruta/compite');
  await expect(page.locator('.sp.is-live')).toBeVisible();
  await expect(page.locator('canvas.backdrop')).toHaveClass(/is-vivo/);

  // Arrastrar gira la capa: no empieza el análisis.
  const orb = page.getByRole('button', { name: 'Analizar mi competencia' });
  const box = (await orb.boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 };
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 60, y, { steps: 4 });
  await page.mouse.up();
  await expect(page.getByText('Toca la capa de energía para empezar')).toBeVisible();
  await expect(page.getByRole('textbox')).toHaveCount(0);

  await orb.click();
  await page
    .getByRole('textbox')
    .fill('Café en bici. Mi cliente ideal son oficinas pequeñas. Cobraría 25 € al mes.');
  await page.getByRole('button', { name: 'Seguir' }).click();
  await expect(page.getByText('Analizando tu competencia…')).toBeVisible();
  await page.locator('.sp-galaxy').click();
  await expect(page.getByRole('link', { name: /^Público/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /^Precio/ })).toBeVisible();

  await page.getByRole('button', { name: 'Ver análisis completo' }).click();
  const name = map(page).getByRole('button', { name: 'Tostador Uno' });
  await name.click();
  await expect(page.getByRole('dialog', { name: 'Tostador Uno' })).toBeVisible();
  await expect(map(page).locator('.rivals-fact')).toHaveCount(4);
  await page.keyboard.press('Escape');
  await expect(map(page).locator('.rivals-fact')).toHaveCount(0);
  await expect(name).toBeVisible();
  // Volver a Compite deja la espiral abierta, sin repetir el análisis.
  await page.goBack();
  await expect(page.locator('.sp.is-done.is-live')).toBeVisible();
  expect(errors).toEqual([]);
});
