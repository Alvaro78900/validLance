import type { Page } from '@playwright/test';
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

const withRivals = async (page: Page) => {
  await page.evaluate(() => {
    const panel = JSON.parse(localStorage.getItem('lv_panel_v1') ?? '{}') as Record<string, object>;
    panel['compite'] = {
      ...panel['compite'],
      sheet: [
        { id: 'a', name: 'Tostador Uno', price: 24, type: 'direct', good: 'Buen café' },
        { id: 'b', name: 'Máquinas Dos', price: 39 },
      ],
    };
    localStorage.setItem('lv_panel_v1', JSON.stringify(panel));
  });
  await page.reload();
  await waitForApp(page);
};

test('Ninguna pantalla del móvil descarga el motor ni pone un lienzo, y nada se sale por los lados', async ({
  page,
}) => {
  const engine: string[] = [];
  page.on('request', (r) => {
    if (/assets\/engine/.test(r.url())) engine.push(r.url());
  });
  await openWithClassicData(page, '#/ruta');
  await withRivals(page);
  await page.setViewportSize({ width: 360, height: 640 });
  for (const hash of [
    'ruta',
    'ruta/compite',
    'ruta/analisis',
    'ruta/competidores',
    'ruta/estrategia',
    'agentes',
    'agentes/astro',
    'agentes/orion',
    'comunidad',
    'tu',
    'ajustes',
  ]) {
    await page.goto(`./#/${hash}`);
    const pane = page.locator('.pane:not([hidden])');
    await expect(pane).toBeVisible();
    await expect(pane.locator('.skeleton')).toHaveCount(0);
    expect(
      await pane.evaluate((el) => el.scrollWidth - el.clientWidth),
      `se sale: ${hash}`,
    ).toBeLessThanOrEqual(0);
    // Un solo protagonista por pantalla. En Agentes es la constelación, con sus dos retratos.
    expect(await pane.locator('.film').count(), `más de uno: ${hash}`).toBeLessThanOrEqual(
      hash === 'agentes' ? 2 : 1,
    );
  }
  await expect(page.locator('canvas')).toHaveCount(0);
  expect(engine).toEqual([]);
});

test('Compite: la espiral está desde el principio y al analizar salen las dos estrellas', async ({
  page,
}) => {
  await openWithClassicData(page, '#/ruta');
  await withRivals(page);
  await page.goto('./#/ruta/compite');
  await expect(page.locator('.film--espiral.is-playing')).toBeVisible();
  await page.getByRole('button', { name: 'Analizar mi competencia' }).click();
  await page
    .getByRole('textbox')
    .fill('Café en bici. Mi cliente ideal son oficinas pequeñas. Cobraría 25 € al mes.');
  await page.getByRole('button', { name: 'Seguir' }).click();
  await expect(page.getByText('Analizando tu competencia…')).toBeVisible();
  await expect(page.locator('.sp.is-done .film--espiral.is-playing')).toBeVisible();
  // Las estrellas y sus nombres, enteras y sin pisar lo demás.
  await page.waitForTimeout(600);
  for (const [width, height] of [
    [320, 568],
    [390, 664],
    [430, 740],
  ] as const) {
    await page.setViewportSize({ width, height });
    const boxes = await page
      .locator('.sp-star .sp-disc, .sp-name, .sp-sub, .sp-status')
      .evaluateAll((all) => all.map((el) => el.getBoundingClientRect().toJSON() as DOMRect));
    expect(boxes).toHaveLength(7);
    boxes.forEach((a, i) => {
      expect(a.left).toBeGreaterThanOrEqual(0);
      expect(a.right).toBeLessThanOrEqual(width);
      for (const b of boxes.slice(i + 1))
        expect(
          a.right <= b.left + 1 || b.right <= a.left + 1 || a.bottom <= b.top + 1 || b.bottom <= a.top + 1,
          `se pisan a ${String(width)}: ${JSON.stringify([a, b])}`,
        ).toBe(true);
    });
  }
  // Al volver más tarde, la espiral ya está abierta y no hay que repetir nada.
  await page.reload();
  await waitForApp(page);
  await expect(page.locator('.sp.is-done .film--espiral.is-playing')).toBeVisible();
});

