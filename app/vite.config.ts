import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';

/** Dirección donde se publica la versión nueva, en paralelo a la clásica. */
export const BASE = '/validLance/nueva/';

/**
 * Content Security Policy: solo se ejecuta y se carga lo que sale de esta web.
 * Las fases siguientes añadirán aquí, con nombre y apellidos, los servidores que hagan falta
 * (servidor de la comunidad, IA…). Va como <meta> porque GitHub Pages no deja poner cabeceras.
 */
export const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  // Los vídeos del móvil se descargan de esta web y se reproducen desde la memoria.
  "media-src 'self' blob:",
  "connect-src 'self'",
  "worker-src 'self'",
  "manifest-src 'self'",
  // Solo la propia app: el modo presentación la enseña en un marco aparte.
  "frame-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');

function csp(): Plugin {
  return {
    name: 'validlance-csp',
    apply: 'build',
    transformIndexHtml(html) {
      return html.replace(
        '<meta charset="UTF-8" />',
        `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`,
      );
    },
  };
}

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as {
  version: string;
};

export default defineConfig({
  base: BASE,
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  plugins: [
    preact(),
    csp(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      scope: BASE,
      includeAssets: ['apple-touch-icon.png'],
      manifest: {
        id: BASE,
        name: 'ValidLance',
        short_name: 'ValidLance',
        description: 'Valida tu idea de negocio antes de gastar dinero.',
        lang: 'es',
        dir: 'ltr',
        start_url: BASE,
        scope: BASE,
        display: 'standalone',
        orientation: 'portrait',
        theme_color: '#0a0607',
        background_color: '#0a0607',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,webp,svg,woff2,webmanifest}'],
        // Las pantallas de arranque solo las usa el iPhone al instalarla: no se descargan con el resto.
        globIgnores: ['**/arranque/**'],
        // Los vídeos, solo cuando hacen falta: cada aparato guarda el suyo.
        runtimeCaching: [
          {
            urlPattern: /\/assets\/[^/]+\.mp4$/,
            handler: 'CacheFirst',
            options: { cacheName: 'videos', expiration: { maxEntries: 8 } },
          },
        ],
        navigateFallback: `${BASE}index.html`,
        navigateFallbackAllowlist: [/^\/validLance\/nueva\//],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  build: {
    target: 'es2022',
    sourcemap: true,
    cssCodeSplit: true,
    rolldownOptions: {
      output: {
        // Las tablas grandes de Compite van en sus propios archivos: las comparten la espiral y el
        // análisis completo, y así ninguno pasa del peso máximo.
        codeSplitting: {
          groups: [
            { name: 'datos-mercado', test: /data[\\/]market\.generated/ },
            { name: 'datos-precios', test: /data[\\/]estrategia\.generated/ },
          ],
        },
      },
    },
  },
});
