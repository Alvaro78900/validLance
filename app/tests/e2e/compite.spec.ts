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
  await expect(page.getByRole('heading', { name: 'Tu idea de negocio' })).toBeVisible();
}

const tools = (page: Page) => page.getByRole('group', { name: 'Abre o cierra cada herramienta' });
// Las tres principales dicen además su estado («Mi precio 21 €/h»): se buscan por cómo empiezan.
const tool = (page: Page, name: string) => tools(page).getByRole('button', { name: new RegExp(`^${name}`) });

/** Enseña las herramientas de «Más análisis». */
async function more(page: Page): Promise<void> {
  const button = tools(page).getByRole('button', { name: 'Más análisis' });
  if ((await button.getAttribute('aria-expanded')) !== 'true') await button.click();
}

/** Escribe la idea y espera a que las herramientas aparezcan solas (sin botón de analizar). */
async function writeIdea(page: Page, text = IDEA): Promise<void> {
  await page.getByRole('textbox', { name: 'Tu idea de negocio' }).fill(text);
  await expect(tools(page)).toBeVisible({ timeout: 10_000 });
}

test('Compite: escribes la idea y el análisis se actualiza solo, sin pasos', async ({ page }) => {
  await openCompite(page);
  const box = page.getByRole('textbox', { name: 'Tu idea de negocio' });

  // Muy corta: no hay nada que analizar todavía.
  await box.fill('Clases');
  await page.getByRole('button', { name: 'Ver mi competencia' }).click();
  await expect(page.getByRole('alert')).toHaveText(/al menos una frase/);

  await box.fill(IDEA);
  await expect(page.getByText('Lo que entendemos de tu idea')).toBeVisible();
  // Sin pulsar nada: al dejar de escribir aparecen las herramientas (y no hay animación de pasos).
  await expect(tools(page)).toBeVisible({ timeout: 10_000 });
  await expect(page.getByRole('heading', { name: /Analizando/ })).toHaveCount(0);
  await expect(box).toBeVisible();
  await expect(page.getByText('Al día')).toBeVisible();

  // Nada viene abierto: la persona elige.
  await expect(page.getByText('Elige arriba por dónde empezar.')).toBeVisible();
  await expect(tool(page, 'Mis competidores')).toHaveAttribute('aria-pressed', 'false');
  await more(page);
  await tool(page, 'Nivel de competencia').click();
  await tool(page, 'Competidores reales').click();
  const level = page.getByRole('heading', { name: /^Competencia (alta|media|baja) en clases particulares/ });
  await expect(level).toBeVisible();
  const name = /Competencia (alta|media|baja)/.exec((await level.textContent()) ?? '')?.[1] ?? '';
  await expect(
    page.getByRole('heading', { name: `Cómo plantear tu servicio con competencia ${name}` }),
  ).toBeVisible();
  await expect(page.getByRole('link', { name: /Superprof/ }).first()).toHaveAttribute(
    'href',
    'https://www.superprof.es',
  );
  await expect(page.getByRole('img', { name: /Puntuación de viabilidad/ })).toHaveCount(0);

  // Se guarda en los datos compartidos con el formato de la clásica.
  const panel = await panelOf(page);
  const ran = (panel['compite'] as { ran?: { text?: string; key?: string; at?: number; det?: unknown } }).ran;
  expect(ran?.text).toBe(IDEA);
  expect(JSON.parse(ran?.key ?? 'null')).toEqual([IDEA, expect.any(Object)]);
  expect(typeof ran?.at).toBe('number');
  expect(ran?.det).toBeTruthy();

  const axe = await new AxeBuilder({ page }).include('main').analyze();
  expect(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`)).toEqual(
    [],
  );

  // «Listo» recoge la idea en pequeño.
  await page.getByRole('button', { name: 'Listo' }).click();
  await expect(page.getByRole('region', { name: 'La idea que analizaste' })).toContainText(
    'Clases particulares',
  );

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Descargar' }).click();
  expect((await download).suggestedFilename()).toMatch(/^analisis-mercado-.+\.md$/);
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

test('Compite: abrir y cerrar herramientas libremente, mercado y fuentes', async ({ page }) => {
  await openCompite(page);
  await writeIdea(page);

  // Abrir una no cierra las demás: no es un recorrido.
  await more(page);
  await tool(page, 'Competidores reales').click();
  await tool(page, 'Mercado y captación').click();
  await expect(tool(page, 'Mercado y captación')).toHaveAttribute('aria-pressed', 'true');
  await expect(tool(page, 'Competidores reales')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('list', { name: /Embudo de mercado/ })).toBeVisible();

  // Cerrar desde el propio panel.
  await page.getByRole('button', { name: 'Cerrar Competidores reales' }).click();
  await expect(tool(page, 'Competidores reales')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByRole('region', { name: 'Competidores reales' })).toHaveCount(0);

  // Mover el alcance geográfico se guarda en tus datos (compite.mkt), como en la clásica.
  await page.getByRole('slider', { name: /Alcance geográfico/ }).fill('50');
  await expect
    .poll(async () => ((await panelOf(page))['compite'] as { mkt?: { geo?: number } }).mkt?.geo)
    .toBe(50);
  await page.getByRole('button', { name: 'Volver a los valores calculados' }).click();
  await expect(page.getByText('Valores calculados restaurados')).toBeVisible();

  // La viabilidad es una herramienta más, y lleva a las fuentes.
  await tool(page, 'Viabilidad').click();
  await expect(page.getByRole('img', { name: /Puntuación de viabilidad: \d+ sobre 100/ })).toBeVisible();
  await page.getByRole('button', { name: /Ver de dónde sale cada cifra/ }).click();
  await expect(tool(page, 'Fuentes')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('Fuentes publicadas que hemos consultado')).toBeVisible();

  // «Abrir todas» y «Cerrar todas».
  await page.getByRole('button', { name: 'Abrir todas' }).click();
  await expect(page.locator('.cp-tp')).toHaveCount(13);
  const axe = await new AxeBuilder({ page }).include('main').analyze();
  expect(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`)).toEqual(
    [],
  );
  await page.getByRole('button', { name: 'Cerrar todas' }).click();
  await expect(page.locator('.cp-tp')).toHaveCount(0);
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
  await writeIdea(page);
  const compite = async () => (await panelOf(page))['compite'] ?? {};

  // Sin gráficos ni mapas hechos de antemano: el mapa lo monta la persona.
  await more(page);
  await tool(page, 'Mapa').click();
  await expect(page.getByText('Tu mapa está vacío.')).toBeVisible();
  await expect(page.getByRole('group', { name: /mapa de la competencia|Lienzo/i })).toHaveCount(0);
  await tool(page, 'Alternativas del sector').click();
  await expect(page.getByRole('region', { name: 'Alternativas del sector' })).toBeVisible();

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
  await tool(page, 'Riesgos y estrategia').click();
  await expect(page.getByRole('heading', { name: /Riesgos/ }).first()).toBeVisible();
  await expect(page.getByText('0 de 3 prioridades marcadas')).toBeVisible();
  const star = page.getByRole('button', { name: /^Marcar como prioridad/ }).first();
  await star.click();
  await expect(page.getByText('1 de 3 prioridades marcadas')).toBeVisible();
  await expect.poll(async () => Object.keys((await compite())['star'] as object).length).toBe(1);

  // Aplicar una propuesta cambia la viabilidad y lo avisa (`compite.adopt`).
  await tool(page, 'Diferénciate').click();
  const apply = page.getByRole('button', { name: 'Aplicar a mi estrategia' }).first();
  await apply.click();
  await expect(page.getByText(/Propuesta aplicada: la viabilidad pasa de \d+ a \d+/)).toBeVisible();
  await expect.poll(async () => Object.keys((await compite())['adopt'] as object).length).toBe(1);

  // Plan de acción: marcar el primer hito (`compite.road`).
  await tool(page, 'Plan de acción').click();
  await page.getByRole('button', { name: 'Ver fase' }).click();
  const first = page.getByRole('checkbox').first();
  await first.click();
  await expect(first).toHaveAttribute('aria-checked', 'true');
  await expect.poll(async () => Object.keys((await compite())['road'] as object).length).toBe(1);
  await expect(page.locator('.cp-pl-k', { hasText: 'hitos hechos' })).toContainText(/^1\/\d+/);

  await page.getByRole('button', { name: 'Abrir todas' }).click();
  const axe = await new AxeBuilder({ page }).include('main').analyze();
  expect(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`)).toEqual(
    [],
  );
});

test('Compite: tu precio y tu público, aconsejados por la competencia pero decididos por ti', async ({
  page,
}) => {
  await openCompite(page);
  await writeIdea(page);
  const compite = async () => (await panelOf(page))['compite'] ?? {};

  // Precio: sin decidir, nada se aplica solo.
  await tool(page, 'Mi precio').click();
  const panel = page.getByRole('region', { name: 'Mi precio' });
  await expect(panel.getByText(/el precio final lo decides tú/)).toBeVisible();
  await expect(panel.getByText('Te lo aconsejamos')).toHaveCount(1);
  expect((await compite())['price']).toBeUndefined();

  // Los precios salen de tus fichas de competidores: con 2 ya hay una banda tuya.
  await panel.getByRole('button', { name: /Apuntar precios/ }).click();
  const mine = page.getByRole('region', { name: 'Mis competidores' });
  for (const [name, price] of [
    ['Academia Norte', '15'],
    ['Profe Sur', '25'],
  ] as const) {
    await mine.getByRole('textbox', { name: /Nombre del competidor/ }).fill(name);
    await mine.getByRole('button', { name: 'Añadir', exact: true }).click();
    const card = mine.getByRole('listitem').filter({ hasText: name });
    await card.getByRole('textbox', { name: /Lo que cobra/ }).fill(price);
  }
  await expect(panel.getByText('Tu banda:')).toBeVisible();
  await expect
    .poll(async () => ((await compite())['sheet'] as { price?: number }[] | undefined)?.map((r) => r.price))
    .toEqual([15, 25]);

  // Escribes tu precio y ves dónde queda frente a tu competencia.
  await panel.getByRole('textbox', { name: 'Precio', exact: true }).fill('21');
  await expect(panel.locator('.cp-pr-verdict')).toContainText('Precio de mercado');
  await expect.poll(async () => ((await compite())['price'] as { v?: number } | undefined)?.v).toBe(21);

  // Público: eliges uno de los perfiles (o lo escribes), se guarda en idea.audience como en la clásica.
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

  // La viabilidad enseña tu precio.
  await more(page);
  await tool(page, 'Viabilidad').click();
  await expect(page.getByRole('button', { name: 'Revisar mi precio' })).toBeVisible();

  const axe = await new AxeBuilder({ page }).include('main').analyze();
  expect(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`)).toEqual(
    [],
  );
});
