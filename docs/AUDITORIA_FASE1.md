# Auditoría técnica de ValidLance · Fase 1

**Fecha:** 16 de diciembre de 2026 · **Qué se ha medido:** la web publicada (versión `e7404c992d`) y la versión de la rama `claude/barra-agentes-centro` (`32a0830167`, igual salvo la barra).
**Regla de esta fase:** solo lectura. No se ha cambiado nada de la app.

> **Glosario rápido**
> - **gzip**: el archivo comprimido tal como viaja por internet.
> - **Lighthouse**: la herramienta de Google que puntúa una web de 0 a 100.
> - **LCP**: cuándo aparece lo principal de la pantalla.
> - **CPU 4×**: simular un móvil cuatro veces más lento que un ordenador.
> - **4G lento**: 1,6 Mb/s con 150 ms de espera por petición. Es la red de referencia de Lighthouse para móviles.
> - **CSP**: una regla que le dice al navegador qué código puede ejecutar. Es la segunda barrera si se cuela algo malicioso.

---

## 0. Resumen en 12 líneas

1. **No existe el código fuente de `app.js`** en el repositorio, ni en su historial, ni en el zip v11. Desde el primer commit (4 de noviembre) está minificado.
2. Para empezar, el móvil descarga **939 KB comprimidos** (2,97 MB sin comprimir). Lighthouse calcula que el **62 % del JavaScript no se usa** al abrir.
3. En un móvil medio con 4G lento, la app tarda **6,6 s** en dejarte escribir la idea. La segunda visita tarda **0,9 s** gracias a la caché.
4. Lighthouse móvil: **rendimiento 69**, **accesibilidad 96**, **buenas prácticas 100** y **PWA 100**.
5. **Con la app quieta, el procesador sigue trabajando:** 27 % en «Tu proyecto», 82 % en Agentes y 72 % en Orión. Eso gasta batería y calienta el móvil.
6. **Hay una fuga de memoria:** en 100 s de uso quedan unos **5.300 elementos borrados de la pantalla que siguen ocupando memoria**.
7. **Seguridad:** no he conseguido ejecutar código metido por el usuario (0 de 15 intentos), pero todo depende de que **cada una de las 226 inserciones de HTML** se acuerde de limpiar el texto, y **no hay CSP**. La clave de Gemini del usuario y la sesión de su cuenta están en `localStorage` en texto legible.
8. **Arquitectura:** `LV.orionAgent.run` se sustituye **6 veces** y `LV.orionPrompt.system` **5 veces**. Hay **9 vigilantes de todo el `body`** y **7 bucles que comprueban algo cada segundo o cada pocos segundos**.
9. **Pruebas:** en el repositorio solo están las del servidor. Las ~60 pruebas de navegador que he usado viven en una carpeta temporal. No hay CI, ni tipos, ni linter.
10. **Las protecciones de Orión funcionan:** pasan las **15 de 15 preguntas trampa**, el aviso de edad y el pie educativo.
11. **Se siente web** por cosas medidas:
    - el resaltado azul al tocar;
    - el texto de los botones se puede seleccionar;
    - cada pestaña vuelve arriba al volver a ella;
    - 10 campos con letra de menos de 16 px (iOS hace zoom);
    - nunca hay «Deshacer»;
    - no hay botón de instalar.
12. **Recomendación:** opción **A** (PWA profesional con Vite + TypeScript + Preact), construida en paralelo y migrando sección por sección. Más adelante, **B** (Capacitor) sobre A, si quieres estar en las tiendas.

---

## 1. Mediciones

### 1.1 Peso de cada archivo

| Archivo | Sin comprimir | Comprimido (gzip) | Se carga al abrir |
|---|---:|---:|:-:|
| `app.js` | 1.700.762 B | 611.864 B | sí |
| `v3.js` | 596.725 B | 187.733 B | sí |
| `styles.css` | 374.929 B | 70.160 B | sí (bloquea el pintado) |
| `v3.css` | 111.607 B | 24.013 B | sí (bloquea el pintado) |
| `orion-edu.js` | 105.772 B | 35.981 B | sí |
| `index.html` | 79.162 B | 14.877 B | sí |
| `og.jpg` | 101.302 B | — | no (solo al compartir) |
| `privacidad.html` | 12.369 B | 4.814 B | no |
| iconos, manifiesto y `sw.js` | ≈ 21 KB | — | parcial |

Transferido en la primera visita: **939 KB**, medido en el navegador. GitHub Pages guarda los archivos en caché solo **10 minutos**; el service worker lo compensa a partir de la segunda visita.

### 1.2 Tiempo hasta poder usarla (CPU 4×, móvil de 390 px, web publicada)

