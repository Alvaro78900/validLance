import { createRequire } from 'module'; const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const b = await chromium.launch(); const p = await b.newPage(); await p.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r => r.abort());
await p.goto('http://127.0.0.1:8765/index.html'); await p.waitForTimeout(5000);
console.log(JSON.stringify(await p.evaluate(() => {
  const nm = x => x && (x.name || x.id || x.n || (x.function && x.function.name) || (typeof x === 'string' ? x : Object.keys(x).slice(0, 3).join('/')));
  const o = {};
  const bt = LV.brain.tools; o.brainTools = Array.isArray(bt) ? bt.map(nm) : Object.keys(bt || {});
  o.agentTools = (LV.orionAgent.tools || []).map(nm);
  o.sandboxOps = (LV.orionSandbox.ops || []).map ? LV.orionSandbox.ops.map(nm) : Object.keys(LV.orionSandbox.ops);
  o.kbAreas = (LV.agentKB.AREAS || []).map(nm); o.kbN = Array.isArray(LV.agentKB.KB) ? LV.agentKB.KB.length : Object.keys(LV.agentKB.KB || {}).length;
  o.coachTypes = (LV.orionCoach.TYPES || []).map(nm);
  o.astroModes = Object.keys(LV.brain._cfg || {});
  o.xpBadges = (typeof LV.xp.list === 'function' ? LV.xp.list() : LV.xp.list || []).length;
  return o;
}), null, 0)); await b.close();
