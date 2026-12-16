import AxeBuilder from '@axe-core/playwright';
import { PANEL, expect, openWithClassicData, tabBar, test, waitForApp } from './fixtures';

const TABS = ['Tu proyecto', 'Valida', 'Agentes', 'Lanza', 'Comunidad'];

test('la barra tiene las 5 pestañas en orden, con Agentes en el centro', async ({ page }) => {
  await page.goto('./');
  const links = tabBar(page).getByRole('link');
  await expect(links).toHaveCount(5);
  const names = await links.allInnerTexts();
  expect(names.map((n) => n.trim())).toEqual(TABS);
  await expect(links.nth(2)).toHaveAttribute('aria-label', /Astro en el centro/);
  await expect(links.nth(0)).toHaveAttribute('aria-current', 'page');
});

test('sin datos: pregunta «¿Cuál es tu idea?» y, al empezar, la guarda donde la lee la clásica', async ({
  page,
}) => {
  await page.goto('./');
  const idea = page.getByRole('textbox', { name: '¿Cuál es tu idea?' });
  await expect(idea).toBeVisible();
  await page.getByRole('button', { name: 'Empezar' }).click();
  await expect(page.getByRole('alert').filter({ hasText: '10 letras o más' })).toBeVisible();

  await page.getByRole('button', { name: /vecinos alquilen huertos/ }).click();
  await expect(idea).toHaveValue('Una app para que los vecinos alquilen huertos urbanos por meses');
  await page.getByRole('button', { name: 'Empezar' }).click();
  await expect(page.getByRole('heading', { name: 'Lo que he entendido' })).toBeVisible();
  await expect(page.getByText('SaaS & Apps Web')).toBeVisible();
  const saved = await page.evaluate(() => ({
    panel: JSON.parse(localStorage.getItem('lv_panel_v1') ?? '{}') as Record<string, Record<string, unknown>>,
    welcome: localStorage.getItem('lv_splash_welcome_v1'),
  }));
  expect(saved.panel['compite']).toEqual({
    brief: { text: 'Una app para que los vecinos alquilen huertos urbanos por meses' },
  });
  expect(saved.panel['mdl']).toMatchObject({ id: 'saas', base: 'auto' });
  expect(saved.panel['me']).toMatchObject({ skip: true });
  expect(saved.welcome).toBe('1');

  // «Deshacer» vuelve a la entrada.
  await page
    .getByRole('status')
    .filter({ hasText: 'He guardado tu idea.' })
    .getByRole('button', { name: 'Deshacer' })
    .click();
  await expect(idea).toBeVisible();
});

test('entrar sin idea deja «Otro» y luego puedes escribirla y usar el modelo que sugiere', async ({
  page,
}) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Entrar sin idea' }).click();
  await expect(page.getByText('Otro / Híbrido')).toBeVisible();
  await page
    .getByRole('textbox', { name: '¿Cuál es tu idea?' })
    .fill('Tienda online de ropa de segunda mano para niños');
  await page.getByRole('button', { name: 'Guardar mi idea' }).click();
  await expect(page.getByRole('heading', { name: 'Lo que he entendido' })).toBeVisible();
  await page.getByRole('button', { name: 'Usar este modelo' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Modelo activo:' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Usar este modelo' })).toBeHidden();
});

test('cambiar el modelo: «Otro» pide cómo lo llamas y se guarda como en la clásica', async ({ page }) => {
  await openWithClassicData(page);
  await page.getByRole('button', { name: 'Cambiar modelo' }).click();
  const sheet = page.getByRole('dialog', { name: 'Cambia tu modelo de negocio' });
  await expect(sheet.getByRole('radio', { name: /SaaS \/ Aplicaciones Web/ })).toBeChecked();
  await sheet.getByText('Otro / Modelo Híbrido').click();
  await sheet.getByRole('textbox', { name: /Descríbelo con tus palabras/ }).fill('Marketplace');
  await sheet.getByRole('combobox', { name: 'Se parece más a' }).selectOption('colab');
  await sheet.getByRole('button', { name: 'Continuar con este modelo' }).click();
  await expect(sheet).toBeHidden();
  await expect(page.getByText('Otro: Marketplace', { exact: true })).toBeVisible();
  const mdl = await page.evaluate(
    () => (JSON.parse(localStorage.getItem('lv_panel_v1') ?? '{}') as { mdl: unknown }).mdl,
  );
  expect(mdl).toMatchObject({ id: 'otro', sub: '', custom: 'Marketplace', base: 'colab' });
});

