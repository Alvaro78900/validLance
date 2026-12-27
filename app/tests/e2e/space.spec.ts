import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, openWithClassicData, test } from './fixtures';

const panelOf = (page: Page) =>
  page.evaluate(
    () => JSON.parse(localStorage.getItem('lv_panel_v1') ?? '{}') as Record<string, Record<string, unknown>>,
  );

// Sin público ni precio en la frase: la app los preguntará.
const IDEA = 'Quiero dar clases de matemáticas por videollamada en Madrid.';
// Con público y precio: no pregunta nada más.
const FULL_IDEA =
  'Clases particulares de matemáticas online para alumnos de ESO. Mi cliente ideal son padres preocupados. Cobraría 20 € la hora.';

const violations = async (page: Page) =>
  (await new AxeBuilder({ page }).include('main').analyze()).violations.map(
    (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`,
  );

/** Analiza una idea completa (sin animaciones) y deja las dos estrellas a la vista. */
async function analyzed(page: Page): Promise<void> {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./#/ruta/compite');
  await page.getByRole('button', { name: 'Analizar mi competencia' }).click();
  await page.getByRole('textbox', { name: '¿Qué vas a vender y a quién?' }).fill(FULL_IDEA);
  await page.getByRole('button', { name: 'Seguir' }).click();
  await expect(page.getByText('Aún no has apuntado contra quién compites.')).toBeVisible();
}

const addRival = async (page: Page, name: string) => {
  await page.getByRole('textbox', { name: 'Nombre del competidor' }).fill(name);
  await page.getByRole('button', { name: 'Añadir', exact: true }).click();
  return page.locator('.cs-card').filter({ hasText: name });
};

test('Compite: tocas la capa de energía, contestas lo que falta y salen Público y Precio', async ({
  page,
}) => {
  await openWithClassicData(page, '#/ruta');
  // El proyecto de prueba ya trae público: se quita para ver las preguntas completas.
  await page.evaluate(() => {
    const panel = JSON.parse(localStorage.getItem('lv_panel_v1') ?? '{}') as { idea?: { audience?: string } };
    if (panel.idea) panel.idea.audience = '';
    localStorage.setItem('lv_panel_v1', JSON.stringify(panel));
  });
  await page.reload();
  await page.getByRole('link', { name: /¿Contra quién compites\?/ }).click();
  await expect(page.getByText('Toca la capa de energía para empezar')).toBeVisible();
  await expect(page.getByRole('textbox')).toHaveCount(0);
  expect(await violations(page)).toEqual([]);

  // Con el teclado.
  await page.getByRole('button', { name: 'Analizar mi competencia' }).focus();
  await page.keyboard.press('Enter');
  await page.getByRole('textbox', { name: '¿Qué vas a vender y a quién?' }).fill(IDEA);
  await page.getByRole('button', { name: 'Seguir' }).click();
  // De uno en uno, y lo que no sepas se puede saltar.
  await page.getByRole('textbox', { name: '¿A quién se lo quieres vender?' }).fill('Padres de ESO');
  await page.getByRole('button', { name: 'Seguir' }).click();
  await page.getByRole('button', { name: 'Saltar' }).click();

  // Mientras analiza, las balizas; después, las dos estrellas.
  await expect(page.getByText('Analizando tu competencia…')).toBeVisible();
  await expect(page.locator('.sp-beacon')).toHaveCount(5);
  await expect(page.getByText('Aún no has apuntado contra quién compites.')).toBeVisible({ timeout: 10_000 });
  await expect(page.locator('.sp-beacon')).toHaveCount(0);
  const panel = await panelOf(page);
  expect(panel['compite']['ran']).toBeTruthy();
  expect(panel['compite']['summary']).toBeTruthy();
  expect(panel['idea']['audience']).toBe('Padres de ESO');
  expect(await violations(page)).toEqual([]);

  // La estrella morada lleva al apartado Público.
  await page.getByRole('link', { name: /^Público/ }).click();
  await expect(page.getByRole('heading', { name: '¿A quién le vendes?' })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'A quién le vendes' })).toHaveValue('Padres de ESO');
  await page.getByRole('tab', { name: 'Quién atiende' }).click();
  await expect(page.getByRole('heading', { name: 'Quién va a por cada grupo' })).toBeVisible();
  await page.getByRole('tab', { name: 'Del sector' }).click();
  const audience = page.getByRole('region', { name: 'Público', exact: true });
  await expect(audience.getByRole('heading', { name: /A quién le venden/ })).toBeVisible();
  await expect(audience.getByText('No tengo opiniones reales')).toBeVisible();
  expect(await violations(page)).toEqual([]);

  // La roja, al apartado Precio. El precio se decide allí, con tus costes y con su porqué.
  await page.getByRole('button', { name: 'Volver' }).click();
  await page.getByRole('link', { name: /^Precio/ }).click();
  await expect(page.getByRole('heading', { name: '¿Cuánto cobras?' })).toBeVisible();
  await page.getByRole('tab', { name: 'Del mercado' }).click();
  const market = page.getByRole('region', { name: 'Precio', exact: true });
  await expect(market.getByRole('heading', { name: 'Dónde colocar el tuyo' })).toBeVisible();
  expect(await violations(page)).toEqual([]);
  await page.getByRole('tab', { name: 'Tu precio' }).click();
  const mine = page.getByRole('region', { name: 'Tu precio frente a ellos' });
  await expect(mine.getByRole('status')).toHaveText('Tu precio: sin decidir.');
  await page.getByText('¿Ganas dinero con ese precio?').click();
  const cost = page.getByRole('textbox', { name: /Te cuesta cada venta/ });
  await cost.fill('10');
  await cost.blur();
  await mine.getByRole('button', { name: /^Con 60 % de margen: 25/ }).click();
  await mine.getByRole('button', { name: /^Quedarme con 25/ }).click();
  await page.getByRole('button', { name: 'Cubre mis costes y me deja margen' }).click();
  await expect(mine.getByRole('status')).toContainText('Cubre mis costes');
  await expect(mine.getByRole('status')).toContainText('25');
  expect(await violations(page)).toEqual([]);

  // Al volver, ya está analizado.
  await page.goto('./#/ruta/compite');
  await page.reload();
  await expect(page.getByText('Aún no has apuntado contra quién compites.')).toBeVisible();

  // Las 4 respuestas y los 5 avanzados, con «Atrás» de vuelta a Compite.
  await page.getByRole('button', { name: 'Ver análisis completo' }).click();
  await expect(page.locator('.ca-list--answers > li')).toHaveCount(4);
  await expect(page.locator('.ca-list--more > li')).toHaveCount(5);
  await page.getByRole('button', { name: 'Volver' }).click();
  await expect(page.getByText('Aún no has apuntado contra quién compites.')).toBeVisible();
});

test('Compite: lo que ya dices en la idea no se vuelve a preguntar', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./#/ruta/compite');
  await page.getByRole('button', { name: 'Analizar mi competencia' }).click();
  await page
    .getByRole('textbox', { name: '¿Qué vas a vender y a quién?' })
    .fill('Clases de matemáticas para alumnos de ESO. Mi cliente ideal son padres. Cobraría 20 € la hora.');
  await page.getByRole('button', { name: 'Seguir' }).click();
  await expect(page.getByText('Aún no has apuntado contra quién compites.')).toBeVisible();
});

test('Compite: 4 respuestas; Competidores queda listo, se compara contigo y Astro responde', async ({
  page,
}) => {
  await analyzed(page);
  await page.getByRole('button', { name: 'Ver análisis completo' }).click();
  await expect(page.getByText('0 de 4 listas')).toBeVisible();
  await page.getByText('Avanzado: 5 apartados más').click();
  await expect(page.getByRole('button', { name: /^Opiniones/ })).toBeVisible();
  expect(await violations(page)).toEqual([]);

  // «Ahora» lleva al apartado y deja el foco en lo que hay que rellenar.
  await page.getByRole('button', { name: 'Añade tu primer competidor' }).click();
  await expect(page.getByRole('heading', { name: '¿Contra quién compites?' })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Nombre del competidor' })).toBeFocused();
  await page.getByText('Para qué sirve este apartado').click();
  await expect(page.getByText(/Son quienes ya resuelven el problema/)).toBeVisible();

  for (const [name, type, size, cost] of [
    ['Academia Sol', 'Directo', 'Pequeño', '18'],
    ['Profe Online', 'Directo', 'Pequeño', '20'],
    ['Vídeos gratis', 'Sustituto', 'Grande', '0'],
  ] as const) {
    const card = await addRival(page, name);
    await card.getByRole('button', { name: type, exact: true }).click();
    await card.getByText('Más datos (opcional)').click();
    await card.getByRole('button', { name: size, exact: true }).click();
    const paid = card.getByRole('textbox', { name: /Lo que cobra/ });
    await paid.fill(cost);
    await paid.blur();
  }
  await expect(page.locator('.cs-conclusion')).toContainText('Compites con 2 directos y 1 sustituto');
  // El «0» es gratis, no «sin precio».
  await expect(page.locator('.cs-card').filter({ hasText: 'Vídeos gratis' })).toContainText('Gratis');
  await expect(page.locator('.cs-grid')).toContainText('Academia Sol');
  expect(await violations(page)).toEqual([]);

  // Astro responde con reglas y lo dice.
  await page.getByText('Preguntar a Astro').click();
  await expect(page.getByText('todavía no es una IA')).toBeVisible();
  await page.getByRole('group', { name: 'Preguntas frecuentes' }).getByRole('button').first().click();
  await expect(page.locator('.cs-reply')).not.toBeEmpty();
  expect(await violations(page)).toEqual([]);

  // Al volver, la tarjeta está lista y recupera el foco.
  await page.getByRole('button', { name: 'Resumen' }).click();
  await expect(page.getByText('1 de 4 listas')).toBeVisible();
  await expect(page.locator('.ca-lead')).toHaveText('Compites con 3. Cobran desde gratis hasta 20 €.');
  await expect(page.locator('#cs-tile-competidores')).toBeFocused();
  await expect(page.locator('#cs-tile-competidores')).toContainText('Listo');
  await expect(page.locator('#cs-tile-competidores')).toContainText(
    'Academia Sol, Profe Online y Vídeos gratis.',
  );
  expect(await violations(page)).toEqual([]);

  // Tú y ellos: ordenados por precio; al tocar uno se abre su ficha.
  const faces = page.locator('.ca-face');
  await expect(faces).toHaveCount(4);
  await expect(faces.nth(0)).toContainText('Precio sin decidir');
  await expect(faces.nth(1)).toContainText('Vídeos gratis');
  await expect(faces.nth(3)).toContainText('20 €');
  await faces.nth(3).click();
  await expect(page.locator('.cs-card[open]')).toHaveCount(1);
  await expect(page.locator('.cs-card[open]')).toContainText('Profe Online');

  await page.goto('./#/proyecto');
  await page.getByRole('button', { name: /^Competencia/ }).click();
  await expect(page.getByRole('dialog').getByText(/Compites con/)).toBeVisible();
});

test('Compite por apartados: rival, queja, mapa, semáforo y frase guardada', async ({ page }) => {
  await analyzed(page);

  // 1 · Competidores: quién es y cómo cobra.
  await page.goto('./#/ruta/competidores');
  const card = await addRival(page, 'Academia Norte');
  await card.getByRole('button', { name: 'Directo', exact: true }).click();
  await card.getByText('Más datos (opcional)').click();
  await card.getByRole('button', { name: 'Suscripción' }).click();
  expect(await violations(page)).toEqual([]);

  // 3 · Público: sus quejas, sin volver a preguntar el nombre.
  await page.goto('./#/ruta/publico');
  await page.getByRole('tab', { name: 'Quejas' }).click();
  const complaints = page.getByRole('region', { name: 'Quejas sobre tus rivales' });
  await complaints.getByRole('textbox', { name: /De qué se quejan/ }).fill('Tardan mucho en contestar');
  await complaints.getByRole('textbox', { name: /De qué se quejan/ }).blur();
  await complaints
    .getByRole('button', { name: 'Plazo claro por escrito y, si no se cumple, no lo cobras' })
    .click();
  expect(await violations(page)).toEqual([]);

  // 9 · Estrategia: el mapa lo pones tú, tocando 2 criterios.
  await page.goto('./#/ruta/estrategia');
  await page.getByText('Tu mapa: dónde estás tú y dónde ellos').click();
  const map = page.getByRole('region', { name: 'Posición' });
  await map.getByRole('button', { name: 'Rapidez', exact: true }).click();
  await map.getByRole('button', { name: 'Confianza', exact: true }).click();
  const board = map.locator('.es-map');
  await board.scrollIntoViewIfNeeded();
  const size = (await board.boundingBox())?.width ?? 0;
  // Tu ficha, tocando el mapa (abajo a la derecha); el rival, arriba a la izquierda.
  await board.click({ position: { x: size * 0.8, y: size * 0.8 } });
  await map
    .getByRole('group', { name: 'Ficha que colocas' })
    .getByRole('button', { name: 'Academia Norte' })
    .click();
  await board.click({ position: { x: size * 0.2, y: size * 0.2 } });
  await expect(map.getByRole('status')).toContainText('más rapidez y menos confianza');
  // Arrastrar y mover con el teclado.
  const token = map.getByRole('button', { name: /^AN\. Academia Norte: Rapidez/ });
  await token.scrollIntoViewIfNeeded();
  const from = await token.boundingBox();
  if (!from) throw new Error('sin ficha');
  await page.mouse.move(from.x + 22, from.y + 22);
  await page.mouse.down();
  await page.mouse.move(from.x + 22 + size * 0.2, from.y + 22, { steps: 5 });
  await page.mouse.up();
  await expect(token).toHaveAccessibleName(/Rapidez (39|40|41) de 100/);
  await token.press('ArrowRight');
  await expect(token).toHaveAccessibleName(/Rapidez (49|50|51) de 100/);
  await token.press('ArrowLeft');
  expect(await violations(page)).toEqual([]);

  // 5 · Producto: el semáforo.
  await page.goto('./#/ruta/producto');
  const lights = page.getByRole('region', { name: 'Tú contra ellos, punto por punto' });
  await lights.getByRole('button', { name: 'Rapidez' }).click();
  await lights.getByRole('button', { name: 'Tu idea en Rapidez: bien' }).click();
  await lights.getByRole('button', { name: 'Academia Norte en Rapidez: mal' }).click();
  await expect(lights.getByText('Aquí ganas')).toBeVisible();
  expect(await violations(page)).toEqual([]);

  // 9 · Estrategia: la frase sale sola y se guarda.
  await page.goto('./#/ruta/estrategia');
  await page.locator('details.es-before > summary').click();
  const phrase = page.getByRole('region', { name: 'Tu frase' });
  await expect(phrase.getByText(/Frente a Academia Norte, nuestro hueco está en rapidez/)).toBeVisible();
  await phrase.getByRole('button', { name: 'Guardar en el proyecto' }).click();
  await expect(phrase.getByRole('status')).toHaveText('Guardada.');

  await page.goto('./#/proyecto');
  await page.getByRole('button', { name: /^Competencia/ }).click();
  await expect(page.getByRole('dialog').getByText(/Frente a Academia Norte/)).toBeVisible();
  await page.goto('./#/ruta/estrategia');
  await page.reload();
  await page.locator('details.es-before > summary').click();
  await expect(phrase.getByText(/Frente a Academia Norte/)).toBeVisible();
});

test('Público y Precio: decides con barras, tu margen y el mapa, y quedan listos', async ({ page }) => {
  await analyzed(page);
  await page.goto('./#/ruta/competidores');
  for (const [name, cost] of [
    ['Academia Sol', '20'],
    ['Profe Online', '30'],
  ] as const) {
    const card = await addRival(page, name);
    const paid = card.getByRole('textbox', { name: /Lo que cobra/ });
    await paid.fill(cost);
    await paid.blur();
  }

  // Público: dos grupos, quién va a por cada uno y cuál es el tuyo.
  await page.goto('./#/ruta/publico');
  // El público ya salió de la idea: no se vuelve a pedir.
  await expect(page.getByRole('textbox', { name: 'A quién le vendes' })).toHaveValue(/padres/i);
  await page.getByRole('button', { name: 'Añade 2 grupos de clientes' }).click();
  await expect(page.locator('#pu-new')).toBeFocused();
  for (const group of ['Padres de ESO', 'Adultos']) {
    await page.locator('#pu-new').fill(group);
    await page.getByRole('button', { name: 'Añadir grupo' }).click();
  }
  const parents = page.locator('.pu-seg').filter({ hasText: 'Padres de ESO' });
  await parents.getByRole('button', { name: 'Academia Sol: sin mirar' }).click();
  await parents.getByRole('button', { name: 'Profe Online: sin mirar' }).click();
  await parents.getByRole('button', { name: 'Profe Online: va a por ellos' }).click();
  const adults = page.locator('.pu-seg').filter({ hasText: 'Adultos' });
  for (const rival of ['Academia Sol', 'Profe Online']) {
    await adults.getByRole('button', { name: `${rival}: sin mirar` }).click();
    await adults.getByRole('button', { name: `${rival}: va a por ellos` }).click();
  }
  await expect(adults).toContainText('Hueco posible');
  await parents.getByRole('button', { name: 'Es mi público' }).click();
  await expect(page.locator('.cs-conclusion')).toHaveText(
    'Vas a por «Padres de ESO»: 1 de 2 rivales que has mirado también va a por ellos.',
  );
  expect(await violations(page)).toEqual([]);

  // Las quejas, con un toque, dan el gráfico.
  await page.getByRole('tab', { name: 'Quejas' }).click();
  await page
    .getByRole('group', { name: 'Quejas de Academia Sol' })
    .getByRole('button', { name: 'Tarda' })
    .click();
  await expect(page.locator('.pu-themes')).toContainText('1 de 1');
  expect(await violations(page)).toEqual([]);

  // Hablar con personas: se cuenta y se puede deshacer.
  await page.getByRole('tab', { name: 'Tu cliente' }).click();
  await page.getByRole('button', { name: 'Tiene el problema' }).click();
  await page.getByRole('button', { name: 'No lo tiene' }).click();
  await expect(page.locator('.pu-count')).toHaveText('Has hablado con 2: 1 tiene el problema.');
  await page.getByRole('button', { name: 'Quitar la última' }).click();
  await expect(page.locator('.pu-count')).toHaveText('Has hablado con 1: 1 tiene el problema.');
  await page.getByText('Tu cliente ideal: qué le pasa y qué busca').click();
  const when = page.getByRole('textbox', { name: /^Cuando/ });
  await when.fill('hay un examen');
  await when.blur();
  await expect(page.locator('.pu-job')).toContainText('Cuando hay un examen');
  expect(await violations(page)).toEqual([]);

  // Precio: se prueba, se ve el margen y se guarda solo al tocar el botón. Con flechas en las pestañas.
  await page.goto('./#/ruta/precio');
  await page.getByRole('tab', { name: 'Tu precio' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: 'Qué incluyen' })).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await page.getByText('¿Ganas dinero con ese precio?').click();
  for (const [name, value] of [
    [/Te cuesta cada venta/, '10'],
    [/Gastos fijos/, '600'],
    [/Ventas al mes/, '50'],
  ] as const) {
    const field = page.getByRole('textbox', { name });
    await field.fill(value);
    await field.blur();
  }
  await page.getByRole('slider', { name: /Prueba un precio/ }).fill('25');
  await expect(page.locator('.pr-stats')).toContainText('más que 1 y menos que 1 de 2 rivales');
  await expect(page.locator('.pr-stats')).toContainText('15 €');
  await expect(page.locator('.pr-stats')).toContainText('40');
  await expect(page.locator('.pr-month')).toContainText('ganarías 150 €');
  await expect(page.getByRole('status').first()).toHaveText('Tu precio: sin decidir.');
  await page.getByRole('button', { name: 'Quedarme con 25 €' }).click();
  await expect(page.locator('.cs-conclusion')).toHaveText(
    'Cobras 25 €: más que 1 y menos que 1 de 2 rivales, y ganas 15 € por venta (60 %).',
  );
  expect(await violations(page)).toEqual([]);

  // Qué incluye cada uno: lo que solo tienes tú.
  await page.getByRole('tab', { name: 'Qué incluyen' }).click();
  await page.getByRole('button', { name: '+ Garantía' }).click();
  await page.getByRole('button', { name: 'Tú, Garantía: sin mirar' }).click();
  for (const rival of ['Academia Sol', 'Profe Online']) {
    await page.getByRole('button', { name: `${rival}, Garantía: sin mirar` }).click();
    await page.getByRole('button', { name: `${rival}, Garantía: sí` }).click();
  }
  await expect(page.locator('.pr-note--good')).toContainText('Solo tú: Garantía');
  expect(await violations(page)).toEqual([]);

  // El mapa lo colocas tú con las notas de sus reseñas.
  await page.getByRole('tab', { name: 'Mapa' }).click();
  await expect(page.locator('.qm')).toHaveCount(0);
  for (const [rival, rating] of [
    ['Academia Sol', '4,6'],
    ['Profe Online', '3,9'],
  ] as const) {
    const field = page.getByRole('textbox', { name: `Nota de ${rival} (1 a 5)` });
    await field.fill(rating);
    await field.blur();
    await expect(field).toHaveValue(rating);
  }
  await expect(page.locator('.qm .qm-dot')).toHaveCount(2);
  expect(await violations(page)).toEqual([]);

  // Todo se resume en Tu proyecto.
  await page.goto('./#/proyecto');
  await page.getByRole('button', { name: /^Competencia/ }).click();
  await expect(page.getByRole('dialog').getByText('Listo', { exact: true })).toHaveCount(2);
  await page.reload();
  await page.goto('./#/ruta/precio');
  await expect(page.locator('.cs-conclusion')).toContainText('Cobras 25 €');
});

test('Estrategia: diagnóstico, comparativa y un plan de 3 acciones que deja el apartado listo', async ({
  page,
}) => {
  await analyzed(page);
  await page.goto('./#/ruta/competidores');
  for (const [name, cost] of [
    ['Academia Sol', '30'],
    ['Profe Online', '12'],
  ] as const) {
    const card = await addRival(page, name);
    const paid = card.getByRole('textbox', { name: /Lo que cobra/ });
    await paid.fill(cost);
    await paid.blur();
  }
  await page.goto('./#/ruta/publico');
  await page.getByRole('tab', { name: 'Quejas' }).click();
  const complaints = page.getByRole('region', { name: 'Quejas sobre tus rivales' });
  await complaints.getByRole('button', { name: 'Tarda' }).click();

  await page.goto('./#/ruta/estrategia');
  await expect(page.locator('.cs-missing')).toContainText('Falta: elegir tus 3 acciones.');
  expect(await violations(page)).toEqual([]);

  // Diagnóstico: abrir Oportunidades y llevar su punto al plan.
  const diagnosis = page.getByRole('region', { name: 'Diagnóstico' });
  await diagnosis.getByRole('button', { name: /Oportunidades/ }).click();
  const sheet = page.getByRole('dialog', { name: 'Oportunidades' });
  await sheet.getByRole('button', { name: 'Añadir al plan' }).first().click();
  await expect(sheet.getByRole('button', { name: 'En tu plan' })).toBeVisible();
  await sheet.getByRole('textbox', { name: 'Añade el tuyo' }).fill('Hay dos institutos al lado');
  await sheet.getByRole('button', { name: 'Añadir', exact: true }).click();
  await expect(sheet.getByText('Hay dos institutos al lado', { exact: true })).toBeVisible();
  expect(await violations(page)).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();

  // Comparativa: tocar un rival enseña qué decir.
  const compare = page.getByRole('region', { name: 'Comparativa' });
  await compare.getByRole('button', { name: /Academia Sol/ }).click();
  const card = page.getByRole('dialog', { name: 'Frente a Academia Sol' });
  await expect(card.getByText('Te damos un plazo claro y lo cumplimos.')).toBeVisible();
  await card.getByRole('textbox', { name: 'Tu respuesta' }).fill('Ven a una clase de prueba');
  await card.getByRole('textbox', { name: 'Tu respuesta' }).blur();
  expect(await violations(page)).toEqual([]);
  await page.keyboard.press('Escape');

  // Plan: dos acciones más escritas y ya está listo.
  const plan = page.getByRole('region', { name: 'Tu plan' });
  for (const text of ['Poner el precio en la web', 'Pedir 3 opiniones']) {
    await plan.getByRole('textbox', { name: 'O escribe una acción' }).fill(text);
    await plan.getByRole('button', { name: 'Añadir', exact: true }).click();
  }
  await expect(page.locator('.cs-conclusion')).toContainText('Tu siguiente paso:');
  await plan.getByRole('checkbox', { name: 'Hecha' }).first().check();
  await expect(page.locator('.cs-conclusion')).toContainText('Poner el precio en la web');
  await expect(plan.getByText('1 de 3 hechas')).toBeVisible();
  expect(await violations(page)).toEqual([]);

  await page.goto('./#/proyecto');
  await page.getByRole('button', { name: /^Competencia/ }).click();
  await expect(page.getByRole('dialog').getByText(/^Siguiente: Poner el precio en la web/)).toBeVisible();
});
