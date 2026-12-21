import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { PANEL, expect, openWithClassicData, test, waitForApp } from './fixtures';

const panelOf = (page: Page) =>
  page.evaluate(
    () => JSON.parse(localStorage.getItem('lv_panel_v1') ?? '{}') as Record<string, Record<string, unknown>>,
  );

/** Abre la app con un perfil ya hecho (como si lo hubieras rellenado en la clásica). */
async function openWithProfile(page: Page): Promise<void> {
  await page.goto('./');
  const panel = {
    ...(JSON.parse(PANEL) as Record<string, unknown>),
    me: {
      v: 1,
      name: 'Lucía',
      occ: 'est',
      res: ['nov'],
      goal: 'clase',
      hours: 3,
      when: [],
      cap: 'c0',
      done: true,
      at: 1,
    },
    route: { done: {}, sig: '', at: 0, open: false },
  };
  await page.evaluate((value) => {
    localStorage.setItem('lv_panel_v1', value);
  }, JSON.stringify(panel));
  await page.reload();
  await waitForApp(page);
}

test('preparar mi ruta: 5 preguntas y la ruta queda guardada como en la clásica', async ({ page }) => {
  await openWithClassicData(page);
  await expect(page.getByRole('heading', { name: 'Lucía, ¿preparamos tu ruta?' })).toBeVisible();
  await page.getByRole('button', { name: 'Preparar mi ruta' }).click();
  const sheet = page.getByRole('dialog', { name: 'Contarle a Astro mi situación' });
  await expect(sheet.getByRole('textbox', { name: 'Tu nombre' })).toHaveValue('Lucía');
  await sheet.getByRole('button', { name: 'Continuar' }).click();

  await expect(sheet.getByRole('heading', { name: 'Lucía, ¿cuál es tu situación ahora?' })).toBeVisible();
  await sheet.getByText('Trabajo por cuenta ajena').click();
  await sheet.getByText('Primera vez emprendiendo').click();
  await sheet.getByText('Ya he emprendido antes').click();
  // «Primera vez» y «Ya he emprendido» no van juntas.
  await expect(sheet.getByRole('checkbox', { name: 'Primera vez emprendiendo' })).not.toBeChecked();
  await sheet.getByText('Primera vez emprendiendo').click();
  await sheet.getByRole('button', { name: 'Continuar' }).click();

  await sheet.getByText('Ingresos extra').click();
  await sheet.getByRole('button', { name: 'Continuar' }).click();

  await sheet.getByText('4 a 8 h').click();
  await sheet.getByText('Noches').click();
  await sheet.getByText('Hasta 500 €').click();
  await sheet.getByRole('button', { name: 'Continuar' }).click();

  await expect(sheet.getByRole('heading', { name: 'Esto es lo que entendí, Lucía' })).toBeVisible();
  await expect(sheet.getByText('Trabajo por cuenta ajena · Primera vez emprendiendo')).toBeVisible();
  await sheet.getByRole('button', { name: 'Preparar mi ruta' }).click();
  await expect(sheet).toBeHidden();

  await expect(page.getByRole('heading', { name: 'Lucía, esta es tu ruta' })).toBeVisible();
  await expect(
    page.getByText(/6 h a la semana · unas \d+ semanas hasta tus primeros clientes · ingresos extra/),
  ).toBeVisible();
  await expect(page.getByText(/Esta semana · semana 1 de \d+/)).toBeVisible();
  await expect(page.getByText(/Lun por la noche · Mié por la noche · Jue por la noche/)).toBeVisible();
  const saved = await panelOf(page);
  expect(saved['me']).toMatchObject({
    name: 'Lucía',
    occ: 'emp',
    res: ['nov'],
    goal: 'extra',
    hours: 6,
    when: ['noc'],
    cap: 'c1',
    done: true,
    skip: false,
    v: 1,
  });
  expect(saved['route']).toMatchObject({ sig: 'emp|nov|extra|6|c1|saas|1' });

  // Marcar un paso: avisa del siguiente y lo guarda con la hora.
  const talk = page.getByRole('checkbox', { name: /Lee la guía de Astro/ });
  await talk.check();
  await expect(page.getByRole('status').filter({ hasText: 'Paso hecho. Siguiente:' })).toBeVisible();
  await expect(talk).toBeChecked();
  await expect
    .poll(async () => ((await panelOf(page))['route'] as { done: Record<string, number> }).done['learn'])
    .toBeGreaterThan(0);
  await talk.uncheck();
  await expect(talk).not.toBeChecked();
  await expect.poll(async () => ((await panelOf(page))['route'] as { done: object }).done).toEqual({});

  await page.getByRole('button', { name: 'Ver la ruta completa' }).click();
  await expect(page.getByRole('heading', { name: 'Fase 1 · Idea y mercado' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Fase 4 · Lanzamiento' })).toBeVisible();
});

test('el nombre hace falta, o «Prefiero no decirlo»', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Entrar sin idea' }).click();
  await page.getByRole('button', { name: 'Preparar mi ruta' }).click();
  const sheet = page.getByRole('dialog', { name: 'Contarle a Astro mi situación' });
  await sheet.getByRole('button', { name: 'Continuar' }).click();
  await expect(sheet.getByRole('alert')).toHaveText('Dime cómo te llamo o pulsa «Prefiero no decirlo».');
  // Los botones con aspecto de enlace no llevan el fondo gris del navegador.
  await expect(sheet.getByRole('button', { name: 'Prefiero no decirlo' })).toHaveCSS(
    'background-color',
    'rgba(0, 0, 0, 0)',
  );
  await sheet.getByRole('button', { name: 'Prefiero no decirlo' }).click();
  await expect(sheet.getByRole('heading', { name: '¿Cuál es tu situación ahora?' })).toBeVisible();
  // «Saltar por ahora» guarda y la invitación lo recuerda.
  await sheet.getByRole('button', { name: 'Saltar por ahora' }).click();
  await expect(sheet).toBeHidden();
  await expect(page.getByText(/Antes te saltaste esta parte/)).toBeVisible();
});

test('cambiar mi perfil: abre el resumen, «Cambiar» vuelve a él y se puede borrar con doble toque', async ({
  page,
}) => {
  await openWithProfile(page);
  await expect(page.getByRole('heading', { name: 'Lucía, esta es tu ruta' })).toBeVisible();
  await expect(page.getByText(/haz una sola cosa por semana/)).toBeVisible();
  // Estudiante con proyecto de clase: aparece la entrega.
  await page.getByRole('button', { name: 'Ver la ruta completa' }).click();
  await expect(
    page.getByText('Prepara la entrega: tus números, lo que aprendiste y la decisión Go / No-Go'),
  ).toBeVisible();

  await page.getByRole('button', { name: 'Cambiar mi perfil' }).click();
  const sheet = page.getByRole('dialog', { name: 'Tu perfil y tu ruta' });
  await expect(sheet.getByRole('heading', { name: 'Lucía, este es tu perfil' })).toBeVisible();
  await sheet.getByRole('button', { name: 'Cambiar tiempo' }).click();
  await sheet.getByText('9 a 15 h').click();
  await sheet.getByRole('button', { name: 'Listo' }).click();
  await expect(sheet.getByText('9 a 15 h a la semana')).toBeVisible();
  await sheet.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Perfil guardado.' })).toBeVisible();
  await expect(page.getByText(/12 h a la semana/)).toBeVisible();

  await page.getByRole('button', { name: 'Cambiar mi perfil' }).click();
  await sheet.getByRole('button', { name: 'Borrar mi perfil de este navegador' }).click();
  await sheet.getByRole('button', { name: 'Pulsa otra vez para borrar tu perfil y tu ruta' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Perfil borrado.' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Una ruta a tu medida' })).toBeVisible();
  expect((await panelOf(page))['route']).toEqual({ done: {}, sig: '', at: 0, open: false });
});

test('accesibilidad: la ruta completa y las preguntas, sin fallos de axe', async ({ page }) => {
  await openWithProfile(page);
  await page.getByRole('button', { name: 'Ver la ruta completa' }).click();
  const check = async (where: string) => {
    const result = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    const issues = result.violations.map(
      (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
    );
    expect(issues, where).toEqual([]);
  };
  await check('ruta completa');
  await page.getByRole('button', { name: 'Cambiar mi perfil' }).click();
  await page.getByRole('button', { name: 'Cambiar situación' }).click();
  await check('pregunta de situación');
});

test('centro de control: lo que recomienda Astro y los 6 apartados (Compite ya aquí, el resto en la clásica)', async ({
  page,
}) => {
  await openWithClassicData(page);
  await expect(page.getByRole('heading', { name: '¿Por dónde quieres empezar?' })).toBeVisible();
  const astro = page.getByRole('region', { name: 'Sugerencia de Astro' });
  await expect(astro.getByText('Empieza por «Análisis de competencia»')).toBeVisible();
  const cards = page
    .getByRole('list')
    .filter({ has: page.getByRole('link', { name: /Análisis de competencia/ }) });
  await expect(cards.getByRole('link')).toHaveCount(6);
  await expect(
    page.getByRole('link', { name: /Análisis de competencia.*Listo para analizar.*Recomendado/ }),
  ).toHaveAttribute('href', /#\/valida\/compite$/);
  await expect(page.getByRole('link', { name: /Panel y decisión Go \/ No-Go.*\d+ %/ })).toHaveAttribute(
    'href',
    /\/#panel$/,
  );

  // Con el análisis hecho en la clásica, el siguiente paso es probar el precio.
  await page.evaluate(() => {
    const panel = JSON.parse(localStorage.getItem('lv_panel_v1') ?? '{}') as Record<string, unknown>;
    panel['compite'] = { ran: { at: 1 } };
    localStorage.setItem('lv_panel_v1', JSON.stringify(panel));
  });
  await page.reload();
  await waitForApp(page);
  await expect(astro.getByText('Tu siguiente paso')).toBeVisible();
  await expect(astro.getByText('Estrategia de precios y target')).toBeVisible();
  await expect(page.getByRole('link', { name: /Análisis de competencia.*Informe listo/ })).toBeVisible();

  // Compite ya está en la versión nueva: se abre aquí mismo, con el análisis guardado a la vista.
  await page.getByRole('link', { name: /Análisis de competencia/ }).click();
  await expect(page).toHaveURL(/#\/valida\/compite$/);
  await expect(page.getByRole('region', { name: 'La idea que analizaste' })).toBeVisible();
  await expect(page.getByRole('img', { name: /Puntuación de viabilidad: \d+ sobre 100/ })).toBeVisible();
});
