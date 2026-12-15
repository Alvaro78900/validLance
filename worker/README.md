# validlance-api · servidor de cuentas de ValidLance

Servidor pequeño en **Cloudflare Workers** con base de datos **D1**. Guarda
las cuentas y los perfiles de emprendedor. Es independiente de tu Worker de
IA (`validlanceia`), que no se toca.

- **Sin claves:** este código no lleva ninguna clave ni secreto.
- **Contraseñas:** la contraseña no llega al servidor. El navegador la
  convierte en una clave con PBKDF2 (600.000 vueltas) y aquí solo se guarda
  una huella SHA-256 de esa clave, con sal propia.
- **Acceso:** desde un navegador, solo atiende a `https://alvaro78900.github.io`.
- **Robots:** límite de intentos por email y por conexión.
- **RGPD:** puedes exportar todos tus datos y borrar la cuenta entera.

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
   5. **Deploy command:** `npm run deploy`. Así se crean las tablas y se publica el servidor.
   6. Pulsa **Deploy**.
4. **Comprueba que funciona.** Abre
   https://validlance-api.germandeivid18.workers.dev/health.
   Debe salir algo como `{"status":"ok","service":"validlance-api",...}`.

Si el despliegue falla al crear las tablas, puedes crearlas a mano:

1. Abre **D1 → validlance → Console**.
2. Pega el contenido de `migrations/0001_cuentas.sql`.
3. Pulsa **Execute**.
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

## Probarlo en local

```bash
npm install
npx wrangler d1 migrations apply validlance --local
npx wrangler dev --var ALLOWED_ORIGINS:http://localhost:8765
node test/api.test.mjs http://127.0.0.1:8787 http://localhost:8765
```

Para que la app de `localhost` use este servidor local, escribe esto en la
consola del navegador:

```js
localStorage.setItem('vlc_api_dev', 'http://127.0.0.1:8787')
```
