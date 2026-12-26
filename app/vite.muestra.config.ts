/** Construye la muestra (`muestra/`) en un solo archivo HTML, con todo dentro. */
import { readFileSync, writeFileSync } from 'node:fs';
import preact from '@preact/preset-vite';
import { defineConfig, type Plugin } from 'vite';

const OUT = new URL('./dist-muestra/', import.meta.url).pathname;

function singleFile(): Plugin {
  return {
    name: 'muestra-un-archivo',
    closeBundle() {
      let html = readFileSync(`${OUT}index.html`, 'utf8');
      html = html.replace(
        /<link rel="stylesheet"[^>]*href="\.\/([^"]+)"[^>]*>/g,
        (_, file: string) => `<style>${readFileSync(OUT + file, 'utf8')}</style>`,
      );
      const scripts: string[] = [];
      html = html.replace(
        /<script type="module"[^>]*src="\.\/([^"]+)"[^>]*><\/script>/g,
        (_, file: string) => {
          scripts.push(readFileSync(OUT + file, 'utf8').replaceAll('</script', '<\\/script'));
          return '';
        },
      );
      html = html.replace('</body>', () => `<script type="module">${scripts.join('\n')}</script></body>`);
      const icon = readFileSync(new URL('./public/icon-192.png', import.meta.url), 'base64');
      html = html.replaceAll('icon-192.png', () => `data:image/png;base64,${icon}`);
      writeFileSync(`${OUT}validlance-muestra.html`, html);
    },
  };
}

export default defineConfig({
  root: new URL('./muestra/', import.meta.url).pathname,
  base: './',
  plugins: [preact(), singleFile()],
  define: { __APP_VERSION__: JSON.stringify('muestra') },
  build: {
    outDir: OUT,
    emptyOutDir: true,
    assetsInlineLimit: 1_000_000,
    modulePreload: false,
    target: 'es2022',
    rolldownOptions: { output: { codeSplitting: false } },
  },
});
