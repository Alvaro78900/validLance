import { createRequire } from 'module'; const require = createRequire(import.meta.url); const { chromium } = require('playwright');
import fs from 'fs';
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
const p = await ctx.newPage(); await p.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r => r.abort());
await p.goto('http://127.0.0.1:8765/index.html'); await p.waitForSelector('#v3e-idea');
await p.fill('#v3e-idea', 'Una app para reservar clases de guitarra'); await p.click('.v3e-go'); await p.waitForTimeout(3000);
const d = await p.evaluate(() => {
  const LV = window.LV; const top = {};
  for (const k of Object.keys(LV).sort()) { const v = LV[k]; top[k] = typeof v === 'function' ? 'fn' : (v && typeof v === 'object') ? ('obj{' + Object.keys(v).slice(0, 40).join(',') + '}') : typeof v; }
  const act = Object.keys(LV.ACT || {}).sort();
  const views = [...document.querySelectorAll('section.view')].map(s => s.id + ' · ' + (s.getAttribute('aria-label') || ''));
  const dialogs = [...document.querySelectorAll('[role=dialog],[role=alertdialog],.modal,.mdl,[aria-modal]')].map(e => (e.id || e.className.toString().slice(0, 30)) + ' · ' + (e.getAttribute('aria-label') || e.querySelector('h2,h3')?.textContent || '').trim().slice(0, 50));
  const globals = Object.keys(window).filter(k => !/^(on|webkit)/.test(k)).filter(k => { try { return !(k in Object.getPrototypeOf(window)) } catch (e) { return true } });
  return { top, act, views, dialogs, globals: globals.slice(0, 400) };
});
fs.writeFileSync('inv.json', JSON.stringify(d, null, 1));
console.log('LV claves:', Object.keys(d.top).length, '| acciones LV.ACT:', d.act.length, '| vistas:', d.views.length, '| diálogos:', d.dialogs.length, '| globales propias de window:', d.globals.length);
await b.close();
