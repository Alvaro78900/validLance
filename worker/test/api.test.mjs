// Pruebas del servidor de cuentas contra «wrangler dev».
// Uso: node test/api.test.mjs http://127.0.0.1:8787 http://127.0.0.1:8765
import { webcrypto as crypto } from 'node:crypto';

const API = process.argv[2] || 'http://127.0.0.1:8787';
const ORIGIN = process.argv[3] || 'http://127.0.0.1:8765';
let pass = 0, failN = 0;
const ok = (cond, msg) => { if (cond) { pass++; console.log('  ✔', msg); } else { failN++; console.log('  ✘', msg); } };

// Misma derivación que el navegador (v3.js · LV.v3cuenta)
async function derive(email, password, iterations = 600000) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(password.normalize('NFKC')), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode('validlance/v1/' + email.trim().toLowerCase()), iterations }, k, 256);
  return Buffer.from(bits).toString('base64url');
}
let ipN = 1;
async function call(method, path, body, opt = {}) {
  const h = { Origin: opt.origin === undefined ? ORIGIN : opt.origin, 'CF-Connecting-IP': opt.ip || '10.0.0.' + ipN };
  if (opt.origin === null) delete h.Origin;
  if (body !== undefined) h['Content-Type'] = 'application/json';
  if (opt.token) h.Authorization = 'Bearer ' + opt.token;
  const r = await fetch(API + path, { method, headers: h, body: body === undefined ? undefined : (typeof body === 'string' ? body : JSON.stringify(body)) });
  let j = null; try { j = await r.json(); } catch (e) {}
  return { s: r.status, j, h: r.headers };
}

const email = 'prueba' + Date.now() + '@ejemplo.com';
const pw1 = 'una contraseña larga 1', pw2 = 'otra contraseña larga 2', pw3 = 'tercera contraseña 33';

console.log('Salud y CORS');
let r = await call('GET', '/health', undefined, { origin: null });
ok(r.s === 200 && r.j.status === 'ok' && r.j.consent_v, '/health responde ok');
const CV = r.j.consent_v;
let o = await fetch(API + '/v1/me', { method: 'OPTIONS', headers: { Origin: ORIGIN, 'Access-Control-Request-Method': 'GET' } });
ok(o.status === 204 && o.headers.get('access-control-allow-origin') === ORIGIN, 'preflight desde la web permitida');
o = await fetch(API + '/v1/me', { method: 'OPTIONS', headers: { Origin: 'https://malo.example', 'Access-Control-Request-Method': 'GET' } });
ok(o.status === 403 && !o.headers.get('access-control-allow-origin'), 'preflight desde otra web rechazado');
r = await call('POST', '/v1/auth/login', { email, key: 'x' }, { origin: 'https://malo.example' });
ok(r.s === 403, 'petición desde otra web rechazada');
r = await call('POST', '/v1/auth/login', { email, key: 'x' }, { origin: null });
ok(r.s === 403, 'petición sin origen rechazada');
r = await call('GET', '/v1/nada');
ok(r.s === 404, 'ruta desconocida → 404');
r = await call('GET', '/v1/auth/login');
ok(r.s === 405, 'método equivocado → 405');
r = await call('POST', '/v1/auth/login', 'x'.repeat(20000));
ok(r.s === 413, 'datos demasiado grandes → 413');
r = await call('POST', '/v1/auth/login', '{malo');
ok(r.s === 400 || r.s === 401, 'JSON roto rechazado');

console.log('Registro');
const k1 = await derive(email, pw1);
r = await call('POST', '/v1/auth/register', { email: 'no-es-email', key: k1, adult: true, consent: true, consent_v: CV });
ok(r.s === 422 && r.j.error === 'email', 'email inválido');
r = await call('POST', '/v1/auth/register', { email, key: k1, adult: true, consent: false, consent_v: CV });
ok(r.s === 422 && r.j.error === 'consent', 'sin consentimiento no se crea');
r = await call('POST', '/v1/auth/register', { email, key: k1, adult: true, consent: true, consent_v: '1999' });
ok(r.s === 422 && r.j.error === 'consent', 'consentimiento de otra versión no vale');
r = await call('POST', '/v1/auth/register', { email, key: k1, adult: false, consent: true, consent_v: CV });
ok(r.s === 422 && r.j.error === 'adult', 'menores de 18 no');
r = await call('POST', '/v1/auth/register', { email: '  ' + email.toUpperCase() + ' ', key: k1, adult: true, consent: true, consent_v: CV });
ok(r.s === 201 && r.j.token && /^[A-Z2-9]{5}(-[A-Z2-9]{5}){3}$/.test(r.j.recovery) && r.j.user.email === email, 'cuenta creada (email normalizado, código de recuperación)');
let tok = r.j.token; const rec1 = r.j.recovery;
ipN++;
r = await call('POST', '/v1/auth/register', { email, key: k1, adult: true, consent: true, consent_v: CV });
ok(r.s === 409 && r.j.error === 'email_taken', 'email repetido → 409');

