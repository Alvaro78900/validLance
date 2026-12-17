// Copia de la versión clásica los datos de mercado de Compite (LV.MKT: tamaño de cada sector, búsquedas,
// coste por clic, conversión y competidores reales, cada cifra con su fuente o su método) y las fichas de
// competidores de los nichos (LV.niches). En la clásica se construyen con código, así que no se pueden leer
// del texto de app.js: se abre la clásica en Chromium y se guardan tal cual (son solo datos).
//
// Uso (desde app/), con la clásica servida: `python3 -m http.server 8765` en la raíz del repositorio y
// `node scripts/clasica/extraer-mercado.mjs [url]`. Escribe src/data/market.generated.ts (no se edita a mano).
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import * as prettier from 'prettier';

const PAGE = process.argv[2] ?? 'http://127.0.0.1:8765/';
const OUT = fileURLToPath(new URL('../../src/data/market.generated.ts', import.meta.url));

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(PAGE);
await page.waitForFunction(() => window.LV?.MKT && window.LV?.niches?.list);
const data = await page.evaluate(() => {
  // Comprueba que no hay funciones ni expresiones regulares escondidas: solo datos.
  const bad = [];
  const walk = (v, path) => {
    if (typeof v === 'function' || v instanceof RegExp) bad.push(path);
    else if (v && typeof v === 'object') for (const k of Object.keys(v)) walk(v[k], `${path}.${k}`);
  };
  const { src, stamp } = window.LV.niches;
  // \`re\` se construye a partir de \`k\` (las palabras clave): la versión nueva lo vuelve a construir.
  const list = window.LV.niches.list.map((n) => {
    const rest = { ...n };
    delete rest.re;
    return rest;
  });
  walk(window.LV.MKT, 'MKT');
  walk({ list, src, stamp }, 'niches');
  return { bad, MKT: window.LV.MKT, NICHE_DATA: { list, src, stamp } };
});
await browser.close();
if (data.bad.length) throw new Error(`Hay código dentro de los datos: ${data.bad.join(', ')}`);

const json = (v) => JSON.stringify(v);
const body = `// Generado por scripts/clasica/extraer-mercado.mjs a partir de la versión clásica (LV.MKT y LV.niches).
// No lo edites a mano: si cambia la clásica, vuelve a generarlo. Va aparte porque solo lo usa Compite.
import type { MarketTables, NicheData } from './market.types';

export const MKT: MarketTables = ${json(data.MKT)};
export const NICHE_DATA: NicheData = ${json(data.NICHE_DATA)};
`;
const config = (await prettier.resolveConfig(OUT)) ?? {};
writeFileSync(OUT, await prettier.format(body, { ...config, filepath: OUT }));
console.log(
  `Escrito ${OUT}: ${String(Object.keys(data.MKT.SEC).length)} sectores, ${String(data.NICHE_DATA.list.length)} nichos`,
);