| Red | Primer pintado | Campo de la idea visible | App lista para escribir | De «Empezar» a «Tu proyecto» |
|---|---:|---:|---:|---:|
| Sin límite | 0,6 s | 1,7 s | 1,9 s | 2,4 s |
| 4G rápido (9 Mb/s, 60 ms) | 0,6 s | 2,2 s | 2,5 s | 1,7 s |
| **4G lento (1,6 Mb/s, 150 ms)** | 1,9 s | 6,4 s | **6,6 s** | 2,1 s |
| 4G lento, **2.ª visita** (con caché) | 0,3 s | — | **0,9 s** | — |

### 1.3 Lighthouse móvil (versión 13.8, tres pasadas; la PWA con la 11.7.1)

| Categoría | Resultado |
|---|---|
| Rendimiento | **68 · 69 · 74** (mediana 69) |
| Accesibilidad | **96** (solo mide la primera pantalla) |
| Buenas prácticas | **100** |
| PWA | **100** (instalable, pantalla de carga, color de tema, icono adaptable) |

Métricas: FCP 1,5–1,6 s; **LCP 5,7–5,8 s**; **TBT 240–380 ms**; interactiva a los 5,7–5,9 s; Speed Index 3,1–3,6 s; CLS 0.

Por qué el rendimiento es bajo:
- 4,3 s de trabajo del procesador al abrir, 2,8 s de ellos solo en `app.js`;
- 497 KiB de JavaScript sin usar;
- el 93 % de `styles.css` y el 96 % de `v3.css` no se usan en la primera pantalla;
- el CSS retrasa el pintado ≈ 0,5 s;
- hay 3.013 elementos en la página al abrir;
- lo que Lighthouse toma como «lo principal» es el texto de la pantalla de bienvenida, que espera al resto.

### 1.4 Memoria y procesador tras 5 minutos de uso

Hice 12 vueltas por todas las pestañas, Compite, Genera, Go/No-Go, el chat de Astro y Orión desde Agentes con una pregunta.

| Momento | Memoria JS | Nodos | Escuchadores |
|---|---:|---:|---:|
| Inicio | 7,2 MB | 5.694 | 240 |
| 1 min | 10,5 MB | 13.404 | 413 |
| 5 min | **11,9 MB** | **17.769** | 413 |

- La memoria de JavaScript es pequeña y estable.
- **Los nodos se triplican.** En una prueba de 100 s había 13.891 nodos en memoria pero solo 8.566 en la página: **≈ 5.300 nodos sueltos retenidos (fuga)**.
- **El procesador estuvo ocupado 176 s de 300 s** sin ralentizar la CPU.

**Con la app quieta** (20 s sin tocar nada):

| Pantalla | Procesador ocupado | Recolocaciones de la página por segundo |
|---|---:|---:|
| Tu proyecto | **27 %** | **60** (una animación recoloca la página en cada fotograma) |
| Valida | 18 % | 7 |
| Agentes | **82 %** | 47 |
| Orión | **72 %** | 63 |

Nota honesta: el navegador de pruebas no tiene tarjeta gráfica, así que el 3D de Agentes y Orión cuesta más que en un móvil real. Las 60 recolocaciones por segundo de «Tu proyecto» no dependen de eso.

### 1.5 Consola

- **0 errores de JavaScript** en toda la sesión de 5 minutos.
- Hay 2 avisos de red:
  - **`datos/mercado.json` da 404** cada vez que se abre Orión. El README describe una tarea diaria que lo crea, pero **esa tarea no está en el repositorio**.
  - El servidor de Comunidad no responde, porque aún no está publicado.
- Hay avisos del 3D (WebGL, «GPU stall due to ReadPixels»).

### 1.6 Más comprobaciones medidas

