# Nueva organización y motor visual

Estado: **pasos 1 y 2 hechos** (falta medir los fps en un móvil real). Las recomendaciones de la sección 7 están aceptadas. Cambio pedido después por el
propietario: **Agentes va en el centro de la barra**, con Astro y Orión dentro. Dos encargos en uno:

- **A · Organizar la interfaz** (manda en estructura y navegación).
- **B · Movimiento y visualización** (manda en aspecto; no cambia contenidos ni funciones).

## 1. Mapa de pantallas

```
PRIMERA VEZ (una sola vez, sin barra)
  Inicio ─ «Empezar» ─► Análisis de perfil ─► Astro procesa tu perfil ─► Tu proyecto
         └ «Continuar mi proyecto» ─► Tu proyecto

BARRA:   Tu proyecto  ·  Ruta  ·  AGENTES  ·  Comunidad  ·  Tú

Ruta ──────── Compite ─── Público · Precio
              │           └ Análisis completo ─► 9 apartados
              ├ Valida      (a quién preguntar, entrevistas, resultados)
              ├ Decisión    (Go / No-Go)
              ├ Genera      (landing · encuesta)
              └ Lanza       (forma jurídica, trámites)

Agentes ───── Astro: una conversación · modo autónomo
              ├ Orión: galaxia (Inversión · Trading) · Mi plan (y Mi cartera)
              │        Mesa · Laboratorio · Diario · Memoria
              └ Vega, Lyra, Andrómeda y Sirio: no salen hasta que estén diseñados

Tu proyecto ─ Validación · Competencia · Información
              Organización y estrategia ─ Por dónde empezar · Diferénciate · Tareas
              │                           Marketing · Plan a tu medida
              ├ Tu siguiente paso (un botón)
              └ Chat con Astro (la misma conversación)

Comunidad ─── publicar · opinar · créditos

Tú ────────── Mi perfil · Editar proyecto · Informe · Premium
              Privacidad · Ajustes · Borrar datos
```

## 2. Toques desde la barra (máximo 3)

| Herramienta                                       | Camino                                             | Toques |
| ------------------------------------------------- | -------------------------------------------------- | -----: |
| Compite, Valida, Decisión, Genera, Lanza          | Ruta → tarjeta                                     |      2 |
| Un apartado de Compite (Precio, Estrategia…)      | Tu proyecto → Competencia → apartado               |      3 |
| Landing o encuesta                                | Ruta → Genera → una de las dos                     |      3 |
| Tareas, Marketing, Diferénciate, Plan a tu medida | Tu proyecto → Organización y estrategia → apartado |      3 |
| Habilidades                                       | Tu proyecto → Información                          |      2 |
| Hablar con Astro                                  | Agentes → Astro, o escribir abajo en Tu proyecto   |      2 |
| Mi plan, Mi cartera, Mesa, Laboratorio, Diario    | Agentes → Orión → una (todas a la vista)           |      3 |
| Comunidad                                         | Comunidad                                          |      1 |
| Informe, perfil, ajustes                          | Tú → fila                                          |      2 |

Por Ruta → Compite → Ver análisis completo → apartado son 4. Por eso el panel Competencia de Tu proyecto
enlaza directo a los 9.

## 3. Tabla de reubicación

«Nueva» = ya está en `app/`. «Clásica» = hoy solo existe en la versión publicada; hasta que se pase, la
nueva la abre con un enlace. La columna «Paso» es el orden de trabajo de la sección 6.

### 3.1 Entrada y perfil

