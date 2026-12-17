// Comprobación cruzada: la versión nueva y la clásica, montadas juntas, se entienden en los dos sentidos.
// Uso: cd app && npm run build && bash ../.github/scripts/montar-web.sh /tmp/web
//      mkdir -p /tmp/srv && ln -s /tmp/web /tmp/srv/validLance && (cd /tmp/srv && python3 -m http.server 8790)
//      node scripts/clasica/cruce.mjs [http://127.0.0.1:8790/validLance/]
/* global LV */
import { chromium } from '@playwright/test';

const BASE = process.argv[2] ?? 'http://127.0.0.1:8790/validLance/';
const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
});
const page = await ctx.newPage();
const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
page.on('console', (m) => m.type() === 'error' && errs.push('console: ' + m.text()));
const out = {};
const ready = () => page.waitForFunction(() => document.documentElement.dataset.ready === '1');

// 1) Nueva: idea + perfil + marcar un paso.
await page.goto(BASE + 'nueva/');
await ready();
await page
  .getByRole('textbox', { name: '¿Cuál es tu idea?' })
  .fill('Una app para que los vecinos alquilen huertos urbanos por meses');
await page.getByRole('button', { name: 'Empezar' }).click();
await page.getByRole('heading', { name: 'Lo que he entendido' }).waitFor();
await page.getByRole('button', { name: 'Preparar mi ruta' }).first().click();
const sheet = page.getByRole('dialog', { name: 'Contarle a Astro mi situación' });
await sheet.getByRole('textbox', { name: 'Tu nombre' }).fill('Prueba');
await sheet.getByRole('button', { name: 'Continuar' }).click();
await sheet.getByText('Estudio').first().click();
await sheet.getByText('Primera vez emprendiendo').click();
await sheet.getByRole('button', { name: 'Continuar' }).click();
await sheet.getByText('Ingresos extra').click();
await sheet.getByRole('button', { name: 'Continuar' }).click();
await sheet.getByText('4 a 8 h').click();
await sheet.getByText('Hasta 500 €').click();
await sheet.getByRole('button', { name: 'Continuar' }).click();
await sheet.getByRole('button', { name: 'Preparar mi ruta' }).click();
await sheet.waitFor({ state: 'hidden' });
const box = page.locator('.route-check input:not([disabled])').first();
const stepLabel = await box.evaluate((el) => el.closest('label')?.textContent?.trim().slice(0, 80));
await box.click();
await page.waitForTimeout(800);
out.nuevaProgreso = await page.locator('.route-progress').first().innerText();
out.nuevaTextoProgreso = await page
  .locator('.route')
  .first()
  .innerText()
  .then((t) => t.split('\n').slice(0, 6).join(' | '));
out.pasoMarcado = stepLabel;
out.panelTrasNueva = await page.evaluate(() => {
  const p = JSON.parse(localStorage.getItem('lv_panel_v1') ?? '{}');
  return { me: p.me, route: p.route, mdl: p.mdl, brief: p.compite?.brief };
});

// 2) Clásica en la misma dirección.
await page.goto(BASE);
await page.waitForFunction(() => window.LV && LV.state && LV.rt, null, { timeout: 20000 });
await page.waitForTimeout(1500);
out.clasica = await page.evaluate(() => {
  const s = LV.state;
  const i = LV.rt.info();
  return {
    me: s.me,
    mdl: s.mdl,
    brief: s.compite && s.compite.brief,
    routeDone: s.route && s.route.done,
    prog: i && i.prog,
    week: i && i.week && i.week.n,
    next: i && i.next.map((x) => x.id),
    pasosRuta: i && i.R.steps.length,
  };
});

// 3) Clásica → nueva: marcar el siguiente paso en la clásica.
out.marcadoEnClasica = await page.evaluate(() => {
  const i = LV.rt.info();
  const id = i.next[0] && i.next[0].id;
  if (id) LV.rt.mark(id, true);
  if (LV.save) LV.save();
  return { id, prog: LV.rt.info().prog };
});
await page.waitForTimeout(500);
await page.goto(BASE + 'nueva/');
await ready();
await page.waitForTimeout(800);
out.nuevaTrasClasica =
  (await page.locator('.route-progress').first().getAttribute('aria-label')) +
  ' / ' +
  (await page.locator('.route-progress').first().innerText());
out.panelFinal = await page.evaluate(() => JSON.parse(localStorage.getItem('lv_panel_v1') ?? '{}').route);
out.errores = errs;
console.log(JSON.stringify(out, null, 1));
await browser.close();
