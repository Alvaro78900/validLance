// ¿Se ejecuta HTML escrito por el usuario? Carga útil inofensiva que solo suma un contador.
import { createRequire } from 'module'; const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
const p = await ctx.newPage(); await p.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r => r.abort());
const PAY = (k) => `Clases <img src=x onerror="(window.__xss=window.__xss||[]).push('${k}')"> guitarra`;
await p.goto('http://127.0.0.1:8765/index.html'); await p.waitForSelector('#v3e-idea');
await p.fill('#v3e-idea', PAY('idea')); await p.click('.v3e-go'); await p.waitForTimeout(3000);
const log = async (w) => console.log(w.padEnd(28), JSON.stringify(await p.evaluate(() => ({ ejecutado: window.__xss || [], imgs: document.querySelectorAll('img[src="x"]').length }))));
await log('tras entrar (Tu proyecto)');
for (const v of ['panel', 'valida', 'compite', 'genera', 'lanza', 'agentes', 'comunidad', 'hub']) { await p.evaluate(v => LV.go(v), v); await p.waitForTimeout(1200); await log('vista ' + v); }
// chat de Astro
await p.click('#cp-fab'); await p.waitForTimeout(800); await p.fill('#cp-in', PAY('astro')); await p.click('#cp-send'); await p.waitForTimeout(3000); await log('chat de Astro');
await p.evaluate(() => LV.ACT['agent-close'] && LV.ACT['agent-close']()); await p.waitForTimeout(500);
// Orión
await p.evaluate(() => LV.go('orion')); await p.waitForTimeout(1500);
try { await p.locator('.oe-modal button', { hasText: /^Sí$/ }).first().click({ timeout: 4000 }); await p.waitForTimeout(400); await p.locator('.oe-modal .oe-ok').first().click({ timeout: 4000 }); } catch (e) {}
await p.fill('#op-in', PAY('orion')); await p.press('#op-in', 'Enter'); await p.waitForTimeout(4000); await log('chat de Orión');
// recargar: ¿se guarda y se vuelve a pintar?
await p.reload(); await p.waitForTimeout(4000); await log('tras recargar');
for (const v of ['panel', 'genera', 'hub']) { await p.evaluate(v => LV.go(v), v); await p.waitForTimeout(1200); await log('vista ' + v + ' (recargado)'); }
const where = await p.evaluate(() => [...document.querySelectorAll('img[src="x"]')].map(i => (i.closest('[id]') || {}).id).slice(0, 12));
console.log('dónde aparece la etiqueta <img> inyectada:', where);
await b.close();