| Qué                                                                                             | Hoy                        | Quedará en                                                                   | Paso |
| ----------------------------------------------------------------------------------------------- | -------------------------- | ---------------------------------------------------------------------------- | ---: |
| «¿Cuál es tu idea?» y «Entrar sin idea»                                                         | Nueva: Tu proyecto         | Primera vez (una pregunta más, se puede saltar) y Tú → Editar proyecto       |    3 |
| Bienvenida de Astro (busto, frase, «Comenzar»)                                                  | Clásica                    | Inicio: la V, la frase y dos botones                                         |    3 |
| Conversación inicial (8 preguntas)                                                              | Clásica                    | Análisis de perfil                                                           |    3 |
| «Astro procesa tu perfil»                                                                       | Clásica                    | Igual, tras el análisis                                                      |    3 |
| «Ver mi perfil» y «Rehacer mis datos»                                                           | Clásica                    | Tú → Mi perfil                                                               |    7 |
| «Contarle a Astro mi situación» (nombre, situación, recursos, meta, horas, cuándo, presupuesto) | Nueva: hoja en Tu proyecto | Tú → Mi perfil. Lo que no se pregunta al entrar se completa ahí, sin repetir |    3 |
| Lectura de la idea («Lo que he entendido»)                                                      | Nueva: Tu proyecto         | Tú → Editar proyecto                                                         |    1 |
| Modelo de negocio (7) y cambiarlo; 13 sectores                                                  | Nueva: Tu proyecto         | Se ve arriba en Tu proyecto; se cambia en Tú → Editar proyecto               |    1 |

### 3.2 Tu proyecto

| Qué                                        | Hoy     | Quedará en                                                                      | Paso |
| ------------------------------------------ | ------- | ------------------------------------------------------------------------------- | ---: |
| Saludo y siguiente paso recomendado        | Nueva   | Línea «Tu siguiente paso» con un botón                                          |    1 |
| 6 tarjetas de módulos con progreso         | Nueva   | Ruta (5 tarjetas); «Precios y target» pasa a Compite, que ya lo contiene        |    1 |
| Mapa-constelación y miniaturas             | Clásica | El universo de datos del centro                                                 |    3 |
| Hoja de ruta semanal                       | Nueva   | Organización → Tareas. Cambia de nombre para no confundirse con la pestaña Ruta |    5 |
| Resumen de competencia y próxima jugada    | Nueva   | Panel Competencia                                                               |    1 |
| Tarjeta «Tus datos, en tu dispositivo»     | Nueva   | Tú → Privacidad                                                                 |    1 |
| Aviso de versión nueva e instalar la app   | Nueva   | Tú → Ajustes                                                                    |    1 |
| Aviso de datos dañados                     | Nueva   | Se queda en Tu proyecto                                                         |    1 |
| Modo autónomo de Astro                     | Clásica | Pestaña Astro. Pedirá confirmación antes de guardar cada cosa                   |    7 |
| Niveles, 14 insignias, XP, racha y confeti | Clásica | Tú → Mi perfil → Logros                                                         |    7 |
| Buscador rápido (Ctrl + K o «/»)           | Clásica | Lupa en la cabecera; mismo atajo                                                |    7 |

### 3.3 Compite

| Qué                                                            | Hoy                                                   | Quedará en                       |                   Paso |
| -------------------------------------------------------------- | ----------------------------------------------------- | -------------------------------- | ---------------------: |
| Entrada con la animación y «Análisis de competencia»           | Nueva: Valida → Competencia                           | Ruta → Compite                   | 1 (sitio), 4 (aspecto) |
| Estrellas Público y Precio                                     | Nueva                                                 | Igual: izquierda y derecha       |                      4 |
| 9 apartados                                                    | Nueva: 4 terminados y 5 con las herramientas de antes | Igual, con Esenciales y Avanzado |                      4 |
| Viabilidad, riesgo, saturación y 5 dimensiones                 | Nueva                                                 | Compite → Estrategia y Mercado   |                      4 |
| Competidores reales (22 nichos), búsquedas y rivales guardados | Nueva                                                 | Compite → Competidores           |                      4 |
| Tendencias, cifras, trampas y fuentes                          | Nueva                                                 | Compite → Mercado                |                      4 |
| Herramientas «De la versión anterior»                          | Nueva: plegadas                                       | Siguen plegadas en su apartado   |                      4 |
| Copiar y descargar el informe                                  | Nueva                                                 | Compite y Tú → Exportar informe  |                  4 y 7 |

