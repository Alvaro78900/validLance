# validlance-api · servidor de cuentas y comunidad de ValidLance

Servidor pequeño en **Cloudflare Workers** con base de datos **D1**. Guarda
las cuentas, los perfiles de emprendedor y la Comunidad (proyectos
publicados, opiniones, créditos y denuncias). Es independiente de tu Worker
de IA (`validlanceia`), que no se toca.

- **Sin claves:** este código no lleva ninguna clave ni secreto.
- **Contraseñas:** la contraseña no llega al servidor. El navegador la
  convierte en una clave con PBKDF2 (600.000 vueltas) y aquí solo se guarda
  una huella SHA-256 de esa clave, con sal propia.
- **Acceso:** desde un navegador, solo atiende a `https://alvaro78900.github.io`.
- **Robots:** límite de intentos por email y por conexión.
- **RGPD:** puedes exportar todos tus datos y borrar la cuenta entera.
- **Comunidad sin pagos:** las landings publicadas se limpian (sin scripts,
  iframes ni enlaces externos). Los planes Pro y Ultra están preparados en
  `src/planes.js`, pero todavía no se puede pagar.

## Activarlo en tu Cloudflare (una sola vez, gratis)

1. **Crea la base de datos.** En el panel de Cloudflare:
   1. Abre **Storage & Databases → D1 → Create database**.
   2. Nombre: `validlance`.
   3. En **Data location**, elige **Specify jurisdiction → European Union (EU)**. Esto solo se puede elegir al crearla.
   4. Copia el **Database ID**. No es secreto.
2. **Pon el ID en `wrangler.toml`.** Sustituye `PON-AQUI-EL-ID-DE-LA-BASE-DE-DATOS` por el ID, o pásaselo a Claude para que lo haga.
3. **Conecta el repositorio.** En **Workers & Pages → Create → Import a repository**:
   1. Elige el repositorio `validLance`.
   2. Nombre del proyecto: `validlance-api`. Tiene que ser igual al de `wrangler.toml`.
   3. **Root directory:** `worker`.
   4. **Build command:** vacío.
   5. **Deploy command:** `npm run deploy`. Así se crean las tablas (todas las migraciones de `migrations/`, en orden) y se publica el servidor.
   6. Pulsa **Deploy**.
4. **Comprueba que funciona.** Abre
   https://validlance-api.germandeivid18.workers.dev/health.
   Debe salir algo como `{"status":"ok","service":"validlance-api",...}`.

Si el despliegue falla al crear las tablas, puedes crearlas a mano:

1. Abre **D1 → validlance → Console**.
2. Pega el contenido de `migrations/0001_cuentas.sql` y pulsa **Execute**.
3. Haz lo mismo con `migrations/0002_comunidad.sql`.
4. Cambia el Deploy command a `npx wrangler deploy`.

Cada vez que se suba un cambio de `worker/` a GitHub, Cloudflare lo publica solo.

## Direcciones (API)

| Método | Ruta | Qué hace |
|---|---|---|
| GET | `/health` | Comprueba que el servidor está vivo |
| POST | `/v1/auth/register` | Crea la cuenta (email, clave, 18+, consentimiento) |
| POST | `/v1/auth/login` | Entrar |
| POST | `/v1/auth/recover` | Cambia la contraseña con el código de recuperación |
| POST | `/v1/auth/password` | Cambia la contraseña con la actual |
| POST | `/v1/auth/logout` | Cierra esta sesión |
| POST | `/v1/auth/logout-all` | Cierra todas las sesiones |
| GET | `/v1/me` | Tu cuenta y tu perfil |
| PUT | `/v1/me/profile` | Guarda tu perfil |
| GET | `/v1/me/export` | Descarga todos tus datos |
| DELETE | `/v1/me` | Borra la cuenta (pide la contraseña) |

**Comunidad** (todas piden sesión menos `/v1/plans`):

| Método | Ruta | Qué hace |
|---|---|---|
| GET | `/v1/plans` | Planes y sus límites (solo Gratis está disponible) |
| GET | `/v1/community/me` | Tu plan, tus créditos, tus límites y tus opiniones nuevas |
| GET | `/v1/community/posts` | El muro: primero lo que aún no has opinado, con menos opiniones y de tu sector |
| POST | `/v1/community/posts` | Publica o actualiza tu proyecto (landing y encuesta, sin email) |
| GET | `/v1/community/posts/:id` | Un proyecto y su encuesta |
| DELETE | `/v1/community/posts/:id` | Retira tu proyecto (y sus opiniones) |
| GET | `/v1/community/posts/:id/landing` | La landing limpia del proyecto |
| GET | `/v1/community/posts/:id/feedback` | Opiniones recibidas (solo la persona dueña) |
| POST | `/v1/community/posts/:id/feedback` | Da tu opinión (+1 crédito; 1 por proyecto; hasta 5 al día cuentan) |
| POST | `/v1/community/feedback/:id/helpful` | Marca una opinión como útil (+1 crédito a quien la dio) |
| POST | `/v1/community/reports` | Denuncia un proyecto (se oculta con 3 personas) o una opinión que recibiste |

### Créditos

- Empiezas con 3. Dar una opinión completa: +1. Que la marquen como útil: +1.
- Cada opinión que recibe tu proyecto: −1. Con 0 créditos tu proyecto queda
  en pausa (sigue en el muro, pero no admite opiniones hasta que opines tú).
- Pagar nunca da opiniones sin darlas: los planes solo cambian los topes.

### Cambiar el plan de alguien a mano (mientras no haya pagos)

En **D1 → validlance → Console**:

```sql
UPDATE users SET plan = 'pro', plan_until = NULL WHERE email = 'persona@ejemplo.com';
```

Para volver a Gratis, pon `plan = 'free'`. `plan_until` es opcional: una
fecha en milisegundos a partir de la cual vuelve a Gratis sola.

## Probarlo en local

```bash
npm install
npx wrangler d1 migrations apply validlance --local
npx wrangler dev --var ALLOWED_ORIGINS:http://localhost:8765,http://127.0.0.1:8765
node test/api.test.mjs http://127.0.0.1:8787 http://localhost:8765
node test/comunidad.test.mjs http://127.0.0.1:8787 http://localhost:8765
```

`npm test` lanza las dos pruebas seguidas contra `http://127.0.0.1:8787`.

Para que la app de `localhost` use este servidor local, escribe esto en la
consola del navegador:

```js
localStorage.setItem('vlc_api_dev', 'http://127.0.0.1:8787')
```
