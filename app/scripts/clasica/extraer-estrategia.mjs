// Copia de la versión clásica los datos del módulo de Estrategia (ValidEst.data: modelos de negocio,
// estructuras de precio, plantillas por oficio, clientes tipo, competidores tipo, pruebas y fuentes).
// Compite los usa para leer la idea y Estrategia para los precios. Se abre la clásica en Chromium y se
// guardan tal cual (son solo datos; el script comprueba que no hay código dentro).
//
// Uso (desde app/), con la clásica servida: `python3 -m http.server 8765` en la raíz del repositorio y
// `node scripts/clasica/extraer-estrategia.mjs [url]`. Escribe src/data/estrategia.generated.ts y su
// versión ligera para Compite, src/data/estrategia-lite.generated.ts.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import * as prettier from 'prettier';
import { writeLite } from './estrategia-ligera.mjs';

const PAGE = process.argv[2] ?? 'http://127.0.0.1:8765/';
const OUT = fileURLToPath(new URL('../../src/data/estrategia.generated.ts', import.meta.url));

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(PAGE);
await page.waitForFunction(() => window.ValidEst?.data);
const data = await page.evaluate(() => {
  const bad = [];
  const walk = (v, path) => {
    if (typeof v === 'function' || v instanceof RegExp) bad.push(path);
    else if (v && typeof v === 'object') for (const k of Object.keys(v)) walk(v[k], `${path}.${k}`);
  };
  walk(window.ValidEst.data, 'data');
  return { bad, EST: window.ValidEst.data };
});
await browser.close();
if (data.bad.length) throw new Error(`Hay código dentro de los datos: ${data.bad.join(', ')}`);

const body = `// Generado por scripts/clasica/extraer-estrategia.mjs a partir de la versión clásica (ValidEst.data).
// No lo edites a mano: si cambia la clásica, vuelve a generarlo.
import type { EstrategiaData } from './estrategia.types';

export const EST_DATA: EstrategiaData = ${JSON.stringify(data.EST)};
`;
const config = (await prettier.resolveConfig(OUT)) ?? {};
writeFileSync(OUT, await prettier.format(body, { ...config, filepath: OUT }));
await writeLite(data.EST);
console.log(
  `Escrito ${OUT}: ${String(data.EST.MODELS.length)} modelos, ${String(Object.keys(data.EST.STRUCTS).length)} estructuras, ${String(Object.keys(data.EST.PRESETS).length)} plantillas`,
);