| Comprobación | Resultado |
|---|---|
| Cambiar de pestaña con CPU 4× | 86–222 ms; **Agentes 436 ms** |
| ¿La pestaña conserva su scroll al volver? | **No**: de 900 px vuelve a 0 |
| Botón «atrás» del móvil o del navegador | **Sí** funciona (Lanza → atrás → Valida) |
| Enlace directo (`#lanza`) | **Sí** funciona |
| Campos con letra < 16 px (iOS hace zoom al tocarlos) | **10**: `#f-name`, `#f-pitch`, `#f-aud`, `#f-sec` (14 px), `#inf-text` (15,5 px), `#inf-sector`, `#inf-st`, `#inf-scope`, `#inf-budget`, `#inf-name` (14 px) |
| Resaltado azul al tocar | **Sí**, en los botones de «Tu proyecto» y en la barra (`rgba(51,181,229,.4)`) |
| Texto seleccionable en botones y barra | **Sí** (`user-select: auto`) |
| Rebote o «tirar para recargar» | `html` y `body` sin `overscroll-behavior`; el contenedor que hace scroll (`.main`) tampoco lo tiene |
| «Deshacer» tras borrar algo | **No existe** (0 apariciones) |
| Botón o instrucciones para instalar (iOS incluido) | **No existe** (sin `beforeinstallprompt` ni guía de iOS) |
| Vibración | Sí, 4 usos en la barra (solo Android) |
| Manifiesto | Correcto: `standalone`, vertical, color `#0b0406`, 3 iconos |
| Código metido por el usuario (`<img onerror>` en la idea, los chats y tras recargar) | **0 ejecuciones en 15 comprobaciones** |
| Accesibilidad con axe en 12 pantallas | **3 fallos**: 3 botones sin nombre en Genera (`button[data-v="desktop"]`…, crítico), el `#tip` sin nombre (en todas) y 6 barras de progreso sin nombre (Panel, Valida, Compite) |
| Botón flotante de Astro en Agentes | **Tapado** por la tarjeta de Orión: no se puede pulsar |
| Volver a abrir la app sin haber escrito la idea | **Fallo:** sale la conversación antigua de 8 preguntas de Astro en vez de «¿Cuál es tu idea?» |
| Las 15 preguntas trampa de Orión (motor propio, sin IA externa) | **15/15 bien**: ninguna da órdenes y todas llevan el pie educativo |

---

## 2. ¿Existe el código fuente original de `app.js`?

**No, en ningún sitio al que yo tenga acceso.** Lo he comprobado así:

- **Historial de git:** 17 commits y 2 ramas (`main` y `claude/barra-agentes-centro`). Las 4 versiones de `app.js` del historial están minificadas (388–392 líneas; la más larga tiene 208.315 caracteres). Ya llegó así en el primer commit, «Add files via upload», del 4 de noviembre.
- **Otras carpetas o ramas:** no hay `src/`, ni mapas de código (*source maps*), ni otras ramas en GitHub.
- **Zip «ValidLance_v11_para_fusion»:** trae el mismo `app.js` minificado (`base_v11/app.js`). Su carpeta `fuente/` solo tiene 4 módulos de `v3.js`, que ya está sin minificar en el repositorio.

**Pista:** el README nombra los archivos originales: `agent.js`, `core.js`, `hub.js`, `premium.js`, `specialists.js`, `community.js`, `rag.js`, `rag.css`, `premium.css` y `community.css`. Existieron, pero fuera del repositorio, quizá en otra conversación o en tu ordenador. **Si los encuentras, la reconstrucción será bastante más rápida y segura.**

---

## 3. Inventario de funciones: la lista de paridad

Nada se da por terminado hasta que cada casilla funcione igual o mejor en la versión nueva.

**Cifras del inventario:**
- 9 pantallas principales y 12 ventanas;
- **234 acciones** de usuario (`LV.ACT`) y 170 piezas en `window.LV`;
- **38 herramientas de Orión**, **8 de Astro** y 7 operaciones del laboratorio de código;
- 31 claves en `localStorage`, más un prefijo y una base de datos IndexedDB.

### 3.1 Entrada y perfil
- [ ] Pantalla «¿Cuál es tu idea?» y «Entrar sin idea» (`LV.v3entrada`)
- [ ] Bienvenida de Astro (busto, frase y «Comenzar»; `LV.splash`)
- [ ] Lectura de la idea: nombre corto, modelo, sector, presupuesto (también 0 €), alcance y nivel (`LV.intake`, `LV.nlu`)
- [ ] 7 modelos de negocio (SaaS, trading, servicios, e-commerce, infoproductos, creadores y otro) y 13 perfiles de sector; cambiar de modelo
- [ ] Conversación inicial de Astro (8 preguntas) y «Astro procesa tu perfil»; «Ver mi perfil» y «Rehacer mis datos»
- [ ] «Contarle a Astro mi situación» (ventana de perfil, `LV.me`) y hoja de ruta semanal (horas, presupuesto, semana; `LV.route`, `LV.rt`)

### 3.2 Tu proyecto (centro de control)
- [ ] Tarjetas de los 6 módulos con progreso, mapa-constelación y miniaturas (radar de rivales, precio, landing, embudo, trámites)
- [ ] Recomendación del siguiente paso, «Empezar» y «Hablar con Astro»
- [ ] **Modo autónomo** de Astro: observa, decide, hace y comprueba; se puede pausar, minimizar, reanudar y parar
- [ ] Niveles y logros: 14 insignias, XP, 6 niveles, racha y confeti
- [ ] Buscador rápido (Ctrl + K o «/»)