### 3.4 Valida, Decisión, Genera y Lanza

| Qué                                                         | Hoy              | Quedará en                                                       | Paso |
| ----------------------------------------------------------- | ---------------- | ---------------------------------------------------------------- | ---: |
| A quién captar (clientes, freelancers o ambos)              | Clásica: Valida  | Valida; Genera usa la misma respuesta                            |    6 |
| Encuesta: 3 tamaños, qué mide cada pregunta y simulador     | Clásica: Valida  | Genera → Encuesta (Valida enlaza)                                |    6 |
| Entrevistas                                                 | Clásica: Valida  | Valida                                                           |    6 |
| Resultados frente a la meta, embudo y guardar               | Clásica: Valida  | Valida → resumen en el panel Validación                          |    6 |
| Mensaje para WhatsApp                                       | Clásica: Valida  | Valida → Compartir                                               |    6 |
| Veredicto, criterios, métricas, informe y panel en directo  | Clásica: Panel   | Ruta → Decisión. Un solo nombre: ni «Panel» ni «Go/No-Go» aparte |    6 |
| Landing: tono, colores, secciones y textos                  | Clásica: Genera  | Genera → Landing                                                 |    6 |
| Vista en móvil, tableta y ordenador; copiar, descargar, UTM | Clásica: Genera  | Genera → Landing                                                 |    6 |
| Formulario (FormSubmit, Formspree, Tally) y envío de prueba | Clásica: Genera  | Genera → Landing → Recibir respuestas                            |    6 |
| Publicar en Netlify Drop                                    | Clásica: Genera  | Genera → Landing → Publicar                                      |    6 |
| Conectar un prototipo                                       | Clásica: ventana | Genera → Landing                                                 |    6 |
| Autónomo, comunidad de bienes y SL                          | Clásica: Lanza   | Lanza → Forma jurídica                                           |    6 |
| Tablero de trámites                                         | Clásica: Lanza   | Lanza → Trámites; los pendientes salen también en Tareas         |    6 |

### 3.5 Astro

| Qué                                                          | Hoy               | Quedará en                                                                                        | Paso |
| ------------------------------------------------------------ | ----------------- | ------------------------------------------------------------------------------------------------- | ---: |
| Chat, respuestas rápidas, contexto, voz y nueva conversación | Clásica: flotante | Agentes → Astro y abajo en Tu proyecto: la misma conversación                                     |    7 |
| Mover o apartar el botón flotante                            | Clásica           | Deja de hacer falta: Astro tiene sitio fijo. En los demás apartados, un botón «Preguntar a Astro» |    7 |
| Respuestas de Astro dentro de Compite                        | Nueva             | Pasan a esa conversación única                                                                    |    7 |
| Explica, aconseja, recuerda y acompaña                       | Clásica           | Astro                                                                                             |    7 |
| 8 herramientas y cálculos de consultor                       | Clásica           | Astro, con confirmación antes de guardar                                                          |    7 |
| Resumen de noticias                                          | Clásica           | Astro                                                                                             |    7 |
| Básico, IA en el dispositivo e IA con clave propia           | Clásica           | Tú → Ajustes → Cerebro de Astro                                                                   |    7 |
| IA con tu proyecto (servidor propio)                         | Clásica: ventana  | Tú → Ajustes → Cerebro de Astro                                                                   |    7 |
| Constelación y fichas de agentes                             | Nueva: Agentes    | Agentes, el centro de la barra                                                                    |    1 |
| Personajes 3D y cielo animado                                | Clásica           | Los sustituye el motor nuevo; se enseña antes de retirar nada                                     |    7 |

### 3.6 Orión (contenido y protecciones intactos)

