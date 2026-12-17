// Pruebas de oro de los nichos de Compite: pasa ideas (y trozos de ellas) por `LV.niches` de la clásica
// (detectar el nicho, palabras para buscar y enlaces) y guarda lo que responde en
// tests/unit/fixtures/nichos-golden.json.
//
// Uso (desde app/), con la clásica servida: `python3 -m http.server 8765` en la raíz del repositorio y
// `node scripts/clasica/oro-nichos.mjs [url]` (por defecto http://127.0.0.1:8765/).
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const PAGE = process.argv[2] ?? 'http://127.0.0.1:8765/';
const OUT = new URL('../../tests/unit/fixtures/nichos-golden.json', import.meta.url);
const IDEAS = JSON.parse(
  readFileSync(new URL('../../tests/unit/fixtures/ideas.json', import.meta.url), 'utf8'),
);

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(PAGE);
await page.waitForFunction(() => window.LV?.niches?.detect);
const golden = await page.evaluate((ideas) => {
  const N = window.LV.niches;
  // Además de las ideas, una frase con las palabras clave de cada nicho, para que todos salgan alguna vez.
  const texts = [
    ...ideas,
    ...N.list.map((n) => 'Quiero montar algo de ' + n.k.split('|')[0].replace(/[()?\\]|\bb\b/g, '')),
    '',
    '   ',
    'ERASMUS   y  Selectividad, clases particulares',
  ];
  return texts.map((text) => {
    const d = N.detect(text);
    const niche = d ? N.byId(d.niche.id) : null;
    return {
      text,
      niche: d ? d.niche.id : null,
      score: d ? d.score : 0,
      hits: d ? d.hits : [],
      keywords: N.keywords(text),
      links: N.links(text, niche).map((l) => l.u),
    };
  });
}, IDEAS);
await browser.close();
writeFileSync(OUT, JSON.stringify(golden));
console.log(
  `Escrito ${OUT.pathname}: ${String(golden.length)} casos, ${String(new Set(golden.map((g) => g.niche)).size)} nichos distintos`,
);