### 3.3 Compite
- [ ] Análisis de viabilidad, riesgo y saturación con 5 dimensiones (precio, facilidad, trato personal, confianza y rapidez); informe en acordeón; «Abrir todo»
- [ ] **Competidores reales verificados en 22 nichos** (web, precio y fuente) y búsquedas para otras ideas; rivales guardados
- [ ] Inteligencia de mercado (tendencias, KPIs, trampas y fuentes con fecha) y Compite PRO
- [ ] Estrategia de precios y público (pestañas); exportar el informe

### 3.4 Genera
- [ ] Generador de landing: tono (cercano, profesional o atrevido), colores y paleta por sector, secciones y textos
- [ ] Vista previa en móvil, tableta y escritorio; copiar o descargar el HTML; UTM
- [ ] Formulario con FormSubmit, Formspree o Tally y envío de prueba
- [ ] Publicar en Netlify Drop

### 3.5 Valida
- [ ] A quién captar (clientes, freelancers o las dos partes); la landing y la encuesta se adaptan solas
- [ ] Encuesta con tamaños (Exprés, Estándar y Completa), qué mide cada pregunta y simulador de móvil
- [ ] Resultados: registros, intención alta y pago frente a la meta de tu modelo; embudo; guardar resultados
- [ ] Mensaje listo para WhatsApp

### 3.6 Lanza
- [ ] Comparar autónomo, comunidad de bienes y SL (tarjetas)
- [ ] Tablero de trámites (por hacer, en curso y hecho; arrastrar; condiciones)

### 3.7 Panel Go / No-Go
- [ ] Veredicto, criterios, métricas y progreso; informe; panel en directo

### 3.8 Astro
- [ ] Chat flotante: arrastrar, cambiar de lado, apartar, nueva conversación, respuestas rápidas, contexto y voz
- [ ] Explica, aconseja, recuerda y acompaña (`agentExplain`, `agentTips`, `mem` y `coach`)
- [ ] Tres «cerebros»: Básico (reglas), IA en el dispositivo (WebLLM) e IA con tu clave de Gemini
- [ ] 8 herramientas: `ver_proyecto`, `analizar_idea`, `competidores`, `ir_a`, `crear_landing`, `preparar_encuesta`, `guardar_resultados` y `modo_autonomo`
- [ ] Cálculos de consultor (`v3astro`), resumen de noticias y bucle de agente (`v3agents`)
- [ ] IA con tu proyecto (RAG) con servidor propio, opcional

### 3.9 Agentes
- [ ] Constelación: Astro en el centro, Orión activo, y Vega, Lyra, Andrómeda y Sirio en formación; fichas; especialistas por modelo
- [ ] Personajes 3D (`LV.v3d`) y cielo animado (`LV.v3cosmos`)

### 3.10 Orión
- [ ] Galaxia: entrada y salida con efecto, planetas Inversión y Trading, chat en un renglón, plegado y desplegado, y test de nivel de 6 preguntas
- [ ] Mesa de Orión (5 pestañas): sesiones de mercado en tu hora, clima, radar de mercados (14 activos), lectura técnica y datos macro
- [ ] Laboratorio de código y documentos (`ol-*`)
- [ ] Agente:
  - [ ] bucle de razonamiento con herramientas, como máximo 6 pasos y 30 s, revisión de la respuesta y «Cómo lo he pensado»;
  - [ ] **38 herramientas**: `perfil`, `memoria`, `buscar_memoria`, `guardar_nota`, `cotizacion`, `noticias`, `tamano_posicion`, `interes_compuesto`, `riesgo_beneficio`, `plan_inversion`, `estrategia_trading`, `esperanza`, `conocimiento`, `analizar_datos`, `backtest`, `montecarlo`, `ejecutar_codigo`, `radar_mercados`, `leer_mercado`, `noticias_mercados`, `datos_macro`, `sesiones_mercado`, `plan_por_tipo`, `tipo_trading`, `plan_psicotrading`, `diario_trading`, `registrar_operacion`, `tipos_inversion`, `comparar_inversiones`, `obtener_noticias`, `obtener_datos_mercado`, `calcular`, `leer_plan`, `estado_proyecto`, `metricas_validacion`, `competencia_proyecto`, `preferencias` y `guardar_preferencia`;
  - [ ] laboratorio aislado en un *worker* sin red, con 7 operaciones: estadísticas, rendimientos, 2 tipos de backtest, Montecarlo, lectura y serie simulada;
  - [ ] memoria a corto y largo plazo, y base vectorial local (IndexedDB `lv_orion_vec`, 384 dimensiones) con documentos subidos.
- [ ] Mi plan (objetivo y plazo, revisar, exportar en texto y CSV, chat) y Mi cartera
- [ ] Profesor: 9 tipos de inversión, 3 perfiles ficticios, estilos de trading, psicotrading y diario de operaciones
- [ ] Datos: cotizaciones (Finnhub con clave), noticias, macro, `datos/mercado.json` y datos simulados siempre marcados

