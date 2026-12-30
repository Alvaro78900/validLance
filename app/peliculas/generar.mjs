/**
 * Genera los fotogramas de las películas del móvil.
 * Uso: node peliculas/generar.mjs <v|agujero|espiral|astro|orion|comunidad|publico|precio|ciudad|ciudad-ancha|galaxia|galaxia-orion|retrato-astro|retrato-orion> <carpeta> [fotogramas] [escala] [trabajadores]
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const [name = 'v', folder = 'fotogramas', count = '180', scale = '1', workers = '4', only = ''] =
  process.argv.slice(2);
const total = Number(count);
mkdirSync(folder, { recursive: true });
const root = fileURLToPath(new URL('..', import.meta.url));
const server = await createServer({
  configFile: false,
  optimizeDeps: { noDiscovery: true, include: ['ogl'] },
  root,
  logLevel: 'error',
  server: { port: 0, host: '127.0.0.1', hmr: false },
});
await server.listen();
const { port } = server.httpServer.address();
const browser = await chromium.launch({
  ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}),
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const list = only ? only.split(',').map(Number) : Array.from({ length: total }, (_, i) => i);
const started = Date.now();
await Promise.all(
  Array.from({ length: Math.min(Number(workers), list.length) }, async (_, w) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    page.on('pageerror', (e) => console.log('Error:', e.message));
    page.on('console', (m) => m.type() === 'error' && console.log(m.text()));
    await page.goto(`http://127.0.0.1:${port}/peliculas/index.html`);
    await page.waitForFunction(() => window.rodar !== undefined);
    await page.evaluate(
      ([n, s]) => {
        window.film = window.rodar(n, s);
      },
      [name, Number(scale)],
    );
    for (let i = w; i < list.length; i += Number(workers)) {
      const png = await page.evaluate((at) => window.film.frame(at), list[i] / total);
      writeFileSync(join(folder, `${String(list[i]).padStart(4, '0')}.png`), Buffer.from(png, 'base64'));
    }
  }),
);
console.log(`${name}: ${list.length} fotogramas en ${((Date.now() - started) / 1000).toFixed(1)} s`);
await browser.close();
await server.close();
