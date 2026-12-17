# Fase 3 · Entrada y Tu proyecto

**Estado:** terminada en la rama `claude/profesionalizacion`. **No está publicada**: para verla en internet hace falta tu OK (apartado 7).

## 1. Resumen

- La pestaña **Tu proyecto** de la versión nueva ya hace lo mismo que el inicio de la clásica:
  - «¿Cuál es tu idea?» y «Entrar sin idea»;
  - lo que Astro entiende de tu idea;
  - elegir y cambiar el modelo de negocio;
  - el perfil de Astro («Contarle a Astro mi situación»);
  - la hoja de ruta semanal;
  - el centro de control con los 6 apartados en orden.
- **Datos compartidos** (lo que elegiste: «Compartidos»). La nueva y la clásica usan **los mismos datos** (`lv_panel_v1`, con el mismo formato): lo que cambias en una lo ves en la otra.
  - Antes de escribir, la nueva **guarda una copia de seguridad**.
  - Cada cambio trae «Deshacer».
  - Si la clásica está abierta en otra pestaña y pisa lo que acabas de cambiar, la nueva te avisa.
- **Las respuestas son las de la clásica, comprobadas una a una.** Pasé cientos de casos por la clásica y guardé lo que contestaba. La nueva tiene que contestar **exactamente** lo mismo:
  - 169 ideas;
  - 153 rutas, 15 cambios de perfil y 100 cálculos de avance;
  - 140 centros de control.

  Estas «pruebas de oro» se ejecutan en cada commit.
- Lo que aún no está en la nueva (Compite, Estrategia, Genera, Valida, Lanza, el panel, Astro…) **abre la clásica con tus mismos datos**. Nada se pierde.

## 2. Lista de paridad de esta fase

La lista completa está en `docs/AUDITORIA_FASE1.md` (apartado 3). Aquí marco lo que tocaba en la Fase 3.

### Entrada

- [x] «¿Cuál es tu idea?» con los 3 ejemplos, mínimo de 10 letras y el mismo aviso si es corta.
- [x] «Entrar sin idea»: deja el modelo «Otro» y luego puedes escribir la idea y usar el modelo que sugiere.
- [x] Guarda las mismas claves que la clásica (`compite.brief.text`, `mdl`, `me.skip` y `lv_splash_welcome_v1`), con «Deshacer».

### Lectura de la idea

- [x] Nombre corto, sector, nicho, tipo de negocio, para quién, necesidad, precio, presupuesto y ámbito: 169 de 169 iguales a la clásica.
- [x] Las tablas (13 sectores, 22 nichos, 7 modelos, opciones del perfil y pasos de Lanza) se **copian de `app.js` con un programa** (`scripts/clasica/extraer-datos.mjs`), no a mano.

### Modelo de negocio

- [x] La tarjeta «Tu modelo de negocio» y la hoja «Cambia tu modelo de negocio»:
  - 6 tarjetas, con la sugerida por tu idea;
  - infoproducto o creador;
  - «Otro», con descripción y a cuál se parece.
- [x] El mismo aviso de la clásica: tus datos no se borran y el informe de Compite queda marcado como desactualizado.

### Perfil de Astro y hoja de ruta

- [x] Las 5 preguntas:
  - nombre, o «Prefiero no decirlo»;
  - situación;
  - objetivo;
  - tiempo y presupuesto;
  - resumen, con «Cambiar» en cada fila.
- [x] Las mismas reglas que la clásica:
  - «Primera vez» y «Ya he emprendido» no van juntas;
  - el nombre se arregla si está todo en mayúsculas o todo en minúsculas;
  - «Saltar por ahora» y «Borrar mi perfil» (pide pulsar dos veces).
- [x] La ruta:
  - fases, pasos, horas, «Esta semana», bloques que reservar y notas;
  - pasos que se marcan solos;
  - «Ver la ruta completa»;
  - «Hablar de mi ruta con Astro».

  Coincide con la clásica en las 153 rutas de prueba.
- [x] Marcar un paso:
  - la casilla responde al momento;
  - el aviso dice «Paso hecho. Siguiente: …» o «Ruta completa»;
  - las copias de seguridad no se llenan de pasos (si la última tiene menos de 10 minutos, se reutiliza).

### Centro de control

