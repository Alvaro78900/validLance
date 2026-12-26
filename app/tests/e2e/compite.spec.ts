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
  await openWithClassicData(page, '#/ruta/analisis');
  await expect(page.getByRole('heading', { name: 'Tu idea de negocio' })).toBeVisible();
}

/** Escribe la idea y espera a que el análisis aparezca solo (sin botón de analizar). */
async function writeIdea(page: Page, text = IDEA): Promise<void> {
  await page.getByRole('textbox', { name: 'Tu idea de negocio' }).fill(text);
  await expect(page.getByText('Resumen rápido de tu mercado')).toBeVisible({ timeout: 10_000 });
}

/** Abre un apartado (las herramientas de siempre viven dentro). */
async function section(page: Page, id: string): Promise<void> {
  await page.goto(`./#/ruta/${id}`);
  await expect(page.getByRole('navigation', { name: 'Análisis de competencia' })).toBeVisible();
}
const tool = (page: Page, name: string) =>
  page.locator('.sp-planets').getByRole('button', { name, exact: true });
/** Las herramientas de detalle: en la última pestaña (Público, Precio) o plegadas (Estrategia). */
async function detailTab(page: Page, id: string): Promise<void> {
  if (id === 'estrategia') {
    const before = page.locator('details.es-before');
    if ((await before.getAttribute('open')) === null) await before.locator(':scope > summary').click();
  }
  if (id === 'competidores') {
    const more = page.locator('details', { has: page.locator('.sp-planets') });
    if ((await more.getAttribute('open')) === null) await more.locator(':scope > summary').click();
  }
  const name = id === 'publico' ? 'Del sector' : id === 'precio' ? 'Del mercado' : null;
  if (name) await page.getByRole('tab', { name }).click();
}