| Qué                                                                                                                                                                                | Hoy     | Quedará en                                                             | Paso |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- | ---------------------------------------------------------------------- | ---: |
| Galaxia, planetas Inversión y Trading, chat y test de nivel                                                                                                                        | Clásica | Agentes → Orión                                                        |    7 |
| Mi plan (revisar, exportar en texto y CSV, chat) y Mi cartera                                                                                                                      | Clásica | Orión → Mi plan                                                        |    7 |
| Mesa: sesiones, clima, radar, lectura técnica y macro                                                                                                                              | Clásica | Orión → Más herramientas → Mesa                                        |    7 |
| Laboratorio de código y documentos                                                                                                                                                 | Clásica | Orión → Más herramientas → Laboratorio                                 |    7 |
| 38 herramientas del agente, memoria y documentos subidos                                                                                                                           | Clásica | Orión, sin cambios                                                     |    7 |
| 9 tipos de inversión, 3 perfiles ficticios, estilos, psicotrading y diario                                                                                                         | Clásica | Orión → Inversión, Trading y Diario                                    |    7 |
| Cotizaciones, noticias, macro y datos simulados marcados                                                                                                                           | Clásica | Orión, sin cambios                                                     |    7 |
| **Todas las protecciones**: aviso, mayoría de edad, modo menor, pie, filtros, «No tengo un dato fiable», confirmación, 6 pasos / 30 s, guardia, borrar claves, 15 preguntas trampa | Clásica | Idénticas. Sus pruebas tienen que pasar antes de dar el paso por bueno |    7 |

### 3.7 Tú

| Qué                                                              | Hoy                                    | Quedará en                                         |                  Paso |
| ---------------------------------------------------------------- | -------------------------------------- | -------------------------------------------------- | --------------------: |
| Cuenta: registro, entrar, salir, contraseña, exportar y borrar   | Clásica: menú                          | Tú → Cuenta (opcional)                             |                     7 |
| Comunidad: publicar, opinar, créditos, pausa, denuncias y avisos | Nueva: pestaña con enlace a la clásica | Pestaña Comunidad                                  | 1 (sitio), 7 (dentro) |
| Premium, Pro y Ultra                                             | Clásica                                | Tú → Premium: vista previa, sin cobros             |                     7 |
| Exportar, importar y copias de seguridad                         | Nueva: Ajustes                         | Tú → Ajustes                                       |                     1 |
| Borrar ajustes; empezar de cero                                  | Nueva / Clásica                        | Tú → Borrar datos, con confirmación y copia previa |                 1 y 7 |
| Instalar, vibración, registro de errores y versión               | Nueva: Ajustes                         | Tú → Ajustes                                       |                     1 |
| Enlace a la versión clásica                                      | Nueva                                  | Tú → Ajustes, mientras exista                      |                     1 |
| Vista simple y modo calma                                        | Clásica                                | Tú → Ajustes → Movimiento y calidad                |                     7 |
| Tema claro y oscuro                                              | Clásica                                | **No encaja con la paleta: pregunta 4**            |                     – |
| Privacidad y uso sin conexión                                    | Las dos                                | Tú → Privacidad                                    |                     1 |

### 3.8 Datos guardados

Ninguno cambia de sitio ni de formato. Cambia dónde se ven.

| Datos                                                                | Clave                                                                                                         | Se verán en            |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ---------------------- |
| Proyecto: idea, modelo, perfil, ruta, Compite, Valida, Genera, Lanza | `lv_panel_v1`                                                                                                 | Tu proyecto y Ruta     |
| Rivales guardados                                                    | `lv_v3_rivals`                                                                                                | Compite                |
| Respuestas del perfil inicial y su análisis                          | `lv_v3_perfil_inicial`, `lv_v3_perfil_analisis`                                                               | Tú → Mi perfil         |
| Bienvenida, sin presupuesto y vista simple                           | `lv_splash_welcome_v1`, `lv_v3_sinpres`, `lv_v3_simple`                                                       | Se respetan            |
| Astro                                                                | `lv_agent_v1`, `lv_agents_v1`, `lv_astra_v1`, `lv_brain_v1`, `lv_guide_v1`, `lv_rag_v1`, `lv_remote_v1`       | Astro                  |
| Orión y su plan (17 claves)                                          | `lv_orion_*`, `lv_orfly_v1`, `lv_v3_orion_*`, `lv_v3_plan`, `lv_v3_ai`, `lv_v3_news_day`, base `lv_orion_vec` | Orión                  |
| Logros                                                               | `lv_xp_v1`                                                                                                    | Tú → Logros            |
| Cuenta                                                               | `vlc_cuenta_v1`                                                                                               | Tú → Cuenta            |
| Respuestas de una landing                                            | `lv_respuestas_*`                                                                                             | Ver «Límites», punto 1 |
| Ajustes y copias de la versión nueva                                 | IndexedDB de la nueva                                                                                         | Tú → Ajustes           |