- [x] «¿Por dónde seguimos?» con la sugerencia de Astro, en el mismo orden que la clásica:
  1. tu ruta;
  2. lo que ya hiciste;
  3. palabras de tu idea;
  4. tu modelo.
- [x] «Tus apartados, en orden»: los 6 apartados con su estado, su avance y la marca «Recomendado». Coinciden en los 140 casos de prueba.

### Lo que no está igual (a propósito o pendiente)

- [ ] Los dibujitos de cada tarjeta del centro de control (la viabilidad sobre 100, el precio, la conversión) necesitan Compite y Valida: llegarán con ellos (Fase 4).
- [ ] El «Modo autónomo» de Astro sigue en la clásica (Fase 5, con Astro).
- [ ] La nota de la idea que calcula el chat de Astro no está: la nueva solo mira si Astro guardó tu idea (`lv_agent_v1.idea`).
- [ ] «Ver la ruta completa» no se recuerda al volver a abrir la app (la clásica sí lo guarda). Es solo cómo se ve, no un dato.
- [ ] El perfil se guarda al terminar o al saltar; la clásica lo guardaba en cada pregunta. Si cierras a mitad, en la nueva no queda nada a medias.
- [x] Se quita «Traer cambios» (era de la Fase 2): ya no hace falta porque los datos son los mismos.

## 3. Mediciones frente a la auditoría

Las condiciones son las mismas que en la Fase 2:
- Chromium con un móvil emulado de 390 px y el procesador frenado 4 veces.
- La clásica se midió en la web publicada; la nueva, en un servidor local.

| Medida | Clásica (auditoría) | Fase 2 | **Fase 3** | Objetivo |
|---|---:|---:|---:|---:|
| Peso de la primera pantalla (comprimido) | 939 KB | 27,4 KB | **66,0 KB** (JS 60,0 + CSS 5,2) | ≤ 150 KB |
| Lista para usar, sin límite de red | 1,9 s | 0,30 s | **0,39 s** | — |
| Lista para usar, 4G rápido | 2,5 s | 0,33 s | **0,41 s** | — |
| Lista para usar, **4G lento** | **6,6 s** | 0,64 s | **0,87 s** | ≤ 2,5 s |
| Segunda visita | 0,9 s | 0,17 s | **0,24 s** | — |
| Lighthouse móvil: rendimiento | 69 | 100 | **100** (4 de 4 pasadas) | ≥ 90 |
| Lighthouse: accesibilidad | 96 | 100 | **100** | ≥ 95 |
| Lighthouse: buenas prácticas | 100 | 100 | **100** | ≥ 95 |
| LCP / TBT / CLS | 5,7 s / 240–380 ms / 0 | 0,8 s / 0 ms / 0 | **0,8 s / 10–50 ms / 0** | ≤ 2,5 s / ≤ 200 ms / ≤ 0,1 |
| PWA (Lighthouse 11) | 100 | 100 | **100** | — |
| Cambiar de pestaña (CPU 4×) | 86–222 ms; Agentes 436 ms | 24–31 ms | **24–46 ms** | ≤ 100 ms |
| Procesador con la app quieta | 18–82 % | ≤ 0,4 % | **≤ 0,4 %** | ≤ 5 % |
| Memoria JS tras 5 minutos de uso | 11,9 MB | 3,4 MB | **3,9 MB** | — |
| Nodos tras 5 minutos de uso | ×3 (fuga de ≈ 5.300) | +0 % | **+0 %** (832 → 832, en 348 vueltas) | ≤ +10 % |
| Errores en la consola | 0 (y 2 avisos de red) | 0 | **0** | 0 |

**Por qué pesa más que en la Fase 2:** la nueva lleva ahora las tablas de la clásica (sectores, nichos, modelos, pasos de Lanza y de la ruta) y la lógica de la ruta y del centro de control. Aun así es **14 veces menos** que la clásica y queda muy por debajo del límite. Tarda 0,2 s más en 4G lento y sigue a un tercio del objetivo.

**Memoria:** la prueba de 5 minutos ahora también abre y cierra la ruta completa en Tu proyecto. Los nodos no crecen después de la primera vuelta (832 al principio y al final). La memoria JS sube un poco, como en la Fase 2 (de 3,2 a 3,9 MB tras 4.176 toques), y no la he visto dispararse.

## 4. Pruebas automáticas

