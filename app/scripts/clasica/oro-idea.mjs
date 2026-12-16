// Pruebas de oro de la lectura de la idea: pasa cada idea de tests/unit/fixtures/ideas.json por la versión
// clásica (LV.intake.parse y la deducción de la pantalla de entrada) y guarda lo que responde en
// tests/unit/fixtures/idea-golden.json. Las pruebas unitarias comprueban que la versión nueva dice lo mismo.
//
// Uso (desde app/), con la clásica servida: `python3 -m http.server 8765` en la raíz del repositorio y
// `node scripts/clasica/oro-idea.mjs [url]` (por defecto http://127.0.0.1:8765/).
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const PAGE = process.argv[2] ?? 'http://127.0.0.1:8765/';
const dir = new URL('../../tests/unit/fixtures/', import.meta.url);
const ideas = JSON.parse(readFileSync(new URL('ideas.json', dir), 'utf8'));

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(PAGE);
await page.waitForFunction(() => window.LV?.intake?.parse && window.LV?.v3hello?.defs?.guessModel);
const golden = await page.evaluate((list) => {
  const pick = (p) =>
    p && {
      empty: p.empty,
      words: p.words,
      name: p.name.v,
      nameFrom: p.name.from ?? null,
      sector: p.sector.id,
      sectorConf: p.sector.conf,
      sectorRank: p.sector.rank.map((s) => [s.id, s.score]),
      niche: p.niche ? p.niche.id : null,
      model: p.model.id,
      modelPct: p.model.pct,
      modelWeak: !!p.model.weak,
      modelHits: p.model.hits,
      modelAlts: p.model.alts.map((a) => [a.id, a.pct]),
      scope: p.scope.id,
      where: p.scope.where,
      budget: p.budget.v,
      budgetSrc: p.budget.src,
      price: p.price ? [p.price.v, p.price.per] : null,
      audience: p.audience,
      need: p.need,
    };
  return list.map((idea) => ({
    idea,
    reading: pick(window.LV.intake.parse(idea)),
    entry: window.LV.v3hello.defs.guessModel(idea),
  }));
}, ideas);
await browser.close();
writeFileSync(
  new URL('idea-golden.json', dir),
  '[\n' + golden.map((g) => JSON.stringify(g)).join(',\n') + '\n]\n',
);
console.log(`Guardadas ${golden.length} respuestas de la clásica`);
