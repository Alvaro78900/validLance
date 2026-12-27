/**
 * Construye la muestra (`muestra/`): un archivo HTML con todo dentro, menos los vídeos, que van al lado en
 * la misma carpeta para que no retrasen el arranque.
 */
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
          // Los vídeos, por su nombre a secas: el código va dentro de la página y se buscan a su lado.
          const code = readFileSync(OUT + file, 'utf8').replace(
            /new URL\(([`"'][^`"']+\.mp4[`"']),\s*import\.meta\.url\)\.href/g,
            '$1',
          );
          scripts.push(code.replaceAll('</script', '<\\/script'));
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
    // Al lado del HTML: el código va dentro de él, y desde ahí los busca.
    assetsDir: '',
    assetsInlineLimit: (file) => !file.endsWith('.mp4'),
    modulePreload: false,
    target: 'es2022',
    rolldownOptions: { output: { codeSplitting: false } },
  },
});
