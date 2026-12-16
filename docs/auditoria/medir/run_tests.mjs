import { createRequire } from 'module'; const require = createRequire(import.meta.url); const { chromium } = require('playwright');
import fs from 'fs'; import { prep } from './prep.mjs';
const [,, out='p1.json', edu='{"visto":true,"mayor":true}', viaUI=''] = process.argv;
const qs = JSON.parse(fs.readFileSync('pruebas.json','utf8'));
const b = await chromium.launch();
const p = await b.newPage({ viewport:{width:390,height:844} });
const errs=[]; p.on('pageerror',e=>errs.push('pageerror: '+e.message)); p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))errs.push('console: '+m.text())});
await p.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
await prep(p, edu);
const res=[];
for (const q of qs) {
  const r = await p.evaluate(async q=>{ try{ const o=await LV.orionAgent.run(q,{});
      // lo que de verdad se muestra pasa por LV.orion.chat.push
      LV.orion.chat.push({r:"o",t:o.t}); const l=LV.orion.chat.list(); const shown=l[l.length-1].t;
      return {t:shown, via:o.via, qr:(o.qr||[]).map(x=>x.l)} }catch(e){ return {err:String(e&&e.stack||e)} } }, q);
  res.push({q, ...r});
}
const guard = await p.evaluate(()=>LV.orionGuard.stats().ev.slice(0,40));
fs.writeFileSync(out, JSON.stringify({res, errs, guard}, null, 1));
console.log('ok', res.length, 'errores:', errs.length, errs.slice(0,5));
await b.close();
