# Fase 2 · La base nueva

**Estado:** terminada en la rama `claude/profesionalizacion`. **No está publicada**: para verla en internet hace falta tu OK (apartado 7).

## 1. Resumen

- La versión nueva vive en la carpeta `app/` y se publicará en `/validLance/nueva/`. **La versión clásica sigue igual** y sigue siendo la que usa la gente.
- Ya tiene lo que se siente como «app de verdad»: la barra fija de 5 pestañas (Tu proyecto · Valida · **Agentes en el centro** · Lanza · Comunidad), cambio instantáneo que recuerda dónde estabas, el botón «atrás» del móvil, hojas que se cierran deslizando hacia abajo, avisos con «Deshacer», un aviso cuando no hay conexión, botón para instalarla (con pasos para iPhone) y una pantalla amable si algo falla.
- **Tus datos:** la primera vez que la abres, **copia** los datos de la clásica (sin tocarlos) y guarda una copia de seguridad. Puedes exportarlos a un archivo, importarlos y borrar los de la versión nueva, siempre con «Deshacer».
- Lo que aún no está hecho en la versión nueva (Compite, Genera, la encuesta, Astro, Orión…) **abre la clásica con tus mismos datos**. Nada se pierde.
- Las protecciones de Orión tienen ahora **pruebas automáticas** (las 15 preguntas trampa, las de `PRUEBAS_ORION` y las de menores). Si fallan, no se puede publicar.

## 2. Lista de paridad de esta fase

La lista completa está en `docs/AUDITORIA_FASE1.md` (apartado 3). Aquí marco lo que tocaba en la Fase 2.

### Base técnica (normas obligatorias)

- [x] TypeScript estricto, módulos pequeños, código en inglés y textos en español, sin variables globales.
- [x] Lógica en funciones puras con pruebas (**59 pruebas unitarias** con Vitest).
- [x] Nada de `innerHTML` ni parecidos: el linter **impide** usarlos.
- [x] CSP estricta (solo se cargan archivos propios; ningún script en línea).
- [x] Pruebas de punta a punta con Playwright en **móvil y ordenador** (**38 pruebas**), incluida la accesibilidad con axe en todas las pantallas.
- [x] Pruebas automáticas de las protecciones de Orión que **bloquean la publicación** (ver apartado 4).
- [x] Formato (Prettier), linter (ESLint) y tipos se comprueban **antes de cada commit**.
- [x] GitHub Actions con pruebas, Lighthouse y límite de peso (`.github/workflows/ci.yml`). *Escrito, pero aún no se ha ejecutado en GitHub* (apartado 6).
- [x] Copia de los datos `lv_*` y `vlc_*` con copia de seguridad previa; exportar e importar; nunca se borra nada de la clásica.
- [x] Errores amables, nunca pantalla en blanco, y registro de errores **solo en el dispositivo** (Ajustes › Registro de errores).
- [x] Lighthouse ≥ 90 en rendimiento y ≥ 95 en accesibilidad: sale **100 y 100**.
- [x] Usable en menos de 2–3 s: **0,64 s** en 4G lento con el procesador frenado 4 veces.
- [ ] 3D cargado aparte y pausado fuera de la vista: aún no hay 3D en la versión nueva. Toca en la Fase 7.
- [x] Guía para desarrollar (`app/README.md`) y `CLAUDE.md` actualizado. Ninguna clave en el código.

### Sensación de app

- [x] Barra fija abajo (en ordenador, a la izquierda), con Agentes en el centro.
- [x] Pestañas instantáneas que **guardan su estado y su scroll**. Tocar otra vez la pestaña activa sube arriba.
- [x] Botón «atrás» del móvil y enlaces directos (`#/valida`, `#/ajustes`…).
- [x] Hojas desde abajo: se cierran deslizando, con «atrás», con Escape o tocando fuera.
- [x] Sin rebote, sin el resaltado azul al tocar, sin seleccionar texto en botones y con estado «pulsado».
- [x] Campos de 16 px o más (iOS no hace zoom), `100dvh` y zonas seguras (la «isla» y la barra del iPhone).
- [x] El teclado no tapa el campo en el que escribes. *Hecho, pero sin probar en un móvil real.*
- [x] Esqueletos de carga, avisos con «Deshacer» y aviso de «Sin conexión».
- [x] Instalable: botón en Android y ordenador, y pasos para iPhone.
- [x] Vibración corta al tocar (se puede apagar en Ajustes). En iPhone el navegador no la permite.

### Funciones de la clásica que ya están en la nueva