test('con datos de la versión clásica: los lee sin tocarlos', async ({ page }) => {
  await openWithClassicData(page);
  await expect(page.getByRole('heading', { name: 'Café en bici' })).toBeVisible();
  await expect(page.getByText('SaaS & Apps Web', { exact: true })).toBeVisible();
  await expect(page.getByText(/se comparten con la versión clásica/)).toBeVisible();
  const classic = await page.evaluate(() => localStorage.getItem('lv_panel_v1'));
  expect(classic).toBe(PANEL);
});

test('lo que cambias en otra pestaña se ve aquí al momento, sin recargar', async ({ page, context }) => {
  await openWithClassicData(page);
  await expect(page.getByRole('heading', { name: 'Café en bici' })).toBeVisible();
  const other = await context.newPage();
  await other.goto('./');
  await other.evaluate(() => {
    const panel = JSON.parse(localStorage.getItem('lv_panel_v1') ?? '{}') as { idea: { name: string } };
    panel.idea.name = 'Café en patinete';
    localStorage.setItem('lv_panel_v1', JSON.stringify(panel));
  });
  await expect(page.getByRole('heading', { name: 'Café en patinete' })).toBeVisible();
  await other.close();
});

test('cambiar de pestaña es instantáneo, conserva el scroll y el botón atrás funciona', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 560 });
  await page.goto('./');
  const bar = tabBar(page);
  await bar.getByRole('link', { name: /Agentes/ }).click();
  const agentes = page.locator('#sec-agentes');
  await expect(page.getByRole('heading', { name: 'Tu constelación de agentes' })).toBeVisible();
  await agentes.evaluate((el) => {
    el.scrollTop = 400;
  });
  await bar.getByRole('link', { name: 'Valida' }).click();
  await expect(page).toHaveURL(/#\/valida$/);
  const started = Date.now();
  await bar.getByRole('link', { name: /Agentes/ }).click();
  await expect(agentes).toBeVisible();
  expect(Date.now() - started).toBeLessThan(1000);
  expect(await agentes.evaluate((el) => el.scrollTop)).toBe(400);

  await page.goBack();
  await expect(page).toHaveURL(/#\/valida$/);
  await expect(bar.getByRole('link', { name: 'Valida' })).toHaveAttribute('aria-current', 'page');
  await page.goBack();
  await expect(page).toHaveURL(/#\/agentes$/);
});

test('los enlaces directos abren la sección', async ({ page }) => {
  await page.goto('./#/comunidad');
  await expect(tabBar(page).getByRole('link', { name: 'Comunidad' })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('heading', { name: 'Comunidad', level: 2 })).toBeVisible();
  await page.goto('./#/algo-raro');
  await expect(tabBar(page).getByRole('link', { name: 'Tu proyecto' })).toHaveAttribute(
    'aria-current',
    'page',
  );
});

test('Ajustes se abre y «volver» regresa a donde estabas', async ({ page }) => {
  await page.goto('./#/lanza');
  await page.getByRole('link', { name: 'Ajustes' }).click();
  await expect(page.getByRole('heading', { name: 'Tus datos' })).toBeVisible();
  await page.getByRole('button', { name: 'Volver' }).click();
  await expect(page).toHaveURL(/#\/lanza$/);
});

test('Ajustes abierto desde un enlace directo: «volver» lleva a Tu proyecto', async ({ page }) => {
  await page.goto('./#/ajustes');
  await page.getByRole('button', { name: 'Volver' }).click();
  await expect(tabBar(page).getByRole('link', { name: 'Tu proyecto' })).toHaveAttribute(
    'aria-current',
    'page',
  );
});

test('sin conexión avisa y todo sigue funcionando', async ({ page, context }) => {
  await page.goto('./');
  // Espera a que termine de descargar lo que pide por adelantado (Agentes, cuando el navegador está libre).
  // Con la máquina cargada puede empezar tarde, así que se espera a verlo, no solo a que la red calle.
  await page.waitForFunction(() =>
    performance
      .getEntriesByType('resource')
      .some((e) => e.name.includes('AgentesSection') && e.name.endsWith('.css')),
  );
  await page.waitForLoadState('networkidle');
  await context.setOffline(true);
  await expect(page.getByText(/Sin conexión\. Lo tuyo sigue funcionando/)).toBeVisible();
  await tabBar(page).getByRole('link', { name: 'Lanza' }).click();
  await expect(page.getByRole('heading', { name: 'Decide y lanza' })).toBeVisible();
  await context.setOffline(false);
  await expect(page.getByText(/Sin conexión/)).toBeHidden();
});

test('sensación de app: sin resaltado azul, sin seleccionar texto en botones, campos de 16 px', async ({
  page,
}) => {
  await page.goto('./#/ajustes');
  await waitForApp(page);
  const styles = await page.evaluate(() => {
    const body = getComputedStyle(document.body);
    const tab = getComputedStyle(document.querySelector('.tab') as Element);
    const btn = getComputedStyle(document.querySelector('.btn') as Element);
    const inputs = [...document.querySelectorAll('input, textarea, select')].map((el) =>
      parseFloat(getComputedStyle(el).fontSize),
    );
    return {
      tap: body.getPropertyValue('-webkit-tap-highlight-color'),
      overscroll: getComputedStyle(document.documentElement).overscrollBehaviorY,
      tabSelect: tab.userSelect,
      btnSelect: btn.userSelect,
      minInput: Math.min(...inputs),
    };
  });
  expect(styles.tap).toMatch(/rgba\(0, 0, 0, 0\)|transparent/);
  expect(styles.overscroll).toBe('none');
  expect(styles.tabSelect).toBe('none');
  expect(styles.btnSelect).toBe('none');
  expect(styles.minInput).toBeGreaterThanOrEqual(16);
});

test('nada se sale de la pantalla a lo ancho (320 px)', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await openWithClassicData(page);
  for (const hash of ['', '#/valida', '#/agentes', '#/lanza', '#/comunidad', '#/ajustes']) {
    await page.goto(`./${hash}`);
    await waitForApp(page);
    await page.waitForTimeout(150);
    const { total, overflow } = await page.evaluate(() => {
      const visible = [...document.querySelectorAll('.pane:not([hidden]) *')].filter(
        (el) => el.getBoundingClientRect().width > 0,
      );
      return {
        total: visible.length,
        overflow: visible.filter((el) => {
          const r = el.getBoundingClientRect();
          return r.right > window.innerWidth + 1 || r.left < -1;
        }).length,
      };
    });
    expect(total, `la pantalla ${hash || 'Tu proyecto'} tiene contenido`).toBeGreaterThan(5);
    expect(overflow, `elementos fuera de la pantalla en ${hash || 'Tu proyecto'}`).toBe(0);
  }
});

test('accesibilidad: sin fallos de axe en ninguna pantalla', async ({ page }) => {
  await openWithClassicData(page);
  for (const hash of ['', '#/valida', '#/agentes', '#/lanza', '#/comunidad', '#/ajustes']) {
    await page.goto(`./${hash}`);
    await waitForApp(page);
    await page.waitForTimeout(200);
    const result = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    const issues = result.violations.map(
      (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
    );
    expect(issues, `problemas de accesibilidad en ${hash || 'Tu proyecto'}`).toEqual([]);
  }
});

test('seguridad: CSP estricta y sin scripts en línea', async ({ page }) => {
  await page.goto('./');
  const csp = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content');
  expect(csp).toContain("script-src 'self'");
  expect(csp).not.toContain('unsafe-inline');
  expect(csp).not.toContain('unsafe-eval');
  const inline = await page.evaluate(
    () => [...document.scripts].filter((s) => !s.src && s.textContent.trim()).length,
  );
  expect(inline).toBe(0);
});
