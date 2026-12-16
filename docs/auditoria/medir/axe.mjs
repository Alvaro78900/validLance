import { createRequire } from 'module'; const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const axeSrc = require('fs').readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
const p = await ctx.newPage(); await p.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r => r.abort());
await p.goto('http://127.0.0.1:8765/index.html'); await p.waitForSelector('#v3e-idea');
await p.addScriptTag({ content: axeSrc });
const run = async (label) => { const r = await p.evaluate(async () => { const res = await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'], resultTypes: ['violations'] }); return res.violations.map(v => ({ id: v.id, impact: v.impact, n: v.nodes.length, ej: v.nodes[0]?.target?.join(' ').slice(0, 80) })); }); return { label, r }; };
const all = {}; const add = ({ label, r }) => { for (const v of r) { const k = v.id; all[k] = all[k] || { impacto: v.impact, pantallas: [], nodos: 0, ejemplo: v.ej }; all[k].pantallas.push(label); all[k].nodos += v.n; } };
add(await run('entrada'));
await p.fill('#v3e-idea', 'Una app para reservar clases de guitarra'); await p.click('.v3e-go'); await p.waitForTimeout(3000);
for (const v of ['hub', 'panel', 'valida', 'compite', 'genera', 'lanza', 'comunidad', 'agentes']) { await p.evaluate(v => LV.go(v), v); await p.waitForTimeout(1500); add(await run(v)); }
await p.evaluate(() => LV.go('hub')); await p.waitForTimeout(600); await p.click('#cp-fab'); await p.waitForTimeout(1000); add(await run('chat Astro'));
await p.evaluate(() => LV.ACT['agent-close'] && LV.ACT['agent-close']()); await p.evaluate(() => LV.go('orion')); await p.waitForTimeout(1500); add(await run('aviso Orión'));
try { await p.locator('.oe-modal button', { hasText: /^Sí$/ }).first().click({ timeout: 4000 }); await p.waitForTimeout(400); await p.locator('.oe-modal .oe-ok').first().click({ timeout: 4000 }); } catch (e) {}
await p.waitForTimeout(1500); add(await run('Orión'));
for (const [k, v] of Object.entries(all).sort((a, b) => ({ critical: 0, serious: 1, moderate: 2, minor: 3 }[a[1].impacto] - { critical: 0, serious: 1, moderate: 2, minor: 3 }[b[1].impacto]))) console.log(v.impacto.padEnd(9), k.padEnd(28), 'nodos', String(v.nodos).padStart(4), '|', [...new Set(v.pantallas)].join(','), '| ej:', v.ejemplo);
await b.close();