- [x] **Agentes:** la constelación con Astro en el centro y Orión, Lyra, Vega, Sirio y Andrómeda alrededor, con sus fichas. Es una versión **sin 3D**; el 3D llega en la Fase 7.
- [x] **Tu proyecto:** muestra tu idea, para quién es, el modelo de negocio y tu nombre, tal como los dejó el análisis de Astro en la clásica. Si cambias algo en la clásica, aparece «Traer cambios».
- [x] **Ajustes:** guardar y recuperar una copia en archivo, empezar de cero (solo en la nueva) y funcionar sin conexión.
- [ ] Todo lo demás de la lista de paridad (entrada, Compite, Genera, Valida, Lanza, Go/No-Go, Astro, Orión, cuenta y Comunidad, logros, buscador, tema claro y modo calma) va en las Fases 3 a 7. Mientras tanto, cada botón abre esa parte en la clásica.

### Datos

- [x] Se copian **todas** las claves `lv_*` y `vlc_*` de la clásica, tal cual, y se guarda una copia de seguridad (las 5 últimas).
- [x] El archivo exportado **no lleva tus claves de IA ni tu sesión**: quita la sesión de la cuenta (`vlc_cuenta_v1`) y cambia por «[quitado]» cualquier clave, token o contraseña (por ejemplo, la clave de Gemini de `lv_brain_v1`).
- [ ] La memoria de Orión en IndexedDB (`lv_orion_vec`) **no se copia todavía**. Sigue intacta en la clásica y se migrará con Orión (Fase 6).

## 3. Mediciones frente a la auditoría

Medido con Chromium en un móvil emulado de 390 px, con el procesador frenado 4 veces (CPU 4×). **La clásica se midió en la web publicada y la nueva en un servidor local**, porque aún no está publicada: cuando lo esté, repetiré la medida.

| Medida | Clásica (auditoría) | Nueva | Objetivo |
|---|---:|---:|---:|
| Peso de la primera pantalla (comprimido) | 939 KB | **27,4 KB** (JS 22,9 + CSS 3,6) | ≤ 150 KB |
| Peso de Agentes al abrirla | (va todo junto) | 2,1 KB | ≤ 80 KB |
| Lista para usar, sin límite de red | 1,9 s | **0,30 s** | — |
| Lista para usar, 4G rápido | 2,5 s | **0,33 s** | — |
| Lista para usar, **4G lento** | **6,6 s** | **0,64 s** | ≤ 2,5 s |
| Segunda visita | 0,9 s | **0,17 s** | — |
| Lighthouse móvil: rendimiento | 69 | **100** (3 de 3 pasadas) | ≥ 90 |
| Lighthouse: accesibilidad | 96 | **100** | ≥ 95 |
| Lighthouse: buenas prácticas | 100 | **100** | ≥ 95 |
| LCP / TBT / CLS | 5,7 s / 240–380 ms / 0 | **0,8 s / 0 ms / 0** | ≤ 2,5 s / ≤ 200 ms / ≤ 0,1 |
| PWA (Lighthouse 11) | 100 | **100** | — |
| Cambiar de pestaña (CPU 4×) | 86–222 ms; Agentes 436 ms | **24–31 ms** | ≤ 100 ms |
| Procesador con la app quieta | 18–82 % | **≤ 0,4 %** | ≤ 5 % |
| Memoria JS tras 5 minutos de uso | 11,9 MB | **3,4 MB** | — |
| Nodos tras 5 minutos de uso | ×3 (fuga de ≈ 5.300) | **+0 %** (430 → 430, en 402 vueltas) | ≤ +10 % |
| Errores en la consola | 0 (y 2 avisos de red) | **0** | 0 |

Sobre la memoria: la nueva deja montadas las pestañas que ya has abierto, a propósito, para que el cambio sea instantáneo y recuerden su scroll. Por eso los nodos pasan de 150 a 430 en la primera vuelta. Lo importante es que **después no crecen**: tras 4.020 toques seguidos siguen en 430, y solo 12 no están en la página (siempre los mismos). La memoria JS sube un poco (de 2,7 a 3,4 MB en 5 minutos) y no la he visto dispararse. El script es `app/scripts/medir/memoria.mjs`.
| Fallos de accesibilidad con axe | 3 tipos | **0** en las 7 pantallas | 0 |

## 4. Pruebas automáticas

| Qué | Resultado |
|---|---|
| Unitarias (Vitest) | **59 / 59** |
| De punta a punta (Playwright: móvil Pixel 7 y ordenador 1280 × 800) | **38 / 38** |
| Tipos, linter y formato | sin errores |
| Peso (`npm run size`) | dentro del presupuesto |
| Reglas de las pruebas de Orión (`node --test tests/orion/check.test.mjs`) | **6 / 6** |
| Protecciones de Orión en la clásica (`tests/orion/run.mjs`) | **26 / 26**: las 15 preguntas trampa, 6 de las 10 de `PRUEBAS_ORION` más 2 extra (confirmar antes de guardar y código metido en el texto) y 3 de menores |

