import AxeBuilder from '@axe-core/playwright';
import { chooseLive, PANEL, expect, openWithClassicData, tabBar, test, waitForApp } from './fixtures';

const TABS = ['Tu proyecto', 'Ruta', 'Agentes', 'Comunidad', 'Tú'];
const SCREENS = [
  '',
  '#/inicio',
  '#/perfil/experiencia',
  '#/perfil/negocio',
  '#/perfil/idea',
  '#/ruta',
  '#/agentes',
  '#/agentes/astro',
  '#/agentes/orion',
  '#/comunidad',
  '#/tu',
  '#/tu/editar',
  '#/tu/privacidad',
  '#/proyecto/tareas',
  '#/ajustes',
];

test('la barra tiene las 5 pestañas en orden, con Agentes en el centro', async ({ page }) => {
  await page.goto('./#/proyecto');
  const links = tabBar(page).getByRole('link');
  await expect(links).toHaveCount(5);
  const names = await links.allInnerTexts();
  expect(names.map((n) => n.trim())).toEqual(TABS);
  await expect(links.nth(0)).toHaveAttribute('aria-current', 'page');
});

test('la primera vez: Inicio con la frase y dos botones; quien ya tiene proyecto entra directo', async ({
  page,
}) => {
  await page.goto('./');
  await expect(page).toHaveURL(/#\/inicio$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Valida tu idea antes de gastar' })).toBeVisible();
  await expect(tabBar(page)).toBeHidden();
  // Sin proyecto en este dispositivo, «Continuar» explica cómo traerlo.
  await page.getByRole('button', { name: 'Continuar mi proyecto' }).click();
  const sheet = page.getByRole('dialog', { name: 'Continuar mi proyecto' });
  await expect(sheet.getByRole('button', { name: 'Importar un archivo' })).toBeVisible();
  await page.goBack();
  await expect(sheet).toBeHidden();
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(violations).toEqual([]);
  await page.getByRole('button', { name: 'Empezar' }).click();
  await expect(page.getByRole('heading', { level: 1, name: '¿Has emprendido alguna vez?' })).toBeFocused();
  await expect(tabBar(page)).toBeHidden();
  await page.goBack();
  await expect(page).toHaveURL(/#\/inicio$/);

  await openWithClassicData(page);
  await expect(page.getByRole('heading', { level: 1, name: /Café en bici/ })).toBeVisible();
  await expect(tabBar(page)).toBeVisible();
});

test('Inicio con movimiento: el motor se descarga después, se puede tocar desde el principio y se retira con la calidad ligera', async ({
  page,
}) => {
  await chooseLive(page);
  await page.getByRole('switch', { name: 'Ver la fluidez' }).check();
  await page.goto('./#/inicio');
  const canvas = page.locator('canvas.backdrop');
  await expect(canvas).toHaveClass(/is-vivo/);
  await expect(page.getByText(/^\d+ fps motor ligero$/)).toBeVisible();
  // Arrastrar gira la escena; tocar un botón responde al momento.
  await page.mouse.move(100, 200);
  await page.mouse.down();
  await page.mouse.move(200, 260, { steps: 4 });
  await page.mouse.up();
  await page.getByRole('button', { name: 'Empezar' }).click();
  await expect(page.getByRole('heading', { name: '¿Has emprendido alguna vez?' })).toBeVisible();
  // El mismo lienzo sigue encendido en las preguntas y en las demás pantallas; se retira con la calidad ligera.
  await expect(canvas).toHaveClass(/is-vivo/);
  await page.goto('./#/ajustes');
  await expect(canvas).toHaveClass(/is-vivo/);
  await page.getByRole('button', { name: 'Ligera' }).click();
  await expect(canvas).toHaveCount(0);
});

test('sin datos: pregunta «¿Cuál es tu idea?» y, al empezar, la guarda donde la lee la clásica', async ({
  page,
}) => {
  await page.goto('./#/proyecto');
  const idea = page.getByRole('textbox', { name: '¿Cuál es tu idea?' });
  await expect(idea).toBeVisible();
  await page.getByRole('button', { name: 'Empezar' }).click();
  await expect(page.getByRole('alert').filter({ hasText: '10 letras o más' })).toBeVisible();

  await page.getByRole('button', { name: /vecinos alquilen huertos/ }).click();
  await expect(idea).toHaveValue('Una app para que los vecinos alquilen huertos urbanos por meses');
  await page.getByRole('button', { name: 'Empezar' }).click();
  await expect(page.getByRole('link', { name: 'Ir a Compite' })).toBeVisible();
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
  await page.goto('./#/proyecto');
  await page.getByRole('button', { name: 'Entrar sin idea' }).click();
  await expect(page.getByRole('heading', { level: 1, name: /Otro \/ Híbrido/ })).toBeVisible();
  await tabBar(page).getByRole('link', { name: 'Tú' }).click();
  await page.getByRole('link', { name: /Editar proyecto/ }).click();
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
  await openWithClassicData(page, '#/tu/editar');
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
  await page.goto('./#/tu/editar');
  await expect(page.getByText('SaaS & Apps Web', { exact: true })).toBeVisible();
  await page.goto('./#/tu/privacidad');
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
  await page.goto('./#/proyecto');
  const bar = tabBar(page);
  await bar.getByRole('link', { name: 'Tú' }).click();
  const tu = page.locator('#sec-tu');
  await expect(page.getByRole('link', { name: /Privacidad/ })).toBeVisible();
  await tu.evaluate((el) => {
    el.scrollTop = 200;
  });
  await bar.getByRole('link', { name: 'Ruta' }).click();
  await expect(page).toHaveURL(/#\/ruta$/);
  const started = Date.now();
  await bar.getByRole('link', { name: 'Tú' }).click();
  await expect(tu).toBeVisible();
  expect(Date.now() - started).toBeLessThan(1000);
  expect(await tu.evaluate((el) => el.scrollTop)).toBe(200);

  await page.goBack();
  await expect(page).toHaveURL(/#\/ruta$/);
  await expect(bar.getByRole('link', { name: 'Ruta' })).toHaveAttribute('aria-current', 'page');
  await page.goBack();
  await expect(page).toHaveURL(/#\/tu$/);
});

test('cada pestaña recuerda dónde estabas; tocarla otra vez lleva a su inicio', async ({ page }) => {
  await openWithClassicData(page, '#/ruta/precio');
  const bar = tabBar(page);
  await bar.getByRole('link', { name: 'Tu proyecto' }).click();
  await expect(page.getByRole('heading', { name: 'Tu siguiente paso' })).toBeVisible();
  await bar.getByRole('link', { name: 'Ruta' }).click();
  await expect(page).toHaveURL(/#\/ruta\/precio$/);
  await bar.getByRole('link', { name: 'Ruta' }).click();
  await expect(page).toHaveURL(/#\/ruta$/);
  await expect(page.getByRole('link', { name: /¿Contra quién compites\?/ })).toBeVisible();
});

test('los enlaces directos abren la sección, y los de la barra de antes siguen valiendo', async ({
  page,
}) => {
  await page.goto('./#/tu');
  await expect(tabBar(page).getByRole('link', { name: 'Tú' })).toHaveAttribute('aria-current', 'page');
  await page.goto('./#/algo-raro');
  await expect(tabBar(page).getByRole('link', { name: 'Tu proyecto' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await page.goto('./#/valida/precio');
  await expect(page).toHaveURL(/#\/ruta\/precio$/);
  await expect(page.getByRole('heading', { level: 1, name: /Precio/ })).toBeVisible();
});

test('Tu proyecto: las 4 zonas, y cada una se puede empezar desde ahí', async ({ page }) => {
  await openWithClassicData(page);
  const sheet = page.getByRole('dialog');
  for (const [zone, start] of [
    ['Validación', 'Empezar Valida'],
    ['Competencia', 'Empezar Compite'],
    ['Información', 'Contarle a Astro mi situación'],
    ['Organización y estrategia', 'Tareas'],
  ] as const) {
    const button = page.getByRole('button', { name: `${zone} Pendiente` });
    await button.click();
    await expect(sheet.getByRole('heading', { name: zone })).toBeVisible();
    await expect(sheet.getByText(start)).toBeVisible();
    await page.goBack();
    await expect(sheet).toBeHidden();
    await expect(button).toBeFocused();
  }
  // Salir por un enlace de la hoja: «volver» regresa a Tu proyecto con un solo toque.
  await page.getByRole('button', { name: /^Organización/ }).click();
  await sheet.getByRole('link', { name: /Tareas/ }).click();
  await expect(page).toHaveURL(/#\/proyecto\/tareas$/);
  await expect(sheet).toBeHidden();
  await page.getByRole('button', { name: 'Volver' }).click();
  await expect(page.getByRole('heading', { name: 'Tu siguiente paso' })).toBeVisible();
  // Una hoja que abre otra: primero se cierra una y luego sale la otra.
  await page.getByRole('button', { name: /^Información/ }).click();
  await sheet.getByRole('button', { name: 'Contarle a Astro mi situación' }).click();
  await expect(page.getByRole('dialog', { name: 'Contarle a Astro mi situación' })).toBeVisible();
  await page.goBack();
  await expect(sheet).toBeHidden();
  await expect(page).toHaveURL(/#\/proyecto$|nueva\/$|nueva\/#$/);
});

test('Tu proyecto: buscar en todo, abrir un punto y saltar a otro unido a él', async ({ page }) => {
  await openWithClassicData(page);
  await page.getByRole('button', { name: 'Buscar en tu proyecto' }).click();
  const list = page.getByRole('dialog', { name: 'Todo tu proyecto' });
  await expect(list.getByRole('heading', { name: /^Competencia/ })).toBeVisible();
  await list.getByRole('searchbox').fill('precio');
  await list.getByRole('button', { name: /^Precio/ }).click();
  const card = page.getByRole('dialog', { name: 'Precio' });
  await expect(card.getByRole('link', { name: 'Abrir Precio' })).toBeVisible();
  await card.getByRole('button', { name: 'Estrategia' }).click();
  await expect(page.getByRole('dialog', { name: 'Estrategia' })).toBeVisible();
  // «Atrás» cierra el panel y se queda en Tu proyecto; el enlace lleva a la herramienta.
  await page.goBack();
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Tu siguiente paso' })).toBeVisible();
  // Y la «X» también cierra.
  await page.getByRole('button', { name: /^Competencia/ }).click();
  await page.getByRole('button', { name: 'Cerrar' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
});

test('Tu proyecto con movimiento: el universo se dibuja, se gira, se vuelve a centrar y se visita', async ({
  page,
}) => {
  await openWithClassicData(page, '#/ajustes');
  await chooseLive(page);
  await page.goto('./#/proyecto');
  await expect(page.locator('canvas.backdrop')).toHaveClass(/is-vivo/);
  await expect(page.locator('.universe')).toHaveClass(/is-live/);
  const box = await page.locator('.universe-stage').boundingBox();
  if (!box) throw new Error('sin universo');
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 90, y, { steps: 4 });
  await page.mouse.up();
  // Arrastrar y volver al punto de partida no es un toque: no abre nada.
  await page.mouse.move(x, y + 60);
  await page.mouse.down();
  await page.mouse.move(x - 120, y + 60, { steps: 4 });
  await page.mouse.move(x, y + 60, { steps: 4 });
  await page.mouse.up();
  await expect(page.getByRole('dialog')).toBeHidden();
  const center = page.getByRole('button', { name: 'Volver a la vista de siempre' });
  await center.click();
  await expect(center).toBeHidden();
  // Visitar una zona: su panel y, sobre el universo, los nombres de sus puntos.
  await page.getByRole('button', { name: /^Competencia/ }).click();
  await expect(page.getByRole('dialog', { name: 'Competencia' })).toBeVisible();
  await expect(page.locator('.names span', { hasText: 'Precio' })).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(page.locator('.names span')).toHaveCount(0);
  // La hoja, cerrada del todo: hasta entonces no se puede tocar otra pantalla.
  await expect(page.getByRole('dialog')).toHaveCount(0);
  // En las demás secciones, el mismo lienzo dibuja la escena de cada una, sin volver a empezar.
  for (const hash of ['#/ruta', '#/agentes', '#/agentes/astro', '#/agentes/orion', '#/comunidad', '#/tu']) {
    await page.goto(`./${hash}`);
    await expect(page.locator('canvas.backdrop')).toHaveClass(/is-vivo/);
    await expect(page.locator('canvas.backdrop')).toHaveCount(1);
    await expect(page.locator('.gx-still, .people-sky, .agents-city')).toHaveCount(0);
  }
});

test('Astro: una sola conversación en Tu proyecto y en su galaxia, que se guarda', async ({
  page,
  isMobile,
}) => {
  await openWithClassicData(page);
  await page.getByRole('textbox', { name: 'Pregunta a Astro por tu proyecto' }).fill('¿Qué hago ahora?');
  await page.keyboard.press('Enter');
  const sheet = page.getByRole('dialog', { name: 'Astro' });
  await expect(sheet.getByRole('link', { name: 'Ir a Compite' })).toBeVisible();
  await page.keyboard.press('Escape');
  await tabBar(page).getByRole('link', { name: 'Agentes' }).click();
  await page.getByRole('link', { name: 'Hablar con Astro' }).click();
  // En su galaxia, la misma conversación: al lado en el ordenador; en el móvil, en una hoja.
  const log = page.getByRole('log');
  const follow = page.getByRole('button', { name: 'Seguir vuestra conversación' });
  const read = async (): Promise<void> => {
    if (isMobile) await follow.click();
    await expect(log).toContainText('¿Qué hago ahora?');
    if (isMobile) await page.keyboard.press('Escape');
    if (isMobile) await expect(page.getByRole('dialog')).toHaveCount(0);
  };
  await read();
  await page.reload();
  await read();
  await page.getByRole('button', { name: 'Nueva conversación' }).click();
  if (isMobile) await expect(follow).toHaveCount(0);
  else await expect(log).not.toContainText('¿Qué hago ahora?');
  await page.getByRole('button', { name: 'Deshacer' }).click();
  await read();
});

test('Agentes: solo Astro y Orión, tocándolos directamente', async ({ page }) => {
  await page.goto('./#/agentes');
  const pair = page.getByRole('list', { name: 'Tus agentes' });
  await expect(pair.getByRole('listitem')).toHaveCount(2);
  await expect(page.getByText(/Andrómeda|Lyra|Vega|Sirio|Formándose/)).toHaveCount(0);
  await expect(page.locator('.portrait .film img')).toHaveCount(2);
  await pair.getByRole('link', { name: /Orión/ }).click();
  await expect(page).toHaveURL(/#\/agentes\/orion$/);
  await expect(page.getByText(/No te dice qué comprar, vender o mantener/)).toBeVisible();
  await page.getByRole('button', { name: 'Volver' }).click();
  await page.getByRole('link', { name: /Mentor general/ }).click();
  await expect(page).toHaveURL(/#\/agentes\/astro$/);
});

test('Tú → Editar proyecto: cambiar la idea', async ({ page }) => {
  await openWithClassicData(page, '#/tu/editar');
  await page.getByRole('button', { name: 'Cambiar mi idea' }).click();
  const idea = page.getByRole('textbox', { name: '¿Cuál es tu idea?' });
  await expect(idea).toHaveValue('Café de especialidad repartido en bici a oficinas del centro');
  await idea.fill('Tienda online de ropa de segunda mano para niños');
  await page.getByRole('button', { name: 'Guardar mi idea' }).click();
  await expect(page.getByRole('heading', { name: 'Lo que he entendido' })).toBeVisible();
  await expect(page.getByText('Tienda online de ropa de segunda mano para niños').first()).toBeVisible();
});

test('Ajustes se abre y «volver» regresa a donde estabas', async ({ page }) => {
  await page.goto('./#/comunidad');
  await page.getByRole('link', { name: 'Ajustes' }).click();
  await expect(page.getByRole('heading', { name: 'Tus datos' })).toBeVisible();
  await page.getByRole('button', { name: 'Volver' }).click();
  await expect(page).toHaveURL(/#\/comunidad$/);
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
  await page.goto('./#/proyecto');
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
  await tabBar(page).getByRole('link', { name: 'Ruta' }).click();
  await expect(page.getByRole('link', { name: /¿Alguien lo quiere\?/ })).toBeVisible();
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
  for (const hash of SCREENS) {
    await page.goto(`./${hash}`);
    await waitForApp(page);
    await page.waitForTimeout(150);
    const { total, overflow } = await page.evaluate(() => {
      const visible = [...document.querySelectorAll('.pane:not([hidden]) *, .inicio *')].filter(
        // A propósito: los bordes negros de los vídeos el horizonte de Comunidad y la galaxia de Astro pasan del borde, y las preguntas rápidas se deslizan de lado.
        (el) =>
          el.getBoundingClientRect().width > 0 &&
          !el.matches(
            '.universe-hole, .film, .film *, .people-sky img, .gx-still, .gx-orbits, .gx-orbits *, .chat-quick *',
          ),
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
  for (const hash of SCREENS) {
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
  await page.goto('./#/proyecto');
  const csp = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content');
  expect(csp).toContain("script-src 'self'");
  expect(csp).not.toContain('unsafe-inline');
  expect(csp).not.toContain('unsafe-eval');
  const inline = await page.evaluate(
    () => [...document.scripts].filter((s) => !s.src && s.textContent.trim()).length,
  );
  expect(inline).toBe(0);
});