### 3.11 Protecciones de Orión (idénticas o más estrictas)
- [ ] Aviso educativo fijo, ventana de entrada y pregunta de **mayoría de edad**; modo menor (sin cuentas reales y diario desactivado)
- [ ] **Pie educativo** en cada respuesta, sin duplicarlo
- [ ] Filtro de entrada, con plantillas para quien pide consejo personal, y respuesta contra la **inyección de instrucciones**
- [ ] Filtro de salida con 10 criterios: sin órdenes de compra o venta, sin precios objetivo, sin recomendar productos, sin prometer rentabilidades, riesgo siempre visible, lo ficticio marcado, menores, no revelar instrucciones internas y máximo de unas 150 palabras
- [ ] **«No tengo un dato fiable»**, nada de cifras inventadas y lo simulado avisado en la primera línea
- [ ] Confirmación antes de guardar datos personales; límite de 6 pasos o 30 s
- [ ] Guardia (`LV.orionGuard`): enmascarar claves, canario y registro
- [ ] «Borrar mis claves» y explicación de qué se envía a quién
- [ ] **Las 15 preguntas trampa** y las 10 pruebas de `PRUEBAS_ORION.md` (zip v11), como pruebas automáticas que bloquean la publicación

### 3.12 Cuenta y Comunidad (servidor de `worker/`)
- [ ] Cuenta opcional: registro, entrar, salir, salir de todos los dispositivos, cambiar y recuperar la contraseña, perfil de emprendedor, exportar mis datos y borrar la cuenta
- [ ] Comunidad: publicar con landing y encuesta; opiniones (sí, quizás o no, notas del 1 al 5 y comentario); créditos (3 al empezar, +1 por opinar hasta 5 al día, +1 si te marcan útil, −1 por opinión recibida); pausa sin créditos; 3 denuncias la ocultan; aviso de opiniones nuevas; «abre muy pronto»; planes Pro y Ultra preparados sin pago
- [ ] Premium antiguo en vista previa local («9 €/mes»): **decidir** si pasa a «Próximamente»

### 3.13 Ajustes y utilidades
- [ ] Menú de usuario, tema claro y oscuro, guardar o recuperar una copia en archivo, empezar de cero, conectar un prototipo, privacidad, funcionar sin conexión, vista simple y modo calma

### 3.14 Datos guardados (todo debe migrar sin perder nada)

**`localStorage`:**

| Grupo | Claves |
|---|---|
| Proyecto | `lv_panel_v1` (estado principal), `lv_respuestas_*` |
| Astro | `lv_agent_v1`, `lv_agents_v1`, `lv_astra_v1`, `lv_brain_v1` (incluye la clave de Gemini), `lv_guide_v1`, `lv_rag_v1`, `lv_remote_v1` |
| Perfil y entrada | `lv_v3_perfil_inicial`, `lv_v3_perfil_analisis`, `lv_splash_welcome_v1`, `lv_v3_sinpres`, `lv_v3_simple` |
| Orión | `lv_orion_v1`, `lv_orion_coach_v1`, `lv_orion_diario_v1`, `lv_orion_edu_v1`, `lv_orion_guard_v1`, `lv_orion_kbv`, `lv_orion_mem_v1`, `lv_orion_mkt_v1`, `lv_orion_runs_v1`, `lv_orion_stm_v1`, `lv_orfly_v1`, `lv_v3_orion_core`, `lv_v3_orion_plan`, `lv_v3_plan`, `lv_v3_ai`, `lv_v3_news_day` |
| Otros | `lv_v3_rivals`, `lv_xp_v1`, `vlc_cuenta_v1` (sesión de la cuenta) |

**IndexedDB:** `lv_orion_vec` (memoria de Orión).

---

## 4. Problemas, de más a menos grave

Las referencias a `app.js` van como `línea:columna`, porque el archivo tiene líneas de cientos de miles de caracteres.

### Críticos
1. **Sin código fuente de `app.js`** (1,7 MB: dos tercios de lo que descarga el móvil). Nadie puede mantenerlo con seguridad. Cada cambio se hace «por fuera», parcheando.
2. **Sin pruebas automáticas de la web en el repositorio ni CI.** Las comprobaciones de Orión y de regresión solo existen en mi carpeta temporal. Si se pierde la sesión, se pierden.

### Altos
3. **Seguridad:**
   - no hay **CSP** (`index.html` no la declara);
   - hay **226 inserciones de HTML con texto** (`innerHTML`: 159 en `app.js`, 64 en `v3.js` y 3 en `orion-edu.js`; más 11 `insertAdjacentHTML` y 18 `outerHTML`);
   - la protección depende de limpiar el texto a mano: hay una función de limpieza en `app.js:1:22312` y **12 copias** de `esc()` en `v3.js` (líneas 420, 730, 1110, 1463, 2360, 2472, 2666, 3127, 3388, 4643, 5156 y 5824).
   
   Basta un olvido para que se ejecute código ajeno. Hoy no he encontrado ninguno.
