# Scripts de la auditoría (Fase 1)

Sirven para repetir las mediciones de `docs/AUDITORIA_FASE1.md` y compararlas con la versión nueva.

1. En la carpeta del proyecto, arranca un servidor local: `python3 -m http.server 8765`.
2. Hace falta Node con Playwright y Chromium; para `axe.mjs`, también `npm i axe-core`.
3. Ejecuta cada script con `node <script>.mjs`.

| Script | Qué mide |
|---|---|
| `carga.mjs` | Tiempo hasta usable en la web publicada, con CPU 4× y 4G (1.ª y 2.ª visita) |
| `mem.mjs` | 5 minutos de uso: memoria, nodos, escuchadores y errores |
| `idle.mjs` | Procesador ocupado con la app quieta |
| `feel.mjs` / `scroll.mjs` | Detalles de «app»: resaltado, selección, cambio de pestaña, scroll, atrás, campos < 16 px, almacenamiento y manifiesto |
| `axe.mjs` | Accesibilidad de 12 pantallas |
| `xss.mjs` | Si se ejecuta HTML escrito por el usuario |
| `inv.mjs` / `tools2.mjs` | Inventario de `window.LV`, acciones, vistas y herramientas |
| `run_tests.mjs` + `prep.mjs` + `pruebas.json` | Las 15 preguntas trampa de Orión (resultado: `resultado_trampas.json`) |

Lighthouse (resumen en `lighthouse_resumen.json`):
`npx lighthouse https://alvaro78900.github.io/validLance/ --form-factor=mobile --locale=es`
