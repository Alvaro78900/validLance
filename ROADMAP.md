# Hoja de ruta de ValidLance

Objetivo: la mejor app para emprendedores. El recorrido es
**Idea → Valida → Comunidad → Construye → Lanza**, y la parte social se
alimenta de los datos de validación de cada proyecto (nada aleatorio).

Cómo se trabaja:

- Una fase cada vez: primero el plan en pocas líneas y el OK de Álvaro.
- No se rompe nada de lo que ya funciona; al final de cada fase se prueban los flujos existentes.
- Se mantiene el diseño actual (colores, tipografía y estilo), pensando primero en el móvil.
- Ninguna clave ni secreto en el código de la web: todo va en el Worker o en el backend.
- Si cambia un archivo de la app, sube la versión de caché (`?v=`) en `index.html` y `sw.js`.
- Al cerrar cada fase: commit claro, casilla marcada aquí, enlace de GitHub Pages (abrir en incógnito) y 3 pasos para probarla.
- Nada de servicios de pago sin preguntar antes.
- `git push` solo con el OK de Álvaro (publica la web directamente).

## Fase 0 · Revisión

- [x] Leer el repositorio y explicar cómo está organizado
- [x] Comprobar si el modo «IA de ValidLance» (Worker propio) está subido en `app.js`, `index.html` y `sw.js` → **no lo está** (ver «Pendientes»)
- [x] Proponer 2 opciones de cuentas y base de datos compartida (Supabase o Cloudflare D1 + Durable Objects)
- [x] Elección de Álvaro: **B · Cloudflare D1 + Durable Objects** (ninguna clave en la web, no se pausa, todo en su cuenta de Cloudflare)
- [x] Crear este `ROADMAP.md`

## Fase 1 · Cuentas y perfil

- [x] Registro e inicio de sesión (servidor `worker/` con Cloudflare D1; contraseña cifrada en el dispositivo; código de recuperación)
- [x] Perfil de emprendedor: habilidades, qué le falta al proyecto, etapa y sector (se rellena con lo que ya hay en la app)
- [x] RGPD: consentimiento claro al registrarse (sin marcar, 18+, versión guardada)
- [x] RGPD: política de privacidad (`privacidad.html`)
- [x] RGPD: opción de borrar la cuenta y todos sus datos, y de descargarlos
- [x] Lo que ya funciona sin cuenta sigue funcionando sin cuenta
- [ ] Activar el servidor en Cloudflare (Álvaro, una vez: ver `worker/README.md`)
- [x] Poner el nombre y el email del responsable en `privacidad.html`

## Fase 2 · Feedback de la comunidad (prioridad)

Decisión de Álvaro: la Comunidad es **gratis con cuenta, con límites**. Más
adelante habrá Pro (unos 5 €/mes) y Ultra; pagar nunca da feedback sin darlo.
De momento no hay pagos: solo la estructura de planes y límites.

- [x] Publicar tu landing y tu encuesta para que la comunidad las pruebe y responda (la landing se limpia en el servidor; la encuesta nunca pide email)
- [x] Créditos: das feedback para recibir feedback (empiezas con 3; opinar +1, hasta 5 al día; útil +1; recibir −1; con 0, tu proyecto en pausa)
- [x] Panel con el feedback recibido: resumen, resultados de la encuesta, «opiniones nuevas» en el menú, «Me ha sido útil» y denunciar
- [x] Funciona con pocos usuarios y de forma asíncrona: el muro pone primero lo que tiene menos opiniones y lo de tu sector
- [x] Moderación: 3 denuncias de personas distintas ocultan un proyecto
- [x] Planes preparados (Gratis, Pro, Ultra) con sus límites en el servidor; solo Gratis disponible
- [x] RGPD: la política de privacidad, la descarga de datos y el borrado de cuenta incluyen la Comunidad
- [ ] Activar en Cloudflare junto con la Fase 1 (`npm run deploy` crea también las tablas nuevas)
- [ ] Cuando haya pagos: cambiar la ventana de Premium (9 €) por Pro y Ultra
- [ ] Las pestañas «Emprendedores» y «Contactos» quedan para la Fase 4 (ahora dicen «muy pronto»)

## Simplificación (antes de la Fase 3)

Petición de Álvaro: la app era compleja y aburrida, la Comunidad no se veía y los
cambios de Orión quedaban escondidos. La Fase 3 queda en pausa hasta su OK.

- [x] Entrada en una sola pantalla: «¿Cuál es tu idea?» y dentro (o «Entrar sin idea»); el modelo se deduce solo y se cambia después
- [x] Sin ventanas de presentación de Astro en cada apartado (Astro sigue en su botón)
- [x] Barra del móvil con 5 botones: Tu proyecto · Valida · Agentes (centro) · Lanza · Comunidad. Orión está dentro de Agentes (Compite, Genera y Panel a un toque desde Tu proyecto)
- [x] Comunidad: «abre muy pronto» si su servidor aún no responde; aviso de opiniones nuevas también en la barra
- [x] Orión a un toque: se abre plegado con Inversión y Trading a la vista y el test de nivel en un botón; aviso legal y protecciones sin cambios
- [x] Publicar (con el OK de Álvaro)

## Fase 3 · Sello «Proyecto validado» (en pausa)

- [ ] Métricas en el perfil: visitas a la landing, respuestas a la encuesta, % de interesados y tamaño de mercado
- [ ] Proponer los mínimos del sello y esperar el OK de Álvaro
- [ ] Sello visible al superar los mínimos

## Fase 4 · Match con sentido

- [ ] Match según lo que le falta a cada proyecto, con etapa, sector y datos de validación (nada aleatorio)
- [ ] Chat después del match

## Fase 5 · Llamadas y salas con objetivo

- [ ] Cada persona elige qué busca: socio, feedback o cliente
- [ ] La IA da a cada uno un resumen del otro proyecto antes de la llamada
- [ ] Salas temáticas
- [ ] Modo no en directo para cualquier zona horaria
- [ ] Vídeo solo si el usuario lo activa
- [ ] Botón de denunciar y moderación

## Fase 6 · Construye

- [ ] Los acuerdos de la llamada se convierten en tareas
- [ ] Logros por avances reales: primera landing, 50 respuestas, primer cliente

## Fase 7 · Confianza

- [ ] Verificación de identidad por email
- [ ] Verificación de identidad por LinkedIn
- [ ] Valoraciones después de colaborar
- [ ] Plantilla de pacto de socios, con aviso claro de que no sustituye a un abogado

## Fase 8 · Lanza

- [ ] Herramientas para conseguir los primeros clientes y hacer marketing
- [ ] Mentores e inversores pueden ver los proyectos con buenas métricas

## Pendientes fuera de las fases

- [ ] Conectar el modo «IA de ValidLance» (Worker `validlanceia`) a la app: no está en el repositorio
- [ ] Los archivos de datos de mercado que cita el README (`.github/workflows/datos-mercado.yml` y `scripts/datos-mercado.mjs`) no están en el repositorio
