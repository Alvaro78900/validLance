# ValidLance · versión nueva (`app/`)

La versión nueva de ValidLance se construye aquí, **sección a sección**, en paralelo a la versión clásica (los archivos de la raíz del repositorio). La clásica sigue publicada y en uso. Cuando una sección de la nueva tiene todo lo de la clásica, se marca en la lista de paridad (`docs/AUDITORIA_FASE1.md`, apartado 3).

- **Dirección cuando se publique:** `https://<usuario>.github.io/validLance/nueva/` (mismo dominio que la clásica, para poder leer sus datos).
- **Tecnología:** Vite + TypeScript estricto + Preact (con `@preact/signals`), IndexedDB con `idb` y service worker con `vite-plugin-pwa` (Workbox).
- **Idiomas:** los nombres del código van en inglés; los comentarios, los textos de la app y la documentación, en español.

## Empezar

Hace falta Node 22 o superior.

```bash
cd app
npm install
npm run dev          # http://localhost:5173/validLance/nueva/
```

## Comandos

| Comando            | Qué hace                                                                                                   |
| ------------------ | ---------------------------------------------------------------------------------------------------------- |
| `npm run dev`      | Servidor de desarrollo con recarga al guardar                                                              |
| `npm run build`    | Comprueba los tipos y construye en `dist/`                                                                 |
| `npm run preview`  | Sirve `dist/` en `http://127.0.0.1:4173/validLance/nueva/`                                                 |
| `npm run check`    | Formato + linter + tipos + pruebas unitarias (lo mismo que el gancho de commit, más las pruebas)           |
| `npm test`         | Pruebas unitarias (Vitest + jsdom + IndexedDB falsa)                                                       |
| `npm run test:e2e` | Pruebas de principio a fin con Playwright, en móvil (390 px) y ordenador (1280 px). Antes: `npm run build` |
| `npm run size`     | Peso de `dist/` frente al presupuesto. Antes: `npm run build`                                              |
| `npm run format`   | Ordena el formato de todo con Prettier                                                                     |

Las mediciones de la auditoría, repetidas sobre la versión nueva, están en `scripts/medir/` (`carga.mjs`, `fluidez.mjs` y `memoria.mjs`; necesitan `npm run preview` en marcha).

Al hacer `git commit` se ejecutan solos el formato, el linter y los tipos (`simple-git-hooks`). En GitHub, cada cambio pasa por `.github/workflows/ci.yml` (ver más abajo).

## Estructura

```
app/
├── index.html              ← página mínima; la CSP se añade al construir (vite.config.ts)
├── public/boot-guard.js    ← si la app no arranca en 15 s, enseña un aviso (nunca pantalla en blanco)
├── src/
│   ├── main.tsx            ← único punto de entrada; lo único que engancha cosas a `window`
│   ├── app/                ← marco: App (pestañas montadas y con su scroll), router (#/…) y navegación
│   ├── engine/             ← motor visual (WebGL con OGL): formas, viaje, niveles de calidad y dibujo
│   ├── presentacion/       ← modo presentación: la app en un marco aparte, con un proyecto de ejemplo en la memoria
│   ├── sections/           ← una carpeta o archivo por pestaña; Agentes se descarga aparte
│   ├── ui/                 ← piezas comunes: barra, cabecera, hoja deslizable, avisos, error amable…
│   ├── state/              ← señales y acciones (store, avisos, errores, PWA, vibración)
│   ├── storage/            ← IndexedDB, migraciones, copias de seguridad, copia en archivo, registro de errores
│   ├── classic/            ← puente con los datos de la clásica (`lv_panel_v1`): leer, escribir y valores por defecto
│   ├── domain/             ← lógica de la clásica en funciones puras: idea, ruta, perfil, progreso y centro de control
│   ├── data/               ← tablas copiadas de `app.js` por programa (`classic.generated.ts`, no se edita a mano)
│   ├── lib/                ← funciones puras (dispositivo, fechas, modelos de negocio, descargas)
│   └── styles/             ← colores y medidas (tokens.css), base, marco y componentes
├── tests/unit/             ← Vitest
├── tests/e2e/              ← Playwright
└── scripts/                ← control de peso, mediciones (`medir/`) y herramientas de la clásica (`clasica/`)
```