const violations = async (page: Page) =>
  (await new AxeBuilder({ page }).include('main').analyze()).violations.map(
    (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`,
  );

test('Compite: escribes la idea y el análisis se actualiza solo, sin pasos', async ({ page }) => {
  await openCompite(page);
  const box = page.getByRole('textbox', { name: 'Tu idea de negocio' });

  // Muy corta: no hay nada que analizar todavía.
  await box.fill('Clases');
  await page.getByRole('button', { name: 'Ver mi competencia' }).click();
  await expect(page.getByRole('alert')).toHaveText(/al menos una frase/);

  await box.fill(IDEA);
  await expect(page.getByText('Lo que entendemos de tu idea')).toBeVisible();
  // Sin pulsar nada: al dejar de escribir aparece el análisis (y no hay animación de pasos).
  await expect(page.getByText('Resumen rápido de tu mercado')).toBeVisible({ timeout: 10_000 });
  await expect(page.getByRole('heading', { name: /Analizando/ })).toHaveCount(0);
  await expect(box).toBeVisible();
  await expect(page.getByText('Al día')).toBeVisible();

  // Las 4 respuestas y los 5 avanzados, sin ninguna herramienta abierta: la persona elige.
  await expect(page.locator('.ca-list--answers > li')).toHaveCount(4);
  await expect(page.locator('.ca-list--more > li')).toHaveCount(5);
  await expect(page.locator('.cp-tp')).toHaveCount(0);
  await expect(page.getByRole('img', { name: /Puntuación de viabilidad/ })).toHaveCount(0);

  // Se guarda en los datos compartidos con el formato de la clásica.
  const panel = await panelOf(page);
  const ran = (panel['compite'] as { ran?: { text?: string; key?: string; at?: number; det?: unknown } }).ran;
  expect(ran?.text).toBe(IDEA);
  expect(JSON.parse(ran?.key ?? 'null')).toEqual([IDEA, expect.any(Object)]);
  expect(typeof ran?.at).toBe('number');
  expect(ran?.det).toBeTruthy();
  expect(await violations(page)).toEqual([]);

  // «Listo» recoge la idea en pequeño.
  await page.getByRole('button', { name: 'Listo' }).click();
  await expect(page.getByRole('region', { name: 'La idea que analizaste' })).toContainText(
    'Clases particulares',
  );

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Descargar' }).click();
  expect((await download).suggestedFilename()).toMatch(/^analisis-mercado-.+\.md$/);

  // Nivel de competencia (Mercado) y competidores reales (Competidores).
  await section(page, 'mercado');
  await tool(page, 'Nivel de competencia').click();
  const level = page.getByRole('heading', { name: /^Competencia (alta|media|baja) en clases particulares/ });
  await expect(level).toBeVisible();
  const name = /Competencia (alta|media|baja)/.exec((await level.textContent()) ?? '')?.[1] ?? '';
  await expect(
    page.getByRole('heading', { name: `Cómo plantear tu servicio con competencia ${name}` }),
  ).toBeVisible();
  await section(page, 'competidores');
  await detailTab(page, 'competidores');
  await tool(page, 'Competidores reales').click();
  await expect(page.getByRole('link', { name: /Superprof/ }).first()).toHaveAttribute(
    'href',
    'https://www.superprof.es',
  );
});

test('Compite: al cambiar la idea las herramientas se ponen al día solas', async ({ page }) => {
  await openCompite(page);
  await writeIdea(page);
  await page.getByRole('button', { name: 'Listo' }).click();

  await page.getByRole('button', { name: 'Editar idea' }).click();
  const box = page.getByRole('textbox', { name: 'Tu idea de negocio' });
  await expect(box).toBeFocused();
  await box.fill(`${IDEA} También daría clases de física.`);
  await expect
    .poll(async () => ((await panelOf(page))['compite'] as { ran?: { text?: string } }).ran?.text)
    .toContain('física');
  await expect(page.getByText('Al día')).toBeVisible();

  await page.getByRole('button', { name: 'Listo' }).click();
  await expect(page.getByRole('region', { name: 'La idea que analizaste' })).toContainText('física');
});

test('Compite: cada herramienta se abre en su apartado; mercado, viabilidad y fuentes', async ({ page }) => {
  await openCompite(page);
  await writeIdea(page);

  // Ninguna herramienta se ha perdido: cada una se abre (y se cierra) en su apartado.
  const where: Readonly<Record<string, readonly string[]>> = {
    competidores: ['Competidores reales', 'Alternativas del sector', 'Mapa'],
    mercado: ['Nivel de competencia', 'Mercado y captación'],
    publico: ['Mi público'],
    precio: ['Mi precio'],
    producto: ['Diferénciate'],
    marketing: ['Mercado y captación'],
    web: ['Mercado y captación'],
    estrategia: ['Riesgos y estrategia', 'Plan de acción', 'Viabilidad'],
  };
  for (const [id, names] of Object.entries(where)) {
    await section(page, id);
    await detailTab(page, id);
    for (const name of names) {
      await tool(page, name).click();
      await expect(tool(page, name)).toHaveAttribute('aria-pressed', 'true');
      await expect(page.locator('.cp-tp')).toHaveCount(1);
      expect(await violations(page), `${id}: ${name}`).toEqual([]);
      await tool(page, name).click();
      await expect(page.locator('.cp-tp')).toHaveCount(0);
    }
  }

  // Mover el alcance geográfico se guarda en tus datos (compite.mkt), como en la clásica.
  await section(page, 'mercado');
  await tool(page, 'Mercado y captación').click();
  await expect(page.getByRole('list', { name: /Embudo de mercado/ })).toBeVisible();
  await page.getByRole('slider', { name: /Alcance geográfico/ }).fill('50');
  await expect
    .poll(async () => ((await panelOf(page))['compite'] as { mkt?: { geo?: number } }).mkt?.geo)
    .toBe(50);
  await page.getByRole('button', { name: 'Volver a los valores calculados' }).click();
  await expect(page.getByText('Valores calculados restaurados')).toBeVisible();

  // La viabilidad lleva a las fuentes, sin salir del apartado.
  await section(page, 'estrategia');
  await detailTab(page, 'estrategia');
  await tool(page, 'Viabilidad').click();
  await expect(page.getByRole('img', { name: /Puntuación de viabilidad: \d+ sobre 100/ })).toBeVisible();
  await page.getByRole('button', { name: /Ver de dónde sale cada cifra/ }).click();
  await expect(page.getByText('Fuentes publicadas que hemos consultado')).toBeVisible();
  await expect(page).toHaveURL(/#\/ruta\/estrategia$/);

  // Y también están en el análisis completo.
  await page.goto('./#/ruta/analisis');
  await page.getByText('Fuentes', { exact: true }).click();
  await expect(page.getByText('Fuentes publicadas que hemos consultado')).toBeVisible();
  expect(await violations(page)).toEqual([]);
});

test('Compite: «Volver» lleva a la Ruta', async ({ page }) => {
  await openCompite(page);
  await page.getByRole('button', { name: /Atrás|Volver/ }).click();
  await expect(page.getByRole('link', { name: /¿Contra quién compites\?/ })).toBeVisible();
});

test('Compite: tu mapa de la competencia, riesgos y estrategia, propuestas y plan de acción', async ({
  page,
}) => {
  await openCompite(page);
  await writeIdea(page);
  const compite = async () => (await panelOf(page))['compite'] ?? {};

  // Sin gráficos ni mapas hechos de antemano: el mapa lo monta la persona.
  await section(page, 'competidores');
  await detailTab(page, 'competidores');
  await tool(page, 'Alternativas del sector').click();
  await expect(page.getByRole('region', { name: 'Alternativas del sector' })).toBeVisible();
  await tool(page, 'Mapa').click();
  await expect(page.getByText('Tu mapa está vacío.')).toBeVisible();
  await expect(page.getByRole('group', { name: /mapa de la competencia|Lienzo/i })).toHaveCount(0);
  const eco = page.locator('.cp-tp');

  // Una sugerencia rellena el formulario; decides tú dónde va y lo añades (`compite.rivals`).
  await eco.getByRole('button', { name: 'Añadir mi primer competidor' }).click();
  await eco.getByRole('button', { name: 'Añadir', exact: true }).click();
  await expect(eco.getByRole('alert')).toHaveText('Escribe el nombre del competidor');
  await eco.getByRole('button', { name: 'Cancelar' }).click();
  await eco.locator('.cp-sugg').getByRole('button').first().click();
  const name = eco.getByRole('textbox', { name: 'Nombre', exact: true });
  await expect(name).not.toHaveValue('');
  const picked = await name.inputValue();
  await eco.getByRole('slider', { name: /Especialización/ }).fill('8');
  await eco.getByRole('button', { name: 'Añadir', exact: true }).click();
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
  await eco.getByRole('button', { name: /Quitar/ }).click();
  await expect.poll(rivals).toEqual([]);

  // Riesgos y estrategia: abrir un riesgo y marcar una prioridad (`compite.star`).
  await section(page, 'estrategia');
  await detailTab(page, 'estrategia');
  await tool(page, 'Riesgos y estrategia').click();
  await expect(page.getByRole('heading', { name: /Riesgos/ }).first()).toBeVisible();
  await expect(page.getByText('0 de 3 prioridades marcadas')).toBeVisible();
  const star = page.getByRole('button', { name: /^Marcar como prioridad/ }).first();
  await star.click();
  await expect(page.getByText('1 de 3 prioridades marcadas')).toBeVisible();
  await expect.poll(async () => Object.keys((await compite())['star'] as object).length).toBe(1);

  // Aplicar una propuesta cambia la viabilidad y lo avisa (`compite.adopt`).
  await section(page, 'producto');
  await tool(page, 'Diferénciate').click();
  const apply = page.getByRole('button', { name: 'Aplicar a mi estrategia' }).first();
  await apply.click();
  await expect(page.getByText(/Propuesta aplicada: la viabilidad pasa de \d+ a \d+/)).toBeVisible();
  await expect.poll(async () => Object.keys((await compite())['adopt'] as object).length).toBe(1);

  // Plan de acción: marcar el primer hito (`compite.road`).
  await section(page, 'estrategia');
  await detailTab(page, 'estrategia');
  await tool(page, 'Plan de acción').click();
  await page.getByRole('button', { name: 'Ver fase' }).click();
  const first = page.getByRole('checkbox').first();
  await first.click();
  await expect(first).toHaveAttribute('aria-checked', 'true');
  await expect.poll(async () => Object.keys((await compite())['road'] as object).length).toBe(1);
  await expect(page.locator('.cp-pl-k', { hasText: 'hitos hechos' })).toContainText(/^1\/\d+/);

  expect(await violations(page)).toEqual([]);
});

test('Compite: tu precio y tu público, aconsejados por la competencia pero decididos por ti', async ({
  page,
}) => {
  await openCompite(page);
  await writeIdea(page);
  const compite = async () => (await panelOf(page))['compite'] ?? {};

  // Precio: sin decidir, nada se aplica solo.
  await section(page, 'precio');
  await detailTab(page, 'precio');
  await tool(page, 'Mi precio').click();
  const panel = page.getByRole('region', { name: 'Mi precio' });
  await expect(panel.getByText(/el precio final lo decides tú/)).toBeVisible();
  await expect(panel.getByText('Te lo aconsejamos')).toHaveCount(1);
  expect((await compite())['price']).toBeUndefined();

  // Los precios salen de tus fichas de competidores (apartado 1): con 2 ya hay una banda tuya.
  await panel.getByRole('button', { name: /Apuntar precios/ }).click();
  await expect(page.getByRole('heading', { name: '¿Contra quién compites?' })).toBeVisible();
  for (const [name, price] of [
    ['Academia Norte', '15'],
    ['Profe Sur', '25'],
  ] as const) {
    await page.getByRole('textbox', { name: 'Nombre del competidor' }).fill(name);
    await page.getByRole('button', { name: 'Añadir', exact: true }).click();
    const card = page.locator('.cs-card').filter({ hasText: name });
    const cost = card.getByRole('textbox', { name: /Lo que cobra/ });
    await cost.fill(price);
    await cost.blur();
  }
  await expect
    .poll(async () => ((await compite())['sheet'] as { price?: number }[] | undefined)?.map((r) => r.price))
    .toEqual([15, 25]);

  // Escribes tu precio y ves dónde queda frente a tu competencia.
  await section(page, 'precio');
  await detailTab(page, 'precio');
  await tool(page, 'Mi precio').click();
  await expect(panel.getByText('Tu banda:')).toBeVisible();
  await panel.getByRole('textbox', { name: 'Precio', exact: true }).fill('21');
  await expect(panel.locator('.cp-pr-verdict')).toContainText('Precio de mercado');
  await expect.poll(async () => ((await compite())['price'] as { v?: number } | undefined)?.v).toBe(21);
  expect(await violations(page)).toEqual([]);

  // Público: eliges uno de los perfiles (o lo escribes), se guarda en idea.audience como en la clásica.
  await section(page, 'publico');
  await detailTab(page, 'publico');
  await tool(page, 'Mi público').click();
  const aud = page.getByRole('region', { name: 'Mi público' });
  await aud.getByText('Ver ideas de público y su competencia').click();
  await expect(aud.getByText(/El público lo eliges tú/)).toBeVisible();
  await expect(aud.getByText(/Muy disputado|Disputado|Con hueco/).first()).toBeVisible();
  await aud.getByRole('button', { name: 'Elegir este público' }).first().click();
  await expect(page.getByText('Público guardado')).toBeVisible();
  await expect(aud.getByRole('button', { name: 'Es tu público' })).toHaveAttribute('aria-pressed', 'true');
  const idea = async () => ((await panelOf(page))['idea'] as { audience?: string }).audience;
  await expect.poll(idea).toMatch(/\S/);

  await aud
    .getByRole('textbox', { name: /Escríbelo con tus palabras/ })
    .fill('Padres de alumnos de ESO en Madrid');
  await expect.poll(idea).toBe('Padres de alumnos de ESO en Madrid');
  expect(await violations(page)).toEqual([]);

  // La viabilidad enseña tu precio, y desde ahí se abre la herramienta en su pestaña.
  await section(page, 'estrategia');
  await detailTab(page, 'estrategia');
  await tool(page, 'Viabilidad').click();
  await page.getByRole('button', { name: 'Revisar mi precio' }).click();
  await expect(page).toHaveURL(/#\/ruta\/precio$/);
  await expect(page.getByRole('tab', { name: 'Del mercado' })).toHaveAttribute('aria-selected', 'true');
  await expect(panel).toBeVisible();
});