console.log('Perfil');
r = await call('GET', '/v1/me', undefined, { token: tok });
ok(r.s === 200 && r.j.user.email === email && r.j.profile && Array.isArray(r.j.profile.skills), 'GET /v1/me con perfil vacío');
ok(!JSON.stringify(r.j).match(/pw_|rc_/), 'no se devuelven huellas ni sales');
r = await call('PUT', '/v1/me/profile', { alias: '  Álvaro\u0000\u202e  X ', bio: 'b'.repeat(500), project: 'ValidLance', pitch: 'Valida ideas', sector: 'tech', stage: 'mvp', model: 'saas', skills: ['tecnologia', 'inventada', 'tecnologia', 'ventas'], needs: ['marketing', 'financiacion', '<script>'], looking: ['socio', 'feedback', 'nada'] }, { token: tok });
const p = r.j && r.j.profile;
ok(r.s === 200 && p.alias === 'Álvaro X' && p.bio.length === 200 && p.stage === 'mvp' && p.model === 'saas' && p.sector === 'tech', 'perfil guardado y limpiado');
ok(JSON.stringify(p.skills) === '["tecnologia","ventas"]' && JSON.stringify(p.needs) === '["marketing","financiacion"]' && JSON.stringify(p.looking) === '["socio","feedback"]', 'listas filtradas a valores permitidos');
r = await call('PUT', '/v1/me/profile', { stage: 'inventada', sector: 'Mal Sector!' }, { token: tok });
ok(r.s === 200 && r.j.profile.stage === '' && r.j.profile.sector === '', 'valores no permitidos se vacían');
r = await call('GET', '/v1/me', undefined, { token: 'A'.repeat(43) });
ok(r.s === 401, 'token falso → 401');

console.log('Entrar y salir');
r = await call('POST', '/v1/auth/login', { email, key: await derive(email, 'mala contraseña xx') });
ok(r.s === 401 && r.j.error === 'bad_login', 'contraseña mala → 401');
r = await call('POST', '/v1/auth/login', { email: 'nadie@ejemplo.com', key: k1 });
ok(r.s === 401 && r.j.error === 'bad_login', 'email que no existe → mismo mensaje');
r = await call('POST', '/v1/auth/login', { email, key: k1 });
ok(r.s === 200 && r.j.token && r.j.token !== tok, 'entrar con la contraseña buena');
const tok2 = r.j.token;
r = await call('POST', '/v1/auth/logout', {}, { token: tok2 });
ok(r.s === 200, 'salir');
r = await call('GET', '/v1/me', undefined, { token: tok2 });
ok(r.s === 401, 'tras salir, esa sesión ya no vale');
r = await call('GET', '/v1/me', undefined, { token: tok });
ok(r.s === 200, 'la otra sesión sigue');

console.log('Recuperar con código');
const k2 = await derive(email, pw2);
r = await call('POST', '/v1/auth/recover', { email, code: 'AAAAA-AAAAA-AAAAA-AAAAA', key: k2 });
ok(r.s === 401 && r.j.error === 'bad_code', 'código malo → 401');
r = await call('POST', '/v1/auth/recover', { email, code: rec1.toLowerCase().replace(/-/g, ' '), key: k2 });
ok(r.s === 200 && r.j.token && r.j.recovery && r.j.recovery !== rec1, 'código bueno (aunque esté en minúsculas) → contraseña nueva y código nuevo');
const tok3 = r.j.token, rec2 = r.j.recovery;
r = await call('GET', '/v1/me', undefined, { token: tok });
ok(r.s === 401, 'las sesiones anteriores se cierran');
r = await call('POST', '/v1/auth/recover', { email, code: rec1, key: k2 });
ok(r.s === 401, 'el código usado ya no vale');
r = await call('POST', '/v1/auth/login', { email, key: k1 });
ok(r.s === 401, 'la contraseña vieja ya no vale');
r = await call('POST', '/v1/auth/login', { email, key: k2 });
ok(r.s === 200, 'la nueva sí');
const tok4 = r.j.token;