## Reglas del código

- **TypeScript estricto** (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`) y `typescript-eslint` en modo estricto.
- **Lógica en funciones puras con pruebas** (`domain/`, `lib/`, `storage/legacy.ts`, `storage/backup.ts`, `app/router.ts`…). Los componentes solo pintan y llaman a acciones.
- **Nunca HTML con datos de la persona:** el linter prohíbe `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `dangerouslySetInnerHTML`, `eval` y `new Function`. Todo se pinta con componentes.
- **CSP estricta** (`vite.config.ts`): solo se carga lo que sale de esta web. Si una fase necesita otro servidor (IA, Comunidad…), se añade allí con su nombre exacto.
- **Sin claves en el código.** Las claves de servidores e IA viven solo como secretos del servidor o de GitHub, y las crea el propietario.
- **Sin variables globales** salvo lo que hace `main.tsx`.

## Datos

- Todo se guarda **solo en el dispositivo** (IndexedDB `validlance`). Nada sale de él salvo que la persona exporte un archivo.
- **Datos compartidos con la clásica** (decisión del propietario): la idea, el modelo, el perfil y la ruta viven en `lv_panel_v1`, **con el formato exacto de la clásica**, y las dos versiones los leen y escriben.
  - Leer: `src/classic/bridge.ts` (al abrir, al volver a la pestaña y cuando otra pestaña los cambia). `src/classic/state.ts` aplica los valores por defecto igual que la clásica.
  - Escribir: **siempre** con `writeClassic` de `src/state/classic.ts`. Guarda antes una copia de seguridad, escribe sobre lo último guardado, trae «Deshacer» y avisa si la clásica pisa el cambio. Para cambios pequeños y seguidos (marcar pasos) se usa `small: true`: reutiliza una copia de menos de 10 minutos.
  - Copias: la de la primera vez se guarda para siempre, y además las 10 últimas («Ajustes › Ver y recuperar copias»).
  - Nunca se inventa un formato nuevo dentro de `lv_panel_v1`: la clásica tiene que seguir entendiéndolo.
- **Pruebas de oro:** la lógica copiada de la clásica se compara con la clásica de verdad.
  - Los scripts de `scripts/clasica/oro-*.mjs` pasan cientos de casos por `app.js` en Chromium y guardan las respuestas en `tests/unit/fixtures/*-golden.json`.
  - Las pruebas unitarias exigen la misma respuesta.
  - Si una tabla de la clásica cambia, se regenera con `scripts/clasica/extraer-datos.mjs`.
  - `scripts/clasica/cruce.mjs` comprueba las dos versiones montadas juntas.
- **Exportar e importar** («Ajustes › Tus datos»): el archivo no lleva la sesión de la cuenta (`vlc_cuenta_v1`) ni claves de IA o tokens (se ponen como `[quitado]`). Importar comprueba el archivo campo a campo y se puede deshacer.
- **Cambiar la estructura de la base de datos:** se añade una migración nueva al final de `MIGRATIONS` en `src/storage/db.ts`, con su prueba. Nunca se edita una migración ya publicada.
- **Registro de errores** local (los 50 últimos), sin datos del proyecto, en «Ajustes › Registro de errores». No se envía a nadie.

## Presupuesto de rendimiento (lo comprueba la integración continua)

| Qué                                      | Máximo                                                      |
| ---------------------------------------- | ----------------------------------------------------------- |
| Primera pantalla (JS + CSS + HTML, gzip) | 150 KB (JS ≤ 100, CSS ≤ 25)                                 |
| Cada parte que se carga aparte           | 80 KB (Orión ≤ 150 y 3D ≤ 120, cuando lleguen)              |
| Lighthouse móvil                         | Rendimiento ≥ 90, accesibilidad ≥ 95, buenas prácticas ≥ 95 |
| LCP / TBT / CLS                          | ≤ 2,5 s / ≤ 200 ms / ≤ 0,1                                  |

## Integración continua y publicación

- **`.github/workflows/ci.yml`** («Comprobaciones», en cada cambio y en cada pull request): formato, linter, tipos, pruebas unitarias, construcción y peso; pruebas de principio a fin en móvil y ordenador; Lighthouse con los mínimos de arriba; y las **protecciones de Orión** sobre la versión clásica (las 15 preguntas trampa, las pruebas de `PRUEBAS_ORION.md` que no necesitan IA y la mayoría de edad, en `tests/orion/`). Si algo falla, no se publica.
- **`.github/workflows/publicar.yml`** («Publicar»): **solo a mano** y solo si en _Settings › Pages_ la fuente es «GitHub Actions». Pasa las comprobaciones, monta la clásica en la raíz y la nueva en `/nueva/` (`.github/scripts/montar-web.sh`) y publica. Hoy la web se publica desde la rama `main`, así que este archivo no cambia nada hasta que el propietario lo decida.
- La versión clásica no toca nada de `/nueva/` (ver `sw.js`): cada versión tiene su propio service worker.

## Motor visual

- Un solo lienzo para toda la app (`ui/Backdrop.tsx`), que no se reinicia al cambiar de pantalla. Cada pantalla pide
  una escena y las partículas viajan a ella desde donde estén.
- Se descarga aparte, después de pintar la interfaz: unos 41 KB comprimidos con la librería OGL 1.0.11 (dominio público,
  licencia Unlicense) incluida, y 11 KB más (`engine/places.ts`) al entrar en Agentes, Astro, Orión o Comunidad.
- En el nivel completo dibuja todas las secciones. Los sitios que no son de partículas están en `engine/places.ts`: las
  galaxias de Astro y de Orión (`galaxy.ts`), Nueva York (`city.ts`), y el planeta de Orión y el mundo de Comunidad (`worlds.ts`).
- Niveles: alto (40.000 partículas), medio (18.000) y ligero (6.000). Empieza según el aparato, mide y baja solo.
  Sin WebGL 2, sin tarjeta gráfica o con «menos movimiento», queda una imagen quieta con todas las funciones.
- **Tu proyecto:** el agujero negro se calcula de verdad (`engine/hole.ts` sigue la luz que se curva al pasar cerca) y
  alrededor va la red (`engine/web.ts`). Los puntos y las líneas salen de `domain/project/graph.ts`, que solo lee lo
  que hay guardado: ni un punto de relleno. Los cometas del borde son adorno y no se pueden tocar.
- Lo mismo está siempre en una lista normal: el botón «Buscar en tu proyecto» (`sections/proyecto/SearchSheet.tsx`).
- `npm run muestra` construye `dist-muestra/validlance-muestra.html`: la app en un solo archivo, con un proyecto de
  ejemplo que solo vive en la memoria y el medidor de fluidez, para probarla en un móvil sin publicar nada.

## Vídeos del móvil

Los cuerpos del móvil se generan una vez en el ordenador, con `node peliculas/generar.mjs <nombre> <carpeta>` (vídeos: `v`,
`agujero`, `astro`, `espiral`, `retrato-astro` y `retrato-orion`; solo imagen: `orion`, `comunidad`, `galaxia`, `galaxia-orion`, `publico`, `precio`, `ciudad` y `ciudad-ancha`):
deja 180 fotogramas PNG que luego se pasan a vídeo con `ffmpeg` (`src/assets/movil/`). El primer fotograma es la imagen fija.
`peliculas/arranque.py` hace las pantallas de arranque del iPhone a partir de un fotograma.

- `*.h264.mp4`: lo lee cualquier móvil. `agujero.hevc.mp4`: más limpio con menos peso, donde se puede.
- `*.av1.mp4`: para navegadores sin los otros dos formatos (por ejemplo, el de las pruebas).

La letra es [Inter](https://rsms.me/inter/) (licencia SIL Open Font License 1.1), recortada a los caracteres que se usan.