Datos nuevos (tareas por días, marketing propio y avance de habilidades): en apartados nuevos, sin tocar los
que hay. **Por comprobar antes de escribir el primero:** que la clásica no los borre al guardar.

Las direcciones de hoy (`#/valida/compite`, `#/valida/precio`, `#/agentes`, `#/comunidad`…) seguirán
funcionando: llevarán solas a su sitio nuevo.

## 4. Motor visual

### 4.1 Técnica y peso medido

Medido aquí, empaquetado y comprimido (gzip), solo con las piezas que harían falta:

| Opción                       |                        Peso | A favor                                                           | En contra                                                                             |
| ---------------------------- | --------------------------: | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Three.js 0.188               | 132,5 KB (136,4 con brillo) | La más conocida                                                   | Supera el máximo de 80 KB por pieza y pesa más que toda la primera pantalla (83,6 KB) |
| **OGL 1.0.11 (recomendada)** |                 **14,9 KB** | Resuelve cámara, cálculos y pantallas intermedias; licencia libre | Proyecto pequeño, sin versión nueva desde enero de 2025                               |
| WebGL directo                |            0 KB de librería | Control total; la espiral actual ya es así (5 KB)                 | Más código delicado que mantener                                                      |

Con OGL, el objetivo era **45 KB como máximo para todo el motor** (librería, formas y luces). Medido en el paso 2:
24,5 KB; con el agujero negro vivo y la red de Tu proyecto, **30,9 KB**. Va dentro del proyecto, sin CDN, y se descarga después de la interfaz.

### 4.2 Cómo encaja en el código

- Un solo lienzo fijo detrás de la app, en `App.tsx`. No se destruye al cambiar de pestaña.
- Carpeta `app/src/engine/`: bucle y niveles, formas, cámara, luz, red de puntos y etiquetas.
- Cada pantalla solo dice «quiero esta forma, con estos datos». El motor lleva las partículas de donde estén a la
  forma nueva, aunque el cambio anterior no haya terminado.
- La red de Tu proyecto sale de una función con pruebas que lee los datos guardados. Si no hay datos, no hay puntos.
- Los textos y botones son HTML normal por encima: se leen, se tocan y los entiende un lector de pantalla.
- La espiral actual de Compite se queda hasta que el motor la sustituya, y se enseña antes de retirarla.

### 4.3 Niveles de calidad (cifras de partida, se ajustan con el móvil real)

| Nivel  | Partículas | Nitidez    | Brillo                                        |
| ------ | ---------: | ---------- | --------------------------------------------- |
| Alto   |     40.000 | hasta 2×   | completo, con rayos y niebla                  |
| Medio  |     18.000 | hasta 1,5× | a media resolución                            |
| Ligero |      6.000 | 1×         | dibujado en cada punto, sin pasada extra      |
| Fijo   |          0 | –          | imagen bonita quieta, con todas las funciones |

- Empieza por una estimación del aparato y mide. Si va por debajo de lo previsto un segundo seguido, baja solo.
- Sin tocar 10 segundos, reduce el ritmo. Fuera de pantalla, se para.
- Se puede elegir a mano en Tú → Ajustes → Movimiento y calidad.
- Tocar durante una animación la termina al momento.

### 4.4 Colores

