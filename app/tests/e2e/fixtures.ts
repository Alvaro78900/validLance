import { test as base, expect, type Page } from '@playwright/test';

export const PANEL = JSON.stringify({
  ver: '5',
  view: 'hub',
  mdl: { id: 'saas' },
  idea: {
    name: 'Café en bici',
    pitch: 'Café de especialidad repartido en bici a oficinas del centro',
    audience: 'Oficinas del centro',
    sector: 'hosteleria',
  },
  me: { name: 'Lucía' },
});

/** Datos de la versión clásica, con secretos de mentira para comprobar que no se exportan. */
export const CLASSIC_DATA: Record<string, string> = {
  lv_panel_v1: PANEL,
  lv_xp_v1: '{"xp":12}',
  lv_brain_v1: JSON.stringify({ mode: 'gemini', key: 'AIzaFAKEFAKEFAKEFAKEFAKEFAKE1234' }),
  vlc_cuenta_v1: JSON.stringify({ token: 'sesion-de-mentira' }),
};

/** Abre la app con datos de la versión clásica ya guardados en el navegador (como los tendría alguien que ya la usaba). */
export async function openWithClassicData(page: Page, hash = ''): Promise<void> {
  await page.goto('./');
  await page.evaluate((data) => {
    for (const [k, v] of Object.entries(data)) localStorage.setItem(k, v);
  }, CLASSIC_DATA);
  await page.goto(`./${hash}`);
  await page.reload();
  await waitForApp(page);
}

/**
 * Espera a que la app esté montada (`main.tsx` pone `data-ready="1"`). Hace falta antes de leer
 * la página con `evaluate`: si no, la prueba podría mirar una página aún vacía y pasar sin comprobar nada.
 */
export async function waitForApp(page: Page): Promise<void> {
  await page.waitForFunction(() => document.documentElement.dataset['ready'] === '1');
}

/**
 * Pone el dibujo en directo («Completa») en un aparato que dice ser modesto: así el motor dibuja lo mínimo, que
 * aquí no hay tarjeta gráfica.
 */
export async function chooseLive(page: Page): Promise<void> {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 2 });
  });
  await page.goto('./#/ajustes');
  await page.reload();
  await page.getByRole('group', { name: 'Calidad visual' }).getByRole('button', { name: 'Completa' }).click();
}

/** Falla la prueba si hay errores en la consola o en la página. */
export const test = base.extend<{ consoleErrors: string[] }>({
  consoleErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
      page.on('console', (m) => {
        if (m.type() === 'error') errors.push(`console: ${m.text()}`);
      });
      await use(errors);
      expect(errors, 'errores en la consola').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

export function tabBar(page: Page) {
  return page.getByRole('navigation', { name: 'Secciones' });
}
