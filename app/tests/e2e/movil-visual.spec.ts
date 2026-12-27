import { expect, openWithClassicData, test, waitForApp } from './fixtures';

// eslint-disable-next-line no-empty-pattern
test.beforeEach(({}, info) => {
  test.skip(info.project.name !== 'movil', 'Es la versión para móvil');
});

test('Inicio: la imagen está desde el principio y el vídeo aparece encima, sin motor ni partículas', async ({
  page,
}) => {
  const engine: string[] = [];
  page.on('request', (r) => {
    if (/assets\/engine/.test(r.url())) engine.push(r.url());
  });
  await page.goto('./');
  await waitForApp(page);
  await expect(page.locator('.film--v img')).toBeVisible();
  await expect(page.locator('.film--v.is-playing')).toBeVisible();
  const at = () => page.locator('.film--v video').evaluate((v: HTMLVideoElement) => v.currentTime);
  const before = await at();
  await expect.poll(at).not.toBe(before);
  expect(await page.locator('.film--v video').evaluate((v: HTMLVideoElement) => [v.muted, v.loop])).toEqual([
    true,
    true,
  ]);
  expect(engine).toEqual([]);
});

test('Tu proyecto: nada se corta ni se sale, y ningún nombre pisa a otro', async ({ page }) => {
  await openWithClassicData(page, '#/proyecto');
  await expect(page.locator('.film--agujero.is-playing')).toBeVisible();
  for (const [width, height] of [
    [390, 664],
    [390, 844],
    [360, 640],
    [430, 740],
  ] as const) {
    await page.setViewportSize({ width, height });
    const boxes = await page
      .locator('.zone, .universe-tools, .next, .ask')
      .evaluateAll((all) => all.map((el) => el.getBoundingClientRect().toJSON() as DOMRect));
    expect(boxes).toHaveLength(7);
    boxes.forEach((a, i) => {
      expect(a.left).toBeGreaterThanOrEqual(0);
      expect(a.right).toBeLessThanOrEqual(width);
      for (const b of boxes.slice(i + 1))
        expect(
          a.right <= b.left + 1 || b.right <= a.left + 1 || a.bottom <= b.top + 1 || b.bottom <= a.top + 1,
          `se pisan a ${String(width)}x${String(height)}: ${JSON.stringify([a, b])}`,
        ).toBe(true);
    });
  }
});

test('El vídeo se para al cambiar de pestaña y sigue al volver', async ({ page }) => {
  await openWithClassicData(page, '#/proyecto');
  await expect(page.locator('.film--agujero.is-playing')).toBeVisible();
  const paused = () => page.locator('.film--agujero video').evaluate((v: HTMLVideoElement) => v.paused);
  await page.getByRole('navigation').getByRole('link', { name: 'Tú', exact: true }).click();
  await expect.poll(paused).toBe(true);
  await page.getByRole('navigation').getByRole('link', { name: 'Tu proyecto' }).click();
  await expect.poll(paused).toBe(false);
});

test('Con calidad ligera o menos movimiento queda la misma imagen, quieta', async ({ page }) => {
  await openWithClassicData(page, '#/ajustes');
  const quality = page.getByRole('group', { name: 'Calidad visual' });
  await expect(quality.getByRole('button')).toHaveText(['Automática', 'Ligera', 'Completa']);
  await quality.getByRole('button', { name: 'Ligera' }).click();
  await page.goto('./#/proyecto');
  await expect(page.locator('.film--agujero img')).toBeVisible();
  await expect(page.locator('video')).toHaveCount(0);

  await page.goto('./#/ajustes');
  await quality.getByRole('button', { name: 'Automática' }).click();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await waitForApp(page);
  await page.goto('./#/proyecto');
  await expect(page.locator('.film--agujero img')).toBeVisible();
  await expect(page.locator('video')).toHaveCount(0);
});

test('Si el móvil no deja reproducir el vídeo, queda la imagen y todo funciona', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLMediaElement.prototype.play = () => Promise.reject(new DOMException('No', 'NotAllowedError'));
  });
  await openWithClassicData(page, '#/proyecto');
  await expect(page.locator('.film--agujero img')).toBeVisible();
  await expect(page.locator('.film--agujero.is-playing')).toHaveCount(0);
  await page.getByRole('button', { name: /^Validación/ }).click();
  await expect(page.getByRole('dialog', { name: 'Validación' })).toBeVisible();
});

test('Las hojas suben desde abajo y, al deslizarlas, bajan y se cierran', async ({ page }) => {
  await openWithClassicData(page, '#/proyecto');
  await page.getByRole('button', { name: /^Validación/ }).click();
  const sheet = page.getByRole('dialog', { name: 'Validación' });
  await expect(sheet).toBeVisible();
  await page.waitForTimeout(350);
  const head = await sheet.locator('.sheet-head').boundingBox();
  if (!head) throw new Error('Sin cabecera');
  await page.mouse.move(head.x + 60, head.y + 20);
  await page.mouse.down();
  await page.mouse.move(head.x + 60, head.y + 160, { steps: 6 });
  await page.mouse.up();
  await expect(sheet).toHaveCount(0);
  await expect(page.locator('.sheet-ghost')).toHaveCount(0);
});

test('Si un formato de vídeo falla de verdad, se prueba el siguiente', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLMediaElement.prototype.canPlayType = () => 'probably';
  });
  await openWithClassicData(page, '#/proyecto');
  await expect(page.locator('.film--agujero.is-playing')).toBeVisible();
});
