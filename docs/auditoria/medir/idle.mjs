import { createRequire } from 'module'; const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
const p = await ctx.newPage(); await p.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r => r.abort());
const cdp = await ctx.newCDPSession(p); await cdp.send('Performance.enable');
await p.goto('http://127.0.0.1:8765/index.html'); await p.waitForSelector('#v3e-idea');
await p.fill('#v3e-idea', 'Una app para reservar clases de guitarra'); await p.click('.v3e-go'); await p.waitForTimeout(4000);
const m = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x => [x.name, x.value]));
const out = [];
async function idle(label) { await p.waitForTimeout(2000); const a = await m(); const t0 = Date.now(); await p.waitForTimeout(20000); const b2 = await m(); const s = (Date.now() - t0) / 1000;
  out.push({ pantalla: label, cpu_ocupada_pct: Math.round((b2.TaskDuration - a.TaskDuration) / s * 100), script_pct: Math.round((b2.ScriptDuration - a.ScriptDuration) / s * 100), layouts_por_s: Math.round((b2.LayoutCount - a.LayoutCount) / s), estilos_por_s: Math.round((b2.RecalcStyleCount - a.RecalcStyleCount) / s), nodos: b2.Nodes, nodos_en_pagina: await p.evaluate(() => document.querySelectorAll('*').length) }); }
await idle('Tu proyecto (quieta)');
await p.evaluate(() => LV.go('valida')); await idle('Valida (quieta)');
await p.evaluate(() => LV.go('agentes')); await idle('Agentes (quieta)');
await p.evaluate(() => LV.go('orion')); await p.waitForTimeout(1500);
try { await p.locator('.oe-modal button', { hasText: /^Sí$/ }).first().click({ timeout: 4000 }); await p.waitForTimeout(400); await p.locator('.oe-modal .oe-ok').first().click({ timeout: 4000 }); } catch (e) {}
await idle('Orión (quieta)');
await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); 
await cdp.send('Emulation.setFocusEmulationEnabled', { enabled: false }).catch(() => {});
await p.evaluate(() => LV.go('hub'));
// pestaña oculta: ¿se paran las animaciones?
const p2 = await ctx.newPage(); await p2.goto('about:blank'); await p2.bringToFront();
await idle('Tu proyecto con la pestaña en segundo plano');
console.table(out); await b.close();