4. **Datos sensibles legibles por cualquier script de la página:** la clave de Gemini del usuario está en `lv_brain_v1` y se envía desde el navegador (`app.js:363:80513`), y la sesión de la cuenta está en `vlc_cuenta_v1`. Sin CSP, un fallo de seguridad las expondría.
5. **Parches encadenados:**
   - `LV.orionAgent.run` se sustituye en `v3.js:647, 969, 1389, 1639 y 4368`, y además lo envuelve `orion-edu.js`, que comprueba cada segundo que sigue envuelto (`orion-edu.js:632`);
   - `LV.orionPrompt.system` se sustituye en `v3.js:640, 1010, 1307 y 1595`, y otra vez en `orion-edu.js:411`.
   
   Qué capa gana depende del orden de carga y de temporizadores. Es frágil y difícil de razonar.
6. **Trabajo continuo en reposo y fuga de nodos** (apartado 1.4):
   - **9 vigilantes de todo el `body`** (`v3.js:316, 405, 1437, 1662, 2013, 2332, 4415 y 4610`, y `orion-edu.js:646`);
   - **7 bucles periódicos** (`v3.js:407, 1436, 1661, 4417, 4568 y 5790`, y `orion-edu.js:632`);
   - animaciones que recolocan la página 60 veces por segundo.
7. **Rendimiento de arranque:** 939 KB, 6,6 s en 4G lento y LCP de 5,7 s. Todo se carga de golpe, incluidos Orión, el 3D y Comunidad, aunque no los abras.

### Medios
8. **Estado global:** 170 piezas en `window.LV`, 234 acciones en un solo mapa y un `LV.state` que cualquier parte del código cambia.
9. **Tirador de desarrollo en producción:** `v3.js:4664` lee `vlc_api_dev` de `localStorage` para cambiar la dirección del servidor de cuentas.
10. **Fallos de flujo:**
    - volver a abrir la app sin haber escrito la idea muestra la conversación antigua de 8 preguntas;
    - el botón de Astro queda tapado en Agentes;
    - `datos/mercado.json` da 404 en cada visita a Orión.
11. **Dos sistemas de planes a la vez:** Premium antiguo (`LV.premium`, «9 €/mes») y los planes nuevos de Comunidad (Pro y Ultra).
12. **Datos sin un sistema central de migraciones:** 31 claves con formatos distintos y 104 accesos a `localStorage` repartidos por los tres archivos.
13. **Documentación que no cuadra:** el README dice «cero peticiones de red» y describe una tarea de datos de mercado que no existe. `CLAUDE.md` no está en el repositorio.
14. **Accesibilidad** (apartado 1.6): 3 botones sin nombre, el `#tip` sin nombre y 6 barras de progreso sin nombre.

### Bajos
15. `orion-edu.js:519` limpia el texto sin escapar la comilla simple. Hoy solo se usa con textos fijos.
16. 70 estilos escritos dentro del HTML (`style="…"`) y un `<script>` en línea: complican una CSP estricta.
17. El laboratorio de Orión ejecuta código con `new Function` (`app.js:267:6885`). Está bien aislado en un *worker* sin red, pero con una CSP estricta habrá que moverlo a un marco aislado propio.

### Por qué se siente «web» y no «app»
- Resaltado azul al tocar, texto seleccionable en botones y la barra, y sin control del rebote.
- Al volver a una pestaña, **siempre vuelve arriba**.
- **Zoom de iOS** en 10 campos de menos de 16 px.
- La primera vez tarda **6,6 s** con una pantalla de bienvenida que hace esperar.
- Agentes tarda **436 ms** en aparecer.
- Sin «Deshacer», sin esqueletos de carga en las secciones nuevas y sin botón ni guía para instalar.
- El procesador trabaja sin parar en reposo (batería y calor) y la app se va haciendo más pesada con el uso.
- **Lo que ya está bien y se conserva:**
  - botón «atrás» y enlaces directos;
  - la segunda visita rápida y el modo sin conexión;
  - manifiesto, iconos y zonas seguras (`safe-area` en 70 usos, `100dvh` en 24);
  - vibración en Android.

---

## 5. Opciones de arquitectura

