import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { chooseLive, expect, openWithClassicData, tabBar, test } from './fixtures';

const question = (page: Page, name: string) => page.getByRole('heading', { level: 1, name });
const choose = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click();

const saved = (page: Page) =>
  page.evaluate(() => ({
    panel: JSON.parse(localStorage.getItem('lv_panel_v1') ?? '{}') as Record<string, Record<string, unknown>>,
    first: JSON.parse(localStorage.getItem('lv_v3_perfil_inicial') ?? 'null') as Record<
      string,
      unknown
    > | null,
    welcome: localStorage.getItem('lv_splash_welcome_v1'),
    draft: sessionStorage.getItem('vl-primera-vez'),
  }));

test('la primera vez entera: 6 preguntas, Astro procesa tu perfil y nace tu proyecto', async ({ page }) => {
  // Con menos movimiento, Astro no avanza solo: se puede leer (y comprobar) todo con calma.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  await choose(page, 'Empezar');
  await expect(question(page, '¿Has emprendido alguna vez?')).toBeVisible();
  await choose(page, 'Lo intenté y lo dejé');
  await expect(question(page, '¿Qué tipo de negocio tienes en mente?')).toBeFocused();
  await choose(page, 'Aún no lo sé');

  // La idea se escribe; demasiado corta, avisa.
  await expect(page.getByText('3 de 6')).toBeVisible();
  const idea = page.getByRole('textbox', { name: '¿Cuál es tu idea?' });
  await idea.fill('Ropa');
  await choose(page, 'Siguiente');
  await expect(page.getByRole('alert').filter({ hasText: '10 letras o más' })).toBeVisible();
  await idea.fill('Tienda online de ropa de segunda mano para niños');
  await choose(page, 'Siguiente');

  // Volver enseña lo que habías contestado, también después de recargar.
  await expect(question(page, '¿Cuánto tiempo tienes a la semana?')).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'Volver' }).click();
  await expect(idea).toHaveValue('Tienda online de ropa de segunda mano para niños');
  await page.goBack();
  await expect(page.getByRole('button', { name: 'Aún no lo sé' })).toHaveAttribute('aria-pressed', 'true');
  await page.goForward();
  await choose(page, 'Siguiente');
  await choose(page, '4 a 8 h');
  await choose(page, 'Saltar esta pregunta');
  await expect(question(page, '¿Qué quieres conseguir primero?')).toBeVisible();
  expect((await saved(page)).panel).toEqual({});
  await choose(page, 'Comprobar si hay demanda');

  await expect(question(page, 'Astro procesa tu perfil')).toBeVisible();
  // Sale todo a la vez y entras cuando quieras.
  const steps = page.getByRole('list').getByRole('listitem');
  await expect(steps.filter({ hasText: 'Leo tus respuestas: 5 de 6' })).toBeVisible();
  await expect(steps.filter({ hasText: 'Sin contestar: presupuesto' })).toBeVisible();
  await expect(steps.filter({ hasText: 'Por tu idea, lo guardo como E-Commerce' })).toBeVisible();
  await expect(steps.filter({ hasText: /Preparo tus tareas: \d+/ })).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(violations).toEqual([]);
  await choose(page, 'Entrar en mi proyecto');

  await expect(page).toHaveURL(/#\/proyecto$/);
  await expect(tabBar(page)).toBeVisible();
  const after = await saved(page);
  expect(after.panel['compite']).toEqual({
    brief: { text: 'Tienda online de ropa de segunda mano para niños' },
  });
  expect(after.panel['mdl']).toMatchObject({ id: 'shop' });
  expect(after.panel['me']).toMatchObject({
    res: ['exp'],
    hours: 6,
    goal: 'validar',
    done: true,
    skip: false,
  });
  expect(after.first).toMatchObject({
    v: 1,
    estado: 'hecho',
    exp: 'dejado',
    primero: 'demanda',
    modelo: 'deducido',
  });
  expect(after.welcome).toBe('1');
  expect(after.draft).toBeNull();

  // Solo pasa una vez: ni «atrás» ni un enlace vuelven a las preguntas.
  await page.goto('./#/perfil/idea');
  await expect(page).toHaveURL(/#\/proyecto$/);
  await page.reload();
  await expect(page).toHaveURL(/#\/proyecto$/);
  await expect(tabBar(page)).toBeVisible();
});

test('se puede saltar todo y «Otro» se describe con tus palabras', async ({ page }) => {
  await page.goto('./');
  await choose(page, 'Empezar');
  await choose(page, 'Saltar todo');
  await expect(page).toHaveURL(/#\/proyecto$/);
  await expect(tabBar(page)).toBeVisible();
  const empty = await saved(page);
  expect(empty.panel['mdl']).toMatchObject({ id: 'otro' });
  expect(empty.panel['me']).toMatchObject({ skip: true });

  await page.evaluate(() => {
    localStorage.clear();
  });
  // Primero se recarga: la app aún recuerda el proyecto de antes, y con uno guardado estas preguntas no salen.
  await page.reload();
  await expect(page).toHaveURL(/#\/proyecto$/);
  await page.goto('./#/perfil/negocio');
  await choose(page, 'Otro / Híbrido');
  await page.getByRole('textbox', { name: /Descríbelo con tus palabras/ }).fill('Granja escuela');
  await choose(page, 'Siguiente');
  await choose(page, 'Saltar todo');
  await expect(page).toHaveURL(/#\/proyecto$/);
  expect((await saved(page)).panel['mdl']).toMatchObject({ id: 'otro', custom: 'Granja escuela' });
});

test('abrir «Astro procesa» sin haber contestado no crea nada: empieza por la primera pregunta', async ({
  page,
}) => {
  await page.goto('./#/perfil/listo');
  await expect(question(page, '¿Has emprendido alguna vez?')).toBeVisible();
  expect((await saved(page)).panel).toEqual({});
});

test('con movimiento: cada paso sale solo, se entra sin tocar nada y «atrás» no vuelve', async ({ page }) => {
  await chooseLive(page);
  await page.goto('./#/perfil/objetivo');
  const canvas = page.locator('canvas.backdrop');
  await expect(canvas).toHaveClass(/is-vivo/);
  await choose(page, 'Conseguir mis primeros clientes');
  await expect(page.getByText('Leo tus respuestas: 1 de 6')).toBeVisible();
  await expect(page).toHaveURL(/#\/proyecto$/, { timeout: 15_000 });
  await expect(page.locator('.universe-stage')).toBeVisible();
  await expect(canvas).toHaveClass(/is-vivo/);
  expect(await page.evaluate(() => (history.state as { vlDepth?: number } | null)?.vlDepth ?? 0)).toBe(0);
});

test('en una pantalla pequeña se llega a todas las opciones', async ({ page }) => {
  for (const size of [
    { width: 320, height: 568 },
    { width: 844, height: 390 },
  ]) {
    await page.setViewportSize(size);
    await page.goto('./#/perfil/tiempo');
    const skip = page.getByRole('button', { name: 'Saltar esta pregunta' });
    await skip.scrollIntoViewIfNeeded();
    await expect(skip).toBeInViewport({ ratio: 1 });
  }
});

test('quien ya tiene proyecto no pasa por las preguntas', async ({ page }) => {
  await openWithClassicData(page, '#/perfil/experiencia');
  await expect(page).toHaveURL(/#\/proyecto$/);
  await expect(page.getByRole('heading', { level: 1, name: /Café en bici/ })).toBeVisible();
});