test('Agentes: los retratos se turnan, nunca se mueven los dos a la vez', async ({ page }) => {
  await openWithClassicData(page, '#/agentes');
  const moving = (): Promise<string[]> =>
    page
      .locator('.portrait video')
      .evaluateAll((all) =>
        all.flatMap((v) => ((v as HTMLVideoElement).paused ? [] : [v.parentElement?.className ?? ''])),
      );
  await expect.poll(async () => (await moving()).join()).toContain('retrato-astro');
  expect(await moving()).toHaveLength(1);
  // Al acabar la vuelta de Astro (6 s), le toca a Orión.
  await expect.poll(async () => (await moving()).join(), { timeout: 12_000 }).toContain('retrato-orion');
  expect(await moving()).toHaveLength(1);
});

test('Al pulsar en Astro entras en su galaxia, y al pulsar en Orión, en la suya', async ({ page }) => {
  await openWithClassicData(page, '#/agentes');
  await page.getByRole('list', { name: 'Tus agentes' }).getByRole('link', { name: /Astro/ }).click();
  await expect(page).toHaveURL(/#\/agentes\/astro$/);
  await expect(page.locator('.gx-core .film--retrato-astro.is-playing')).toBeVisible();
  await expect(page.locator('.gx-still')).toBeVisible();
  // Sus preguntas son los planetas: al tocar una, la conversación empieza con ella.
  const planets = page.getByRole('list', { name: 'Preguntas para Astro' }).getByRole('button');
  await expect(planets).toHaveCount(4);
  await planets.first().click();
  await expect(page.getByRole('log')).toContainText('¿Qué hago ahora?');
  await expect(page.locator('.chat-msg--astro .chat-face').first()).toBeVisible();
  // Orión, igual: su galaxia, con sus tres apartados alrededor, y el aviso de riesgo a la vista sin deslizar.
  await page.goto('./#/agentes');
  await page.getByRole('list', { name: 'Tus agentes' }).getByRole('link', { name: /Orión/ }).click();
  await expect(page.locator('.gx-core .film--retrato-orion.is-playing')).toBeVisible();
  const doors = page.getByRole('list', { name: 'Qué enseña Orión' }).getByRole('link');
  await expect(doors).toHaveText([/^Inversión/, /^Trading/, /^Mi plan/]);
  for (const door of await doors.all()) await expect(door).toHaveAttribute('href', /#orion$/);
  for (const size of [
    { width: 390, height: 664 },
    { width: 320, height: 568 },
  ]) {
    await page.setViewportSize(size);
    const note = await page.getByText(/Invertir tiene riesgo y puedes perder dinero/).boundingBox();
    const bar = await page.locator('.tabbar').boundingBox();
    expect((note?.y ?? 0) + (note?.height ?? 999)).toBeLessThanOrEqual(bar?.y ?? 0);
  }
});

test('El mapa de competidores dibuja un punto por cada dato apuntado, ni uno más', async ({ page }) => {
  await openWithClassicData(page, '#/ruta');
  await withRivals(page);
  await page.goto('./#/ruta/analisis');
  const map = page.getByRole('group', { name: 'Mapa de tus competidores' });
  await map.getByRole('button', { name: 'Tostador Uno' }).click();
  const sheet = page.getByRole('dialog', { name: 'Tostador Uno' });
  await expect(sheet.getByRole('term').first()).toBeVisible();
  const facts = await sheet.getByRole('term').count();
  expect(facts).toBeGreaterThan(0);
  await expect(map.locator('.rivals-body.is-open .rivals-moon')).toHaveCount(facts);
  await page.keyboard.press('Escape');
  await expect(map.locator('.rivals-body.is-open')).toHaveCount(0);
});

test('Astro procesa tu perfil y entra solo en tu proyecto', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Empezar', exact: true }).click();
  await page.getByRole('button', { name: 'Nunca', exact: true }).click();
  for (let i = 2; i <= 6; i++) {
    await expect(page.getByText(`${String(i)} de 6`)).toBeVisible();
    await page.getByRole('button', { name: 'Saltar esta pregunta' }).click();
  }
  await expect(page.locator('.film--astro img')).toBeVisible();
  await expect(page.locator('.film--agujero img')).toBeVisible({ timeout: 10_000 });
  await expect(page).toHaveURL(/#\/proyecto/);
});