Negro, rojo, granate y blanco; morado solo en la estrella Público. Hoy
hay cuatro cosas fuera de esa regla y se corrigen en el paso 4: el apartado Público usa morado por dentro, y hay
verde y ámbar en Compite y en los avisos. Bien, regular y mal se distinguirán con icono, palabra y tono.

## 5. Límites

1. **Encuesta.** Las respuestas llegan al correo o servicio de formularios de quien emprende, no a la app. La app
   solo conoce los totales que se anotan. En Valida, cada partícula será una respuesta contada, agrupada por
   interés, pero no se podrá abrir una para leerla. Recibirlas en la app exige servidor y decisión de privacidad.
2. **Apartados sin pasar.** Valida, Genera, Lanza, Decisión, el chat de Astro y Orión solo existen en la clásica.
   Hasta su paso, sus botones abren la clásica con los mismos datos.
3. **Velocidad.** Este entorno no tiene tarjeta gráfica: los fps de aquí no valen como prueba. Habrá un medidor en
   la app para leerlos en el móvil real.
4. **Sin probar:** iPhone real, Safari, Firefox y lector de pantalla real.

## 6. Orden de trabajo (los dos encargos juntos)

| Paso | Estructura (A)                                  | Visual (B)                                                            |
| ---: | ----------------------------------------------- | --------------------------------------------------------------------- |
|    1 | Barra nueva, Tu proyecto, Ruta y Tú con enlaces | Agujero negro fijo: es la misma imagen que usará quien no tenga WebGL |
|    2 | –                                               | **Prueba:** motor + Inicio, en el móvil del propietario               |
|    3 | Primera vez                                     | Constelación del perfil → Astro → agujero negro vivo                  |
|    4 | Ruta y Compite                                  | Espiral, estrellas y competidores                                     |
|    5 | Organización y estrategia, e Información        | Ruta de tareas y habilidades                                          |
|    6 | Valida, Decisión, Genera y Lanza                | Sus formas                                                            |
|    7 | Astro, Orión y Tú                               | Asistente vivo y galaxia                                              |

Los pasos 6 y 7 son los más grandes, porque hay que pasar funciones que hoy solo están en la clásica. Se
entregarán por partes. En el paso 1 se actualiza la regla de la barra y la de los colores en `CLAUDE.md`.

**Compite, visual (hecho, solo interfaz):** la espiral cósmica y las estrellas
Público y Precio se dibujan ya con el motor común, sobre el mismo lienzo que el resto de la app. En «Tú y ellos», cada
competidor es un grupo de puntos: un punto por cada dato apuntado de verdad, y lo que falta no se dibuja. El sitio de
cada grupo no significa nada, solo sirve para que quepan. Al tocar uno, la vista viaja hasta él y salen sus datos; la
lista de siempre sigue debajo. Sin motor o con «Reducir movimiento» hay imágenes quietas con las mismas funciones. La
escena anterior (`space/scene.ts`, `shaders.ts`, `colors.ts` y el dibujo `Spiral`) ya no se usa, pero sigue en el
repositorio hasta que el propietario diga que se puede quitar.

**Compite, claridad (hecho):** cada pantalla va en el mismo orden: la respuesta, una sola cosa que hacer («Ahora») y
el detalle plegado. El análisis completo son 4 preguntas con su respuesta y «Tú y ellos»; los otros 5 apartados están en
«Avanzado». No se ha quitado ninguna herramienta ni cambiado ningún dato guardado.

**Móvil, paso 1: Inicio y Tu proyecto (hecho, a la espera de probarlo en un teléfono real):** hay tres niveles visuales:
Ligero (imagen quieta), Móvil (imagen y vídeo corto) y Completo (dibujo en directo). Se eligen solos según el aparato y
en Ajustes, «Calidad visual», se pueden cambiar. En móvil, la V y el agujero negro son vídeos de 6 segundos en bucle
hechos con `app/peliculas/`; máximo por pantalla, 600 KB entre imagen y vídeo (lo vigila `npm run size`). El fondo del
vídeo es el negro de la app y los bordes se difuminan, así que no depende de vídeos transparentes. En móvil el agujero
negro no se gira ni tiene puntos que tocar: los mismos datos se abren desde las cuatro zonas y desde «Buscar».