console.log('Cambiar contraseña');
const k3 = await derive(email, pw3);
r = await call('POST', '/v1/auth/password', { key: k1, new_key: k3 }, { token: tok3 });
ok(r.s === 403 && r.j.error === 'bad_password', 'contraseña actual mala → 403');
r = await call('POST', '/v1/auth/password', { key: k2, new_key: k3 }, { token: tok3 });
ok(r.s === 200, 'contraseña cambiada');
r = await call('GET', '/v1/me', undefined, { token: tok3 });
ok(r.s === 200, 'la sesión actual sigue abierta');
r = await call('GET', '/v1/me', undefined, { token: tok4 });
ok(r.s === 401, 'las demás sesiones se cierran');

console.log('Exportar');
r = await call('GET', '/v1/me/export', undefined, { token: tok3 });
ok(r.s === 200 && r.j.cuenta.email === email && r.j.perfil && Array.isArray(r.j.sesiones_abiertas), 'exportar mis datos');
ok(!JSON.stringify(r.j).match(/pw_|rc_|hash|salt/), 'la exportación no lleva huellas');

console.log('Límite de intentos');
const ipX = '10.9.9.9';
let last;
for (let i = 0; i < 9; i++) last = await call('POST', '/v1/auth/login', { email, key: k1 }, { ip: ipX });
ok(last.s === 429 && Number(last.h.get('retry-after')) > 0, 'tras 8 fallos → 429 con Retry-After');
r = await call('POST', '/v1/auth/login', { email, key: k3 }, { ip: '10.9.9.10' });
ok(r.s === 429, 'bloqueado también con la buena (por email) durante 15 min');
let regs = [];
for (let i = 0; i < 6; i++) regs.push((await call('POST', '/v1/auth/register', { email: 'masivo' + i + Date.now() + '@ejemplo.com', key: k1, adult: true, consent: true, consent_v: CV }, { ip: '10.8.8.8' })).s);
ok(regs.slice(0, 5).every((s) => s === 201) && regs[5] === 429, 'máximo 5 cuentas por hora desde la misma conexión');

console.log('Borrar cuenta');
r = await call('DELETE', '/v1/me', { key: k1 }, { token: tok3 });
ok(r.s === 403 || r.s === 429, 'borrar con contraseña mala → no se borra');
r = await call('GET', '/v1/me', undefined, { token: tok3 });
ok(r.s === 200, 'la cuenta sigue');

const email2 = 'borrar' + Date.now() + '@ejemplo.com', kb = await derive(email2, pw1);
r = await call('POST', '/v1/auth/register', { email: email2, key: kb, adult: true, consent: true, consent_v: CV }, { ip: '10.7.7.7' });
const tb = r.j.token;
await call('PUT', '/v1/me/profile', { alias: 'Borrable' }, { token: tb, ip: '10.7.7.7' });
r = await call('DELETE', '/v1/me', { key: kb }, { token: tb, ip: '10.7.7.7' });
ok(r.s === 200 && r.j.borrada, 'cuenta borrada');
r = await call('GET', '/v1/me', undefined, { token: tb, ip: '10.7.7.7' });
ok(r.s === 401, 'la sesión ya no existe');
r = await call('POST', '/v1/auth/login', { email: email2, key: kb }, { ip: '10.7.7.8' });
ok(r.s === 401, 'no se puede entrar');
r = await call('POST', '/v1/auth/register', { email: email2, key: kb, adult: true, consent: true, consent_v: CV }, { ip: '10.7.7.9' });
ok(r.s === 201, 'el email queda libre otra vez');

console.log(`\n${pass} correctas, ${failN} fallidas`);
process.exit(failN ? 1 : 0);
