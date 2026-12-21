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
  // El análisis de competencia: nivel, quién compite (real, de su nicho) y cómo plantear el servicio.
  const level = page.getByRole('heading', { name: /^Competencia (alta|media|baja) en clases particulares/ });
  await expect(level).toBeVisible();
  const name = /Competencia (alta|media|baja)/.exec((await level.textContent()) ?? '')?.[1] ?? '';
  await expect(
    page.getByRole('img', { name: new RegExp(`Presión competitiva: \\d+ sobre 100, competencia ${name}`) }),
  ).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Quién compite contigo', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: /Superprof/ }).first()).toHaveAttribute(
    'href',
    'https://www.superprof.es',
  );
  await expect(
    page.getByRole('heading', { name: `Cómo plantear tu servicio con competencia ${name}` }),
  ).toBeVisible();
  await page.getByText(`Por qué la competencia es ${name}`).click();
  await expect(page.getByText('Competidores directos verificados')).toBeVisible();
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

test('Compite: detalle por áreas, deslizadores del mercado y fuentes', async ({ page }) => {
  await openCompite(page);
  await page.getByRole('textbox', { name: 'Describe tu idea de negocio' }).fill(IDEA);
  await page.getByRole('button', { name: 'Analizar mi idea' }).click();
  await expect(page.getByRole('img', { name: /Puntuación de viabilidad/ })).toBeVisible({ timeout: 10_000 });

  // Como en la clásica, al analizar solo está abierta «Competidores reales».
  const real = page.getByRole('button', { name: /Competidores reales/ });
  const market = page.getByRole('button', { name: /Mercado real en España/ });
  await expect(real).toHaveAttribute('aria-expanded', 'true');
  await expect(market).toHaveAttribute('aria-expanded', 'false');

  // Abrir una cierra las demás.
  await market.click();
  await expect(market).toHaveAttribute('aria-expanded', 'true');
  await expect(real).toHaveAttribute('aria-expanded', 'false');
  await expect(page.getByRole('list', { name: /Embudo de mercado/ })).toBeVisible();

  // Mover el alcance geográfico se guarda en tus datos (compite.mkt), como en la clásica.
  await page.getByRole('slider', { name: /Alcance geográfico/ }).fill('50');
  await expect(page.getByRole('slider', { name: /Alcance geográfico/ })).toHaveAttribute(
    'aria-valuetext',
    '50 % de España',
  );
  await expect
    .poll(async () => ((await panelOf(page))['compite'] as { mkt?: { geo?: number } }).mkt?.geo)
    .toBe(50);
  await page.getByRole('button', { name: 'Volver a los valores calculados' }).click();
  await expect(page.getByText('Valores calculados restaurados')).toBeVisible();
  await expect
    .poll(async () => ((await panelOf(page))['compite'] as { mkt?: { geo?: unknown } }).mkt?.geo)
    .toBeNull();

  // «Abrir todo» y el enlace a las fuentes desde el resumen.
  await page.getByRole('button', { name: 'Abrir todo' }).click();
  await expect(page.getByRole('button', { name: 'Plegar todo' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Plegar todo' }).click();
  await page.getByRole('button', { name: /Ver de dónde sale cada cifra/ }).click();
  const src = page.getByRole('button', { name: /De dónde salen los datos/ });
  await expect(src).toHaveAttribute('aria-expanded', 'true');
  await expect(src).toBeFocused();
  await expect(page.getByText('Fuentes publicadas que hemos consultado')).toBeVisible();

  const axe = await new AxeBuilder({ page }).include('main').analyze();
  expect(axe.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
});

test('Compite: «Atrás» vuelve a Valida', async ({ page }) => {
  await openCompite(page);
  await page.getByRole('button', { name: /Atrás|Volver/ }).click();
  await expect(page.getByRole('heading', { name: 'Valida tu idea antes de gastar' })).toBeVisible();
});

test('Compite: tu mapa de la competencia, riesgos y estrategia, propuestas y plan de acción', async ({
  page,
}) => {
  await openCompite(page);
  await page.getByRole('textbox', { name: 'Describe tu idea de negocio' }).fill(IDEA);
  await page.getByRole('button', { name: 'Analizar mi idea' }).click();
  await expect(page.getByRole('img', { name: /Puntuación de viabilidad/ })).toBeVisible({ timeout: 10_000 });
  const compite = async () => (await panelOf(page))['compite'] ?? {};

  // Sin gráficos ni mapas hechos de antemano: el mapa lo monta la persona.
  await page.getByRole('button', { name: /Tu mapa de la competencia/ }).click();
  await expect(page.getByText('Tu mapa está vacío.')).toBeVisible();
  await expect(page.getByRole('group', { name: /mapa de la competencia|Lienzo/i })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Alternativas que ya existen en tu sector' })).toBeVisible();

  // Una sugerencia rellena el formulario; decides tú dónde va y lo añades (`compite.rivals`).
  await page.getByRole('button', { name: 'Añadir mi primer competidor' }).click();
  await page.getByRole('button', { name: 'Añadir', exact: true }).click();
  await expect(page.getByRole('alert')).toHaveText('Escribe el nombre del competidor');
  await page.getByRole('button', { name: 'Cancelar' }).click();
  await page.locator('.cp-sugg').getByRole('button').first().click();
  const name = page.getByRole('textbox', { name: 'Nombre' });
  await expect(name).not.toHaveValue('');
  const picked = await name.inputValue();
  await page.getByRole('slider', { name: /Especialización/ }).fill('8');
  await page.getByRole('button', { name: 'Añadir', exact: true }).click();
  await expect(page.getByText('Añadido al mapa')).toBeVisible();
  const rivals = async () => (await compite())['rivals'] as { name: string; x: number; y: number }[];
  await expect.poll(async () => (await rivals()).map((r) => [r.name, r.y])).toEqual([[picked, 8]]);
  const map = page.getByRole('group', { name: /Tu mapa de la competencia/ });
  await expect(map.getByRole('button', { name: new RegExp(picked) })).toHaveAttribute('aria-pressed', 'true');

  // Recolocarlo: se guarda al momento, como en la clásica.
  await page
    .getByRole('list', { name: 'Tus competidores' })
    .getByRole('slider', { name: /Precio/ })
    .fill('2');
  await expect.poll(async () => (await rivals())[0]?.x).toBe(2);
  await page.getByRole('button', { name: /Quitar/ }).click();
  await expect.poll(rivals).toEqual([]);

  // Riesgos y estrategia: abrir un riesgo y marcar una prioridad (`compite.star`).
  await page.getByRole('button', { name: /Riesgos y estrategia/ }).click();
  await expect(page.getByRole('heading', { name: /Riesgos/ }).first()).toBeVisible();
  await expect(page.getByText('0 de 3 prioridades marcadas')).toBeVisible();
  const star = page.getByRole('button', { name: /^Marcar como prioridad/ }).first();
  await star.click();
  await expect(page.getByText('1 de 3 prioridades marcadas')).toBeVisible();
  await expect.poll(async () => Object.keys((await compite())['star'] as object).length).toBe(1);

  // Aplicar una propuesta cambia la viabilidad y lo avisa (`compite.adopt`).
  const apply = page.getByRole('button', { name: 'Aplicar a mi estrategia' }).first();
  await apply.click();
  await expect(page.getByText(/Propuesta aplicada: la viabilidad pasa de \d+ a \d+/)).toBeVisible();
  await expect.poll(async () => Object.keys((await compite())['adopt'] as object).length).toBe(1);

  // Plan de acción: marcar el primer hito (`compite.road`).
  await page.getByRole('button', { name: /Plan de acción/ }).click();
  await page.getByRole('button', { name: 'Ver fase' }).click();
  const first = page.getByRole('checkbox').first();
  await first.click();
  await expect(first).toHaveAttribute('aria-checked', 'true');
  await expect.poll(async () => Object.keys((await compite())['road'] as object).length).toBe(1);
  await expect(page.locator('.cp-pl-k', { hasText: 'hitos hechos' })).toContainText(/^1\/\d+/);

  await page.getByRole('button', { name: 'Abrir todo' }).click();
  const axe = await new AxeBuilder({ page }).include('main').analyze();
  expect(axe.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
});
