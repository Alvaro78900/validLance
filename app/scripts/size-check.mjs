// Comprueba el peso de la versión construida (dist/) frente al presupuesto de la auditoría.
// Si algo se pasa, sale con código 1 y la publicación se para.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const DIST = new URL('../dist/', import.meta.url).pathname;
const KB = 1024;
/** Presupuesto (KB comprimidos con gzip), de docs/AUDITORIA_FASE1.md. */
const BUDGET = {
  firstScreenTotal: 150,
  firstScreenJs: 100,
  firstScreenCss: 25,
  lazyChunk: 80,
  font: 30,
  /** Imagen fija + el vídeo más pesado que se puede descargar en un móvil (sin comprimir). */
  mobileArt: 600,
};

const gz = (file) => gzipSync(readFileSync(join(DIST, file)), { level: 9 }).length;
const html = readFileSync(join(DIST, 'index.html'), 'utf8');
const refs = [...html.matchAll(/(?:src|href)="(?:\/validLance\/nueva\/)?([^"/:][^":]*\.(?:js|css))"/g)].map(
  (m) => m[1],
);
const firstJs = refs.filter((f) => f.endsWith('.js'));
const firstCss = refs.filter((f) => f.endsWith('.css'));
const assets = readdirSync(join(DIST, 'assets')).map((f) => `assets/${f}`);
const lazy = assets.filter((f) => /\.(js|css)$/.test(f) && !firstJs.includes(f) && !firstCss.includes(f));

const sum = (files) => files.reduce((total, f) => total + gz(f), 0);
const jsKb = sum(firstJs) / KB;
const cssKb = sum(firstCss) / KB;
const htmlKb = gzipSync(html).length / KB;
const totalKb = jsKb + cssKb + htmlKb;

const rows = [
  ['Primera pantalla · JS', jsKb, BUDGET.firstScreenJs],
  ['Primera pantalla · CSS', cssKb, BUDGET.firstScreenCss],
  ['Primera pantalla · total (con HTML)', totalKb, BUDGET.firstScreenTotal],
  ...lazy.map((f) => [`Aparte · ${f.replace('assets/', '')}`, gz(f) / KB, BUDGET.lazyChunk]),
];

const size = (file) => statSync(join(DIST, file)).size / KB;
for (const name of ['v', 'agujero', 'astro', 'espiral', 'retrato-astro', 'retrato-orion']) {
  const own = assets.filter((f) => new RegExp(`^assets/${name}[-.]`).test(f));
  const still = own.find((f) => f.endsWith('.webp'));
  const film = Math.max(...own.filter((f) => /\.(h264|hevc)-.*\.mp4$/.test(f)).map(size));
  rows.push([`Móvil · imagen y vídeo de «${name}»`, still ? size(still) + film : NaN, BUDGET.mobileArt]);
}
rows.push(['Tipografía', size(assets.find((f) => f.endsWith('.woff2'))), BUDGET.font]);

let failed = 0;
for (const [name, kb, max] of rows) {
  const ok = kb <= max;
  if (!ok) failed++;
  console.log(
    `${ok ? '✓' : '✗'} ${name.padEnd(52)} ${kb.toFixed(1).padStart(6)} KB  (máx. ${String(max)} KB)`,
  );
}
const raw = assets.filter((f) => !f.endsWith('.map')).reduce((t, f) => t + statSync(join(DIST, f)).size, 0);
console.log(`\nSin comprimir (todo assets/, sin mapas): ${(raw / KB).toFixed(1)} KB`);
console.log(`Versión clásica, para comparar: 939 KB transferidos en la primera visita.`);
process.exit(failed ? 1 : 0);
