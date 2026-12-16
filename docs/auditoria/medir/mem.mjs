// 5 minutos de uso real (móvil 390) y memoria, nodos, escuchadores y errores cada minuto.
import { createRequire } from 'module'; const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
const p = await ctx.newPage(); await p.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r => r.abort());
const cdp = await ctx.newCDPSession(p); await cdp.send('Performance.enable');
const errs = [], cons = []; p.on('pageerror', e => errs.push(String(e).slice(0, 160))); p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') cons.push(m.type() + ': ' + m.text().slice(0, 140)); });
await p.goto('http://127.0.0.1:8765/index.html'); await p.waitForSelector('#v3e-idea');
await p.fill('#v3e-idea', 'Una app para reservar clases de guitarra'); await p.click('.v3e-go'); await p.waitForTimeout(3000);
async function snap(label) {
  await cdp.send('HeapProfiler.collectGarbage'); await p.waitForTimeout(300);
  const { metrics } = await cdp.send('Performance.getMetrics'); const m = Object.fromEntries(metrics.map(x => [x.name, x.value]));
  return { t: label, heapMB: +(m.JSHeapUsedSize / 1048576).toFixed(1), totalHeapMB: +(m.JSHeapTotalSize / 1048576).toFixed(1), nodos: m.Nodes, escuchadores: m.JSEventListeners, docs: m.Documents, frames: m.Frames, layoutCount: m.LayoutCount, recalcStyle: m.RecalcStyleCount, scriptS: +m.ScriptDuration.toFixed(1), taskS: +m.TaskDuration.toFixed(1), errores: errs.length };
}
const rows = [await snap('0 min')];
const safe = async f => { try { await f(); } catch (e) { cons.push('script: ' + String(e).split('\n')[0].slice(0, 100)); } };
const tap = async sel => safe(async () => { const l = p.locator(sel).first(); await l.scrollIntoViewIfNeeded({ timeout: 3000 }); await l.click({ timeout: 3000 }); await p.waitForTimeout(700); });
let first = true; const start = Date.now(); let next = 60000, ciclos = 0;
while (Date.now() - start < 300000) {
  for (const v of ['hub', 'valida', 'agentes', 'lanza', 'comunidad']) await tap(`.bn a[data-v=${v}]`);
  await tap('.bn a[data-v=hub]');
  for (const t of ['Competencia', 'Landing', 'Go / No-Go']) { await safe(async () => { await p.locator('#v-hub [data-act=hub-open]', { hasText: t }).first().click({ timeout: 3000 }); await p.waitForTimeout(900); }); await tap('.bn a[data-v=hub]'); }
  // Astro
  await tap('#cp-fab'); await safe(async () => { await p.fill('#cp-in', '¿Cómo valido mi idea?'); await p.click('#cp-send'); await p.waitForTimeout(2500); }); await safe(async () => { await p.evaluate(() => LV.ACT && LV.ACT['agent-close'] && LV.ACT['agent-close']()); await p.waitForTimeout(500); });
  // Orión desde Agentes
  await tap('.bn a[data-v=agentes]'); await tap('#v-agentes [data-act=ag-call]'); await p.waitForTimeout(1200);
  if (first) { await safe(async () => { await p.locator('.oe-modal button', { hasText: /^Sí$/ }).first().click({ timeout: 4000 }); await p.waitForTimeout(400); await p.locator('.oe-modal .oe-ok').first().click({ timeout: 4000 }); }); first = false; }
  await safe(async () => { await p.fill('#op-in', '¿Qué es un ETF?'); await p.press('#op-in', 'Enter'); await p.waitForTimeout(3500); });
  await safe(async () => { await p.locator('[data-act=og-leave]').first().click({ timeout: 3000 }); await p.waitForTimeout(2500); });
  ciclos++;
  if (Date.now() - start >= next) { rows.push(await snap(Math.round((Date.now() - start) / 60000) + ' min')); next += 60000; }
}
rows.push(await snap('fin'));
console.table(rows); console.log('ciclos', ciclos); console.log('errores', errs); console.log('avisos/errores consola (únicos):'); console.log([...new Set(cons)].slice(0, 30).join('\n'));
await b.close();
