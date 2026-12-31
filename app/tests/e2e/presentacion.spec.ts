import AxeBuilder from '@axe-core/playwright';
import { expect, openWithClassicData, test } from './fixtures';

const snapshot = () =>
  Object.fromEntries(Object.keys(localStorage).map((key) => [key, localStorage.getItem(key)]));

test('el modo presentación no se ofrece en el móvil', async ({ page }, info) => {
  test.skip(info.project.name !== 'movil', 'Es la comprobación del móvil');
  await page.goto('./#/ajustes');
  await expect(page.getByRole('heading', { name: 'Calidad visual' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Modo presentación' })).toHaveCount(0);
});

for (const format of ['horizontal', 'vertical'] as const) {
  test(`presentación en ${format}: proyecto de ejemplo, sin controles y sin tocar tus datos`, async ({
    page,
  }, info) => {
    test.skip(info.project.name !== 'ordenador', 'Solo en ordenador');
    await openWithClassicData(page, '#/ajustes');
    const before = await page.evaluate(snapshot);
    const opener = page.getByRole('button', { name: `En ${format}` });
    await opener.click();

    const show = page.getByRole('dialog', { name: 'Presentación' });
    await expect(show).toBeFocused();
    await expect(show).toContainText('Esc para salir');
    const { violations } = await new AxeBuilder({ page }).include('.show-hint').analyze();
    expect(violations).toEqual([]);

    // El marco tiene la proporción pedida y cabe entero.
    const box = await page.locator('.show-frame').boundingBox();
    expect((box?.width ?? 0) / (box?.height ?? 1)).toBeCloseTo(format === 'horizontal' ? 16 / 9 : 9 / 16, 1);
    expect(box?.height).toBeLessThanOrEqual(801);

    await expect(show).toHaveClass(/is-playing/, { timeout: 20_000 });
    // Se queda quieta en cada pantalla mientras se comprueba.
    await page.keyboard.press('Space');
    const frame = page.frameLocator('.show-frame');
    await expect(frame.getByText('Proyecto de ejemplo')).toBeVisible();
    await expect(frame.locator('.inicio-phrase')).toBeVisible();
    await page.keyboard.press('ArrowRight');
    await expect(frame.getByText('Tu siguiente paso')).toBeVisible();
    // Ni barra, ni cabecera, ni botones de zoom; y no es tu proyecto.
    for (const control of ['.tabbar', '.topbar', '.tool'])
      await expect(frame.locator(control).first()).toBeHidden();
    await expect(frame.locator('.topbar-title')).toContainText('Ejemplo: Café en bici');
    await page.keyboard.press('ArrowLeft');
    await expect(frame.locator('.inicio-phrase')).toBeVisible();
    // Hacia atrás desde el principio se va al final: Orión, con su aviso de riesgo a la vista.
    await page.keyboard.press('ArrowLeft');
    await expect(frame.getByText(/Invertir tiene riesgo y puedes perder dinero/)).toBeInViewport();
    await expect(frame.getByText('Proyecto de ejemplo')).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(show).toHaveCount(0);
    await expect(opener).toBeFocused();
    await expect(page).toHaveURL(/#\/ajustes$/);
    expect(await page.evaluate(snapshot)).toEqual(before);
  });
}