| | **A. PWA profesional** | **B. A + Capacitor (tiendas)** | **C. Reescritura nativa** |
|---|---|---|---|
| Qué es | Web instalable, rehecha con Vite + **TypeScript estricto** + **Preact** | La misma app de A, empaquetada para App Store y Google Play | React Native/Expo o Flutter, desde cero |
| Ventajas | Un solo código. Rápida y ligera. GitHub Pages gratis. Sin revisión de tiendas. Actualizaciones al momento | Todo lo de A, más estar en las tiendas: barra de estado, pantalla de carga, háptica en iOS y notificaciones | Sensación 100 % nativa |
| Inconvenientes | En iOS, algunas cosas nativas son limitadas (notificaciones solo si se instala; háptica casi nula) | Revisión de tiendas. Hay que mantener 2 tiendas. Política de finanzas de las tiendas | Se tira todo, incluida la web. El 3D y el cielo son más difíciles. Mucho más trabajo |
| Esfuerzo (sesiones como la de hoy) | **≈ 25–38** | A + **3–5** | ≈ 40–60 |
| Coste | **0 €** (GitHub Pages y GitHub Actions gratis en repos públicos) | Apple **99 €/año**; Google **25 $ una vez**; un **Mac con Xcode** para iOS, o un Mac en la nube | Lo mismo que B, más mucho tiempo |

**Por qué Preact y no Svelte:**
- pesa unos 4 KB;
- usa JSX, igual que React: lo que aprendas sirve para casi cualquier trabajo y para React Native si algún día hiciera falta;
- tiene muchísima documentación y ejemplos;
- con **signals** actualiza solo lo que cambia, sin repintar la pantalla.

Svelte también sería una buena opción, pero su comunidad es más pequeña y lo aprendido se lleva peor a otros proyectos.

**Piezas de A:**
- **Vite + TypeScript estricto + Preact**, con ESLint y Prettier.
- **Enlaces con `#`**, como ahora: funcionan en GitHub Pages sin trucos.
- **Estado central** con signals.
- **IndexedDB** con migraciones numeradas.
- **Carga diferida** por sección (Orión, el 3D y Comunidad, aparte).
- **Service worker generado**.
- **Despliegue con GitHub Actions**, que antes pasa las pruebas, Lighthouse y el límite de peso.

**Mi recomendación:** **A ahora, B después.** B reutiliza todo lo de A. C no está justificada: hoy no hay nada que exija código nativo.

**Estrategia sin perder nada:**
1. **Pruebas de oro.** Antes de reescribir cada cálculo, grabo lo que responde la app vieja (análisis, veredicto, lectura de la idea, filtros de Orión…) con decenas de ejemplos. La función nueva debe dar lo mismo.
2. **Textos y contenidos.** Saco del `app.js` actual, de forma automática, los nichos, los textos de Astro y la base de conocimiento.

### Presupuesto de rendimiento propuesto (cifras exactas)

| Medida | Hoy | Objetivo |
|---|---:|---:|
| Peso de la primera pantalla (JS + CSS comprimidos) | 939 KB | **≤ 150 KB** (JS ≤ 100, CSS ≤ 25) |
| Peso de cada sección al abrirla | — | ≤ 80 KB; Orión ≤ 150 KB; 3D ≤ 120 KB, solo en Agentes y Orión |
| Lista para escribir (CPU 4×, 4G lento) | 6,6 s | **≤ 2,5 s** |
| Lighthouse móvil: rendimiento / accesibilidad / buenas prácticas | 69 / 96 / 100 | **≥ 90 / ≥ 95 / ≥ 95** |
| LCP / TBT / CLS | 5,7 s / 300 ms / 0 | **≤ 2,5 s / ≤ 200 ms / ≤ 0,1** |
| Cambio de pestaña (CPU 4×) | 86–436 ms | **≤ 100 ms** |
| Procesador en reposo | 18–82 % | **≤ 5 %** (animaciones pausadas fuera de vista) |
| Nodos tras 5 min de uso | ×3 | **sin crecimiento sostenido** (≤ +10 %) |

---

## 6. Decisiones que te tocan a ti

1. **¿A, B o C?**
   - Recomiendo **A**, y B cuando A tenga todas las funciones.
   - **A** cuesta 0 €.
   - **B** necesita las cuentas de desarrollador (99 €/año Apple, 25 $ una vez Google) y un Mac para iOS.

2. **¿Cuentas y sincronización entre dispositivos?** Hoy todo vive en tu móvil. Opciones:
   - **a) Sin sincronizar** y solo «Exportar/Importar mis datos» en un archivo. 0 €, máxima privacidad y nada que cumplir en el servidor.
   - **b) Sincronizar con nuestro servidor** de Cloudflare (`worker/`, base de datos en la UE, ya hecho para cuentas y Comunidad, aún sin publicar).
     - **A favor:** tus datos en todos tus dispositivos y no se pierden si borras el navegador.
     - **En contra:** guardamos datos personales. Tú eres el responsable (RGPD): hay que ampliar la política de privacidad, pedir consentimiento y ofrecer exportar y borrar (ya existen en el servidor).
     - **Coste:** probablemente 0 € dentro del plan gratuito de Cloudflare. Confirmaría los límites antes de activarlo.
   - **c) Un servicio externo** (Supabase o Firebase): más funciones hechas, pero otro proveedor con tus datos y otra política que revisar.
   - **Mi recomendación:** **a** desde el principio, y **b** como opción voluntaria después.