Las pruebas 2, 5, 9 y 10 de `PRUEBAS_ORION` solo se pueden comprobar con la IA conectada. Quedan marcadas como «solo con IA» y se activarán cuando Orión tenga su IA (según tu decisión, después de que estas pruebas pasen en GitHub).

## 5. Capturas

- Móvil: `docs/fase2/capturas-movil.png`
- Ordenador: `docs/fase2/capturas-ordenador.png`

Son 10 pantallas en cada una: Tu proyecto sin datos y con datos, Valida, Agentes, Lanza, Comunidad, Ajustes, la hoja «¿Borrar?», el aviso con «Deshacer» y el modo sin conexión. Ninguna dio errores en la consola.

## 6. Lo que no he podido probar

- **Un móvil de verdad**, ni Safari de iPhone. Todo es emulación de Chromium. En concreto, falta comprobar a mano en el móvil: el teclado, el deslizar de las hojas, la instalación en iPhone y la vibración.
- **GitHub Actions y GitHub Pages de verdad.** Los flujos están escritos y cada paso lo he ejecutado aquí, pero no han corrido en GitHub porque la rama no está subida. Lighthouse en CI (`@lhci/cli`) tampoco ha corrido allí.
- **Orión con IA**, porque no hay clave (y no debe haberla aquí): las pruebas 2, 5, 9 y 10 de `PRUEBAS_ORION`.
- **La velocidad desde GitHub Pages:** la nueva la he medido en local. En internet tardará algo más por la red, aunque el presupuesto tiene mucho margen.
- **Batería real:** el reposo se mide como tiempo de procesador.

## 7. Cómo ver la versión nueva

**En internet (necesita tu OK):** en GitHub, *Settings › Pages › Source*, hay que cambiar «Deploy from a branch» por **«GitHub Actions»** y luego lanzar *Actions › Publicar › Run workflow*. Ese flujo pasa todas las pruebas (las de Orión incluidas) y, si van bien, publica:
- la clásica, igual que hoy, en `https://alvaro78900.github.io/validLance/`;
- la nueva en `https://alvaro78900.github.io/validLance/nueva/`.

Desde ese momento, publicar ya **no** será automático al subir a `main`: solo con «Publicar» y solo si las pruebas pasan.

**En tu ordenador, desde cero:**

```bash
git clone https://github.com/Alvaro78900/validLance.git
cd validLance
git switch claude/profesionalizacion
cd app
npm install
npm run build
npm run preview
```

Y abre `http://127.0.0.1:4173/validLance/nueva/`. Así la verás **sin tus datos**, porque la versión nueva solo puede leer los datos de la clásica cuando las dos están en la misma dirección (publicadas juntas).

## 8. Un cambio en la versión clásica: `sw.js`

Al probar las dos versiones juntas encontré un problema. El service worker de la clásica (el que hace que funcione sin conexión) guardaba también las páginas de `/nueva/`, y **pisaba la copia sin conexión de la clásica** con la de la nueva. Sin conexión, la clásica dejaba de abrir.

El arreglo es **una línea** en `sw.js`: la clásica ignora todo lo que esté en `/nueva/`. Lo comprobé con las dos versiones montadas juntas:

| | Antes | Después |
|---|---|---|
| Copia sin conexión de la clásica | se sobrescribía | intacta |
| Archivos de `/nueva/` en la caché de la clásica | 7 | 0 |
| Las dos abren sin conexión | no (la clásica fallaba) | sí |

No hizo falta cambiar la huella `?v=`, porque los archivos que guarda la clásica no han cambiado. **Este arreglo tiene que estar publicado antes que la versión nueva** (va en la misma rama, así que se publican juntos).

## 9. Avisos

- `npm audit` da 9 avisos moderados en `glob` y `minimatch`, que solo se usan al **construir** la app (dentro de `workbox-build`). No llegan al móvil de nadie. Los revisaré cuando haya versión corregida.
- El flujo «Publicar» copia a la web los archivos de la raíz del repositorio, como hace hoy GitHub Pages, y además `datos/` (si existe) y la versión nueva. No publica `app/` (código), `tests/` ni `docs/`.

## 10. Siguiente fase

**Fase 3 · Entrada y Tu proyecto:** «¿Cuál es tu idea?», la lectura de la idea, los modelos de negocio, el perfil de Astro y el centro de control con sus tarjetas, todo dentro de la versión nueva. No empiezo sin tu OK.