**Móvil, paso 2: el resto de secciones (hecho, a la espera de probarlo en un teléfono real):** en el móvil ya nada se
dibuja en directo y el motor 3D ni se descarga. Un protagonista por pantalla, elegido según lo que gana al moverse:

| Pantalla                                               | Protagonista                         | Qué es y por qué                                                                 |
| ------------------------------------------------------ | ------------------------------------ | -------------------------------------------------------------------------------- |
| Preguntas                                              | «tu perfil», estrellas y líneas      | Dibujo vectorial: cambia con cada respuesta, siempre nítido y casi sin peso      |
| Astro procesa tu perfil, Agentes, Astro (sin mensajes) | Astro                                | Vídeo: la lava se mueve; una imagen quieta perdería la gracia                    |
| Compite, antes de analizar                             | Espiral cósmica                      | Vídeo; al analizar va más deprisa                                                |
| Compite, ya analizado                                  | Espiral, con Público y Precio debajo | Vídeo la espiral, imágenes las estrellas: solo se mueve una cosa                 |
| Análisis completo, «Tú y ellos»                        | Mapa de competidores                 | Dibujo vectorial: un punto por cada dato apuntado, ni uno más                    |
| Orión                                                  | Planeta con anillo                   | Imagen que flota despacio: en vídeo se vería casi igual y pesaría diez veces más |
| Comunidad                                              | Mundo de noche con luces             | Imagen quieta: aquí se viene a leer y a escribir                                 |
| Ruta, Tú, Ajustes y apartados                          | Ninguno                              | Negro limpio y texto                                                             |

Además: una sola escala de letra (12, 14, 16, 18, 20 y 22) y de esquinas, el mismo pliegue con flecha en toda la app, el
contenido se apaga antes de llegar a la barra y los nombres de la comparativa ya no se pisan. Las imágenes de
Agentes, Orión y Comunidad también se ven en ordenador cuando no puede con el dibujo en directo.

**La galaxia de Astro (indicación del propietario, hecho):** al pulsar en Astro entras en su galaxia. Él está en el centro
y sus cuatro preguntas de siempre lo rodean como planetas; abajo, el campo para escribirle. No hay funciones nuevas: es la
misma conversación que en Tu proyecto. En el móvil se abre en una hoja; en el ordenador está siempre al lado.

**La galaxia de Orión (indicación del propietario, hecho):** lo mismo al pulsar en Orión, con la suya: anillos dorados y
granates, como los de su planeta, para que no se parezca a la de Astro. Alrededor están los tres apartados que ya tiene en
la clásica (Inversión, Trading y Mi plan). De momento los tres abren la entrada de Orión en la clásica, que no permite ir
directo a cada uno. Su contenido y sus protecciones no cambian, y el aviso de riesgo se ve siempre sin deslizar.

**Ordenador, paso 3: la versión completa (hecho, a la espera de probarlo en un ordenador real):** todas las secciones se
dibujan en directo con el mismo motor y el mismo lienzo; al cambiar de una a otra, las partículas y la cámara viajan.

| Pantalla    | Qué se dibuja                                                                                        |
| ----------- | ---------------------------------------------------------------------------------------------------- |
| Tu proyecto | Agujero negro y la red de datos; al pasar el ratón por una zona, se encienden sus puntos             |
| Ruta        | Las cinco paradas en fila, unidas por un río de luz que brilla más en la parte que llevas hecha      |
| Compite     | La espiral cósmica, más grande, con Público y Precio a los lados                                     |
| Agentes     | La constelación sobre Nueva York, con ventanas que se encienden y reflejos en el agua                |
| Astro       | Su galaxia, y la conversación al lado                                                                |
| Orión       | Su galaxia de anillos con su planeta a lo lejos, y al lado lo que enseña                             |
| Comunidad   | El mundo de noche, con sus luces                                                                     |
| Tú          | La constelación de «tu perfil»: una estrella por cada respuesta que ya has dado, y los menús al lado |