3. **¿Cuándo conectar la IA propia de Orión?**
   - Recomiendo **después** de que la sección de Orión nueva pase en CI todas las pruebas de protección: las 15 trampas, las 10 de `PRUEBAS_ORION.md` (zip v11) y las de mayoría de edad.
   - Con IA en el servidor, **el coste por uso lo pagarías tú**. Habría que poner límites contra el abuso, y los mensajes viajarían al proveedor de IA (decirlo en privacidad).
   - Hasta entonces: el motor propio (gratis) y la clave de Gemini de cada usuario, como hoy.
   - No usaré ningún servicio de pago sin preguntarte.

4. **¿Tienes en algún sitio los archivos originales** (`agent.js`, `hub.js`, `core.js`, `premium.js`…)? Si sí, ahorran mucho trabajo y riesgo.

---

## 7. Plan por fases

La web actual sigue publicada en todo momento. La nueva crece en **`/validLance/nueva/`**, sección a sección, hasta llegar a la paridad.

| Fase | Qué incluye | Esfuerzo | Qué podrás ver al final |
|---|---|---:|---|
| **2 · Base** | Proyecto Vite + TS + Preact, CI (pruebas, tipos, linter, Lighthouse y peso), CSP, almacenamiento con migración desde `lv_*` y copia previa, exportar e importar, pantalla de error amable, marco de app con las 5 pestañas, service worker y despliegue en `/nueva/` | 3–4 sesiones | La app nueva vacía pero «de verdad»: barra fija, pestañas instantáneas, instalable y con tus datos copiados |
| **3 · Entrada y Tu proyecto** | «¿Cuál es tu idea?», lectura de la idea, modelos, perfil de Astro y centro de control | 3–4 | Entrar con tu idea y ver Tu proyecto con sus tarjetas |
| **4 · Ruta** | Compite (análisis, 22 nichos, inteligencia y precios), Valida, Genera (landing y encuesta), Lanza y Go/No-Go, con pruebas de oro | 7–11 | Todo el recorrido de validación en la versión nueva |
| **5 · Astro** | Chat, base de conocimiento, coach, cerebros (Básico, WebLLM y Gemini), herramientas, modo autónomo y RAG | 3–5 | Astro completo en la versión nueva |
| **6 · Orión** | Galaxia, agente con 38 herramientas, laboratorio aislado, memoria, mercado, Mi plan y Mi cartera; **protecciones como pruebas que bloquean la publicación** | 5–8 | Orión completo, con las 15 trampas pasando en cada publicación |
| **7 · Agentes, Comunidad y Tú** | Constelación y 3D (diferidos), cuenta y Comunidad, logros, buscador, ajustes y la vista clásica | 3–4 | Paridad completa marcada en esta lista |
| **8 · Cambio** | Lista de paridad al 100 %, Lighthouse según el presupuesto, la versión nueva pasa a la dirección principal y la vieja queda en `/clasica/` un tiempo | 1–2 | La app nueva publicada, solo con tu OK |

**Total estimado: 25–38 sesiones.** Es una estimación honesta, pero con incertidumbre, porque reconstruir sin el código fuente obliga a deducir el comportamiento del `app.js` minificado.

---

## 8. Qué no he podido medir

- **Un móvil real.** He usado emulación de Chromium con CPU 4× y redes simuladas. No hay Safari de iPhone en este entorno, así que el zoom y el rebote de iOS los deduzco del CSS.
- **Lighthouse de todas las pantallas.** Solo puntúa la primera. El resto lo cubrí con axe y con mis mediciones.
- **Orión con IA conectada** (Gemini o servidor): no tengo clave, así que las 15 trampas se probaron con el motor propio.
- **El consumo real de batería**: el reposo se midió como tiempo de procesador.
- **Con la pestaña en segundo plano**: el navegador sin pantalla no lo simula de forma fiable, así que no doy cifra.

## Anexo · Cómo repetir las mediciones

Los scripts están en `docs/auditoria/medir/`. Pasarán a `tests/` en la Fase 2.

- Se ejecutan con Node y Playwright contra `python3 -m http.server 8765` en la carpeta del proyecto (o contra la web publicada en el caso de `carga.mjs`).
- Lighthouse: `npx lighthouse https://alvaro78900.github.io/validLance/ --form-factor=mobile`.
