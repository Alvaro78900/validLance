# ValidLance · instrucciones para trabajar en este repositorio

ValidLance es una app web instalable (PWA) para emprendedores: valida una idea de negocio antes de gastar dinero. Tiene dos agentes: **Astro** (mentor general) y **Orión** (profesor de inversión y trading, solo educativo).

El propietario está aprendiendo a programar: **explícale todo en español sencillo y sin jerga**, y cuéntale el porqué de cada decisión.

## Dos versiones en paralelo

| | Versión clásica | Versión nueva |
|---|---|---|
| Dónde | Raíz del repositorio (`index.html`, `app.js`, `styles.css`, `v3.js`, `v3.css`, `orion-edu.js`, `sw.js`) | Carpeta `app/` (Vite + TypeScript estricto + Preact) |
| Publicada en | `/validLance/` (GitHub Pages desde `main`) | `/validLance/nueva/` (cuando el propietario lo apruebe) |
| Estado | En uso. Solo arreglos | Se construye sección a sección hasta tener todo lo de la clásica |

- Plan, mediciones y **lista de paridad**: `docs/AUDITORIA_FASE1.md`. Estado de cada fase: `docs/FASE2.md`, `docs/FASE3.md` (y siguientes).
- Guía para desarrollar la versión nueva: `app/README.md`.
- Las peticiones nuevas se hacen **en la versión nueva**, en la fase que les toca, no sobre el código viejo (salvo arreglos urgentes con permiso).

### Reglas de la versión clásica

- No edites `app.js` ni `styles.css` (están minificados y no existe su código fuente). Los cambios van en `v3.js` y `v3.css`.
- Tras cambiar `app.js`, `styles.css`, `orion-edu.js`, `v3.js` o `v3.css`, actualiza la huella `?v=` en `index.html` y en `CORE` y `V` de `sw.js` (los 10 primeros caracteres del sha1 de esos cinco archivos juntos).
- `sw.js` de la clásica **no debe tocar nada de `/nueva/`**.

### Reglas de la versión nueva

- TypeScript estricto, módulos pequeños, nombres de código en inglés y comentarios y textos en español.
- Lógica en funciones puras con pruebas. Nada de `innerHTML` ni parecidos con datos de la persona (el linter lo impide). CSP estricta.
- Colores: **negro, rojo, granate y blanco**. Única excepción: **morado solo en la
  estrella «Público»** de Compite. En Compite no hay esfera: solo la espiral cósmica. Los personajes de Astro y Orión conservan sus colores (Orión, dorado y con su visor). Bien, regular y mal se distinguen con icono, palabra y tono.
- Barra de abajo, en este orden: **Tu proyecto · Ruta · Agentes (en el centro, rojo y elevado; dentro, solo Astro y Orión: los demás no salen hasta que estén diseñados) · Comunidad · Tú**. Valida, Decisión, Genera y Lanza están en Ruta.
- **Datos compartidos con la clásica:** la nueva lee y escribe `lv_panel_v1` con el formato exacto de la clásica. Escribe siempre con `writeClassic` (copia de seguridad antes, «Deshacer» y aviso si la clásica pisa el cambio). Nunca cambies ese formato.
- La lógica copiada de la clásica lleva **pruebas de oro** (`app/scripts/clasica/oro-*.mjs`): la nueva tiene que responder exactamente lo mismo que `app.js`.
- Presupuesto de rendimiento y comandos: `app/README.md`. Antes de dar algo por terminado: `cd app && npm run check && npm run build && npm run size && npm run test:e2e`.

## Reglas permanentes (del propietario)

- **Trabaja sin pedir confirmación** en lo que pida cada mensaje (decisión del propietario, 17 dic 2026). Commits pequeños y descriptivos en una rama de trabajo, y `git push` a esa rama sin preguntar.
- **Sigue preguntando antes de:** hacer `git push` a `main` o publicar (el push a `main` publica la web directamente), temas legales o de privacidad, servicios de pago, claves, cambiar el servidor de IA o la política de datos, reescribir el historial y borrar algo ya hecho (enséñaselo antes).
- **Ninguna clave ni dato sensible en el código ni en GitHub.** Nunca pidas, escribas ni guardes claves de API, contraseñas ni tokens. Las claves viven solo como secretos del servidor (Worker de Cloudflare) o de GitHub, y las crea el propietario. Si encuentras una, para y avisa.
- **Orión es solo educativo:** nunca dice qué comprar, vender o mantener, no da precios objetivo y siempre muestra el riesgo. No debilites sus protecciones: «No tengo un dato fiable», nada de cifras inventadas, nada de órdenes de compra o venta, confirmación antes de guardar datos, límite de 6 pasos / 30 s, mayoría de edad, filtros y pie educativo. No toques la lógica de `orion-edu.js`. Las pruebas de `tests/orion/` deben pasar siempre.
- **Privacidad:** los datos se quedan en el dispositivo por defecto. La cuenta es opcional.
- **Comunidad:** pagar nunca da feedback sin darlo. De momento no se implementan pagos; Premium solo como «Próximamente». Nada de patrones oscuros.
- Antes de usar cualquier servicio de pago, pregunta.
- No rompas ningún otro apartado de la app. Si algo no está claro, pregunta antes de inventarlo. Si algo no está probado de verdad, dilo.

## Pruebas

| Qué | Cómo |
|---|---|
| Versión nueva | `cd app && npm run check && npm run build && npm run size && npm run test:e2e` |
| Protecciones de Orión (clásica) | `python3 -m http.server 8765` en la raíz y `NODE_PATH=app/node_modules node tests/orion/run.mjs` |
| Reglas de las pruebas de Orión | `node --test tests/orion/check.test.mjs` |
| Servidor (`worker/`) | Ver `worker/README.md` |