La escena se mueve un poco con el ratón, los paneles son de cristal y a partir de 1200 px el menú lateral lleva los
nombres. Si el ordenador va justo, la calidad baja sola por pasos hasta quedarse con las imágenes y vídeos del móvil.

**Modo presentación, paso 4 (hecho, a la espera de probarlo en un ordenador real):** en Ajustes, solo en ordenador, dos
botones: horizontal (16:9) y vertical (9:16). Recorre sola siete pantallas (Inicio, Tu proyecto, Ruta, Compite, Agentes,
Astro y Orión; unos 35 segundos) y vuelve a empezar, a pantalla completa y sin barras, botones de zoom ni cursor.

- Lo que se ve es la app de verdad dentro de un marco: en vertical sale el diseño del móvil, no el del ordenador recortado.
- El proyecto es «Ejemplo: Café en bici», vive solo en la memoria y la etiqueta «Proyecto de ejemplo» no se puede quitar.
  El marco no abre la base de datos ni los datos guardados.
- Siempre a la máxima calidad: aquí no baja sola. En un ordenador modesto puede ir a tirones.
- Teclado: Esc sale, las flechas cambian de pantalla y el espacio se queda en una.
- No salen Comunidad ni Tú: la primera aún se abre en la clásica y la segunda son menús.
- La app no graba el vídeo: se graba con el grabador de pantalla del ordenador.

**Inicio (indicación del propietario):** la frase es «Valida tu idea antes de gastar» y las letras salen en orden, con un
aire tecnológico: un cursor recorre la línea y cada hueco pasa por dos signos antes de quedar fijo. Tarda algo más de un
segundo, no bloquea los botones y con menos movimiento sale ya escrita.

**Primera vez (hecho):** «Empezar» lleva a 6 preguntas de una en una (`#/perfil/…`), con las opciones y los campos de la
clásica. Cada respuesta enciende su estrella en «tu perfil»; luego Astro recoge las estrellas mientras cuenta lo que ha
guardado de verdad, y de ahí nace el agujero negro. Se puede volver, saltar una pregunta o saltar todo. Lo que la clásica
pregunta y aquí no se completa en Tú (nombre) y en Compite (público). El análisis de reglas de la clásica («a tu favor», «te frena»,
«ruta recomendada») no se ha pasado: queda para cuando el propietario defina el funcionamiento.

**Primero la interfaz, después el funcionamiento (indicación del propietario):** por ahora solo se trabaja cómo se ven y
se recorren las pantallas. Cómo funciona cada apartado lo define él, uno a uno; mientras tanto no se añaden funciones,
reglas ni propuestas nuevas.

El apartado «alertas», el informe en PDF y los apartados de Compite sin terminar (Producto, Mercado, Marketing, Web
y Opiniones) del encargo anterior quedan dentro del paso 4.

## 7. Preguntas

1. **Compite:** decidido por el propietario: **sin esfera, en ningún momento**. Solo la espiral cósmica, y su centro es luz
   de estrellas, no una bola.
2. **La idea:** no está entre las 5 preguntas de la primera vez, pero Compite, Valida y Genera la usan.
   Recomendación: añadirla tras «tipo de negocio», y que se pueda saltar.
3. **Vega, Lyra, Andrómeda y Sirio** («en formación»). Decidido por el propietario: no salen hasta que estén diseñados. En
   Agentes sigue la constelación de siempre, con los personajes de Astro (cabeza de cristal y traje) y Orión (casco y visor)
   en más calidad; lo que cambia es el fondo: rascacielos como los de Nueva York y un espacio oscuro con estrellas. Los mismos personajes
   salen también en el chat de Astro (y junto a cada mensaje suyo) y en la pantalla de Orión.
4. **Tema claro** (solo en la clásica) choca con «negro, rojo, granate y blanco». Recomendación: no pasarlo a la
   nueva y ofrecer un modo de alto contraste.
