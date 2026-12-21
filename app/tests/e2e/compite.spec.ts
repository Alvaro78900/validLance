import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, openWithClassicData, test } from './fixtures';

const panelOf = (page: Page) =>
  page.evaluate(
    () => JSON.parse(localStorage.getItem('lv_panel_v1') ?? '{}') as Record<string, Record<string, unknown>>,
  );

const IDEA =
  'Clases particulares de matemáticas online para alumnos de ESO en Madrid. Mi cliente ideal son padres preocupados por las notas. Cobraría 20 € la hora y puedo invertir 600 €.';

async function openCompite(page: Page): Promise<void> {
  await openWithClassicData(page, '#/valida');
  await page.getByRole('link', { name: /Competencia/ }).click();
  await expect(page).toHaveURL(/#\/valida\/compite$/);
  await expect(page.getByRole('heading', { name: 'Describe tu idea de negocio' })).toBeVisible();
}

test('Compite: escribir la idea, analizarla y ver el resumen guardado como en la clásica', async ({
  page,
}) => {
  await openCompite(page);
  const box = page.getByRole('textbox', { name: 'Describe tu idea de negocio' });

  // Muy corta: avisa y no analiza.
  await box.fill('Clases');
  await page.getByRole('button', { name: 'Analizar mi idea' }).click();
  await expect(page.getByRole('alert')).toHaveText(/al menos una frase/);

  await box.fill(IDEA);
  await expect(page.getByText('Lo que entendemos de tu idea')).toBeVisible();
  await page.getByRole('button', { name: 'Analizar mi idea' }).click();
  await expect(page.getByRole('heading', { name: /Analizando/ })).toBeVisible();

  await expect(page.getByText(/Análisis listo: viabilidad \d+ sobre 100/)).toBeVisible({ timeout: 10_000 });
  await expect(page.getByRole('img', { name: /Puntuación de viabilidad: \d+ sobre 100/ })).toBeVisible();
  await expect(page.getByText('A tu favor')).toBeVisible();
  await expect(page.getByText('Haz esto primero')).toBeVisible();
  await expect(page.getByRole('region', { name: 'La idea que analizaste' })).toContainText(
    'Clases particulares',
  );

  // Se guarda en los datos compartidos con el formato de la clásica.
  const panel = await panelOf(page);
  const ran = (panel['compite'] as { ran?: { text?: string; key?: string; at?: number; det?: unknown } }).ran;
  expect(ran?.text).toBe(IDEA);
  expect(JSON.parse(ran?.key ?? 'null')).toEqual([IDEA, expect.any(Object)]);
  expect(typeof ran?.at).toBe('number');
  expect(ran?.det).toBeTruthy();

  // Accesibilidad de la pantalla con el resumen.
  const axe = await new AxeBuilder({ page }).include('main').analyze();
  expect(axe.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);

  // Descargar el informe en Markdown.
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Descargar' }).click();
  expect((await download).suggestedFilename()).toMatch(/^analisis-mercado-.+\.md$/);
});

test('Compite: al editar la idea, el informe avisa de que se ha quedado viejo', async ({ page }) => {
  await openCompite(page);
  await page.getByRole('textbox', { name: 'Describe tu idea de negocio' }).fill(IDEA);
  await page.getByRole('button', { name: 'Analizar mi idea' }).click();
  await expect(page.getByRole('img', { name: /Puntuación de viabilidad/ })).toBeVisible({ timeout: 10_000 });

  await page.getByRole('button', { name: 'Editar idea' }).click();
  const box = page.getByRole('textbox', { name: 'Describe tu idea de negocio' });
  await expect(box).toBeFocused();
  await box.fill(`${IDEA} También daría clases de física.`);
  await expect(page.getByRole('button', { name: 'Volver a analizar' })).toBeVisible();
  // Guardado lo nuevo (tras la pausa), el análisis guardado ya no corresponde.
  await expect
    .poll(async () => ((await panelOf(page))['compite'] as { brief?: { text?: string } }).brief?.text)
    .toContain('física');

  // Descartar devuelve la idea analizada.
  await page.getByRole('button', { name: 'Descartar cambios' }).click();
  await expect(page.getByRole('region', { name: 'La idea que analizaste' })).toBeVisible();
  await expect
    .poll(async () => ((await panelOf(page))['compite'] as { brief?: { text?: string } }).brief?.text)
    .toBe(IDEA);
  await expect(page.getByText('Este informe es de la versión anterior')).toBeHidden();

  // Si cambias la idea y la guardas sin volver a analizar, el resumen avisa.
  await page.getByRole('button', { name: 'Editar idea' }).click();
  await box.fill(`${IDEA} Y de física.`);
  await expect
    .poll(async () => ((await panelOf(page))['compite'] as { brief?: { text?: string } }).brief?.text)
    .toContain('física');
  await page.goto('./#/valida');
  await page.goto('./#/valida/compite');
  await page.reload();
  await expect(page.getByText(/Este informe es de la versión anterior/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Actualizar análisis' })).toBeVisible();
});

test('Compite: «Atrás» vuelve a Valida', async ({ page }) => {
  await openCompite(page);
  await page.getByRole('button', { name: /Atrás|Volver/ }).click();
  await expect(page.getByRole('heading', { name: 'Valida tu idea antes de gastar' })).toBeVisible();
});