| Qué | Fase 2 | **Fase 3** |
|---|---:|---:|
| Unitarias (Vitest), con las pruebas de oro contra la clásica | 59 | **716 / 716** |
| De punta a punta (Playwright: móvil Pixel 7 y ordenador 1280 × 800), con axe en cada pantalla | 38 | **54 / 54** |
| Tipos, linter y formato | sin errores | **sin errores** |
| Peso (`npm run size`) | dentro | **dentro** |
| Reglas de las pruebas de Orión | 6 / 6 | **6 / 6** |
| Protecciones de Orión en la clásica | 26 / 26 | **26 / 26** (4 solo con IA) |

**Las dos versiones juntas (`app/scripts/clasica/cruce.mjs`).** Monté la clásica en `/` y la nueva en `/nueva/`, en la misma dirección, como quedarán publicadas. Así se comprobó:

| Paso | Resultado |
|---|---|
| En la nueva: escribo la idea, relleno el perfil y marco el primer paso | la nueva dice **5 % · 1 de 14 pasos** |
| Abro la clásica | lee la misma idea, el mismo modelo y el mismo perfil, y su ruta dice **1 de 14 · 5 %**, con los mismos 3 siguientes pasos |
| En la clásica marco el siguiente paso y vuelvo a la nueva | la nueva dice **8 % · 2 de 14 pasos**, igual que la clásica |
| Errores en la consola, en las dos | **0** |

**Un fallo que encontré al revisar las capturas, ya arreglado.** Los botones con aspecto de enlace salían con el fondo gris del navegador, y se leían mal. Eran «Prefiero no decirlo», «Saltar por ahora», «Cambiar» y «Usar este modelo». Ahora son transparentes y tienen 44 px de alto para el dedo. Añadí una prueba para que no vuelva a pasar.

## 5. Capturas

- Móvil: `docs/fase3/capturas-movil.png`
- Ordenador: `docs/fase3/capturas-ordenador.png`

Son 10 pantallas en cada una:
1. «¿Cuál es tu idea?»
2. Lo que he entendido
3. Cambiar el modelo
4. Contarle a Astro mi situación
5. El resumen del perfil
6. El centro de control
7. Tus apartados
8. Tu hoja de ruta
9. El aviso «Paso hecho»
10. La ruta completa

Ninguna dio errores en la consola.

## 6. Lo que no he podido probar

- **Un móvil de verdad**, ni Safari de iPhone. Todo es emulación de Chromium. En concreto, falta probar a mano:
  - las casillas de la ruta;
  - deslizar la hoja del perfil;
  - el teclado al escribir la idea.
- **Las dos versiones en GitHub Pages.** La prueba conjunta se hizo en un servidor local con la misma estructura de carpetas, no en internet.
- **Dos pestañas a la vez de verdad.** El aviso «la clásica ha pisado tu cambio» tiene pruebas automáticas, pero no lo he probado con una persona usando las dos pestañas.
- **GitHub Actions**: los flujos siguen sin haber corrido en GitHub.

## 7. Cómo ver la versión nueva

Igual que en la Fase 2 (apartado 7 de `docs/FASE2.md`).

**En internet (necesita tu OK):** en GitHub, *Settings › Pages › Source*, cambia «Deploy from a branch» por **«GitHub Actions»** y lanza *Actions › Publicar › Run workflow*. Lo normal es publicar desde `main`, así que antes habría que unir esta rama a `main` (también con tu OK). Después:
- la clásica sigue en `https://alvaro78900.github.io/validLance/`;
- la nueva estará en `https://alvaro78900.github.io/validLance/nueva/`, **con tus datos**, porque las dos estarán en la misma dirección.

**En tu ordenador:**

```bash
git switch claude/profesionalizacion
cd app
npm install
npm run build
npm run preview
```

Y abre `http://127.0.0.1:4173/validLance/nueva/`. Así la verás sin tus datos (desde cero).

## 8. Siguiente fase

**Fase 4 · Ruta:** Compite (análisis, 22 nichos, inteligencia y precios), Valida, Genera (landing y encuesta), Lanza y Go/No-Go, con pruebas de oro. Es la fase más larga del plan (7–11 sesiones), así que la haré por partes, con un commit en cada una. Con Compite y Valida, el centro de control podrá enseñar sus dibujitos.
