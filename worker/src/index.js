/* ValidLance API · Fase 1: cuentas y perfil de emprendedor.
 *                  Fase 2: comunidad con feedback por créditos (ver comunidad.js).
 *
 * - Sin claves en el código. La base de datos llega como binding (env.DB).
 * - La contraseña NO viaja: el navegador envía una clave derivada (PBKDF2,
 *   600.000 vueltas) y aquí se guarda solo su huella SHA-256 con sal propia.
 * - Sesiones con token aleatorio; en la base de datos solo está su huella.
 * - Solo acepta navegadores que vengan de ALLOWED_ORIGINS.
 * - RGPD: exportar todos tus datos y borrar la cuenta entera.
 */
import { comunidad } from './comunidad.js';
import { planOut } from './planes.js';

const VERSION = '1.1.0';
const CONSENT_V = '2026-12';           // versión de la política de privacidad
const MIN = 60000, HOUR = 3600000, DAY = 86400000;
const SESSION_MS = 30 * DAY;
const MAX_BODY = 16384;

const STAGES = ['idea', 'validando', 'mvp', 'clientes', 'crecimiento'];
const MODELS = ['saas', 'trade', 'serv', 'shop', 'info', 'otro'];
const AREAS = ['tecnologia', 'producto', 'diseno', 'marketing', 'ventas', 'finanzas', 'legal', 'operaciones', 'contenido', 'datos'];
const NEEDS = AREAS.concat(['financiacion']);
const LOOKING = ['feedback', 'socio', 'mentor', 'early', 'alianza'];

const KEY_RE = /^[A-Za-z0-9_-]{43}$/;
const SLUG_RE = /^[a-z0-9_-]{1,24}$/;
const CODE_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const te = new TextEncoder();

/* ---------- utilidades ---------- */
function b64u(bytes) {
  let s = ''; for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function fromB64u(str) {
  const s = String(str).replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(s + '==='.slice((s.length + 3) % 4));
  const out = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
const rand = (n) => crypto.getRandomValues(new Uint8Array(n));
const hex = (b) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
async function sha256(...parts) {
  const chunks = parts.map((p) => (typeof p === 'string' ? te.encode(p) : p));
  const len = chunks.reduce((a, c) => a + c.length, 0);
  const buf = new Uint8Array(len); let o = 0; for (const c of chunks) { buf.set(c, o); o += c.length; }
  return new Uint8Array(await crypto.subtle.digest('SHA-256', buf));
}
function same(a, b) {               // comparación en tiempo constante
  if (a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i];
  return d === 0;
}
const hashKey = (key, salt) => sha256('vl-pw|', salt, fromB64u(key));
const hashCode = (code, salt) => sha256('vl-rc|', salt, code);
function makeCode() {               // 20 símbolos = 100 bits, en 4 grupos
  const r = rand(20); let s = '';
  for (let i = 0; i < 20; i++) { s += CODE_ABC[r[i] & 31]; if (i % 5 === 4 && i < 19) s += '-'; }
  return s;
}
const cleanCode = (c) => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 40);

function normEmail(v) {
  const e = String(v || '').trim().toLowerCase();
  if (e.length < 6 || e.length > 254) return '';
  return /^[^\s@<>()",;:]{1,64}@[a-z0-9.-]{1,190}\.[a-z]{2,24}$/.test(e) ? e : '';
}
function txt(v, max) {
  return String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}
const pick = (v, allowed) => (allowed.indexOf(v) >= 0 ? v : '');
function list(v, allowed, max) {
  if (!Array.isArray(v)) return [];
  const out = [];
  for (const x of v) { const s = String(x); if (allowed.indexOf(s) >= 0 && out.indexOf(s) < 0) out.push(s); if (out.length >= max) break; }
  return out;
}
function parseList(s) { try { const a = JSON.parse(s || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }

/* ---------- respuestas ---------- */
class HttpError extends Error {
  constructor(status, code, detail, headers) { super(detail); this.status = status; this.code = code; this.detail = detail; this.headers = headers || {}; }
}
const fail = (status, code, detail, headers) => { throw new HttpError(status, code, detail, headers); };

function respond(data, status, cors, extra) {
  return new Response(data == null ? null : JSON.stringify(data), {
    status: status || 200,
    headers: Object.assign({
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
    }, cors, extra || {}),
  });
}

function corsFor(req, env) {
  const origin = req.headers.get('Origin') || '';
  const allowed = String(env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
  const ok = !!origin && allowed.indexOf(origin) >= 0;
  const headers = { Vary: 'Origin' };
  if (ok) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Access-Control-Expose-Headers'] = 'Retry-After';
  }
  return { ok, origin, headers };
}

async function readBody(req, max) {
  max = max || MAX_BODY;
  const len = Number(req.headers.get('Content-Length') || 0);
  if (len > max) fail(413, 'too_big', 'Los datos enviados son demasiado grandes.');
  const t = await req.text();
  if (t.length > max) fail(413, 'too_big', 'Los datos enviados son demasiado grandes.');
  let b; try { b = JSON.parse(t || '{}'); } catch (e) { fail(400, 'bad_json', 'No se entendieron los datos enviados.'); }
  if (!b || typeof b !== 'object' || Array.isArray(b)) fail(400, 'bad_json', 'No se entendieron los datos enviados.');
  return b;
}

/* ---------- límites de intentos ---------- */
async function bucket(kind, value) { return kind + ':' + hex(await sha256('vl-rl|' + kind + '|', String(value))).slice(0, 32); }
async function overLimit(env, key, max, windowMs) {
  const r = await env.DB.prepare('SELECT COUNT(*) AS n FROM attempts WHERE k = ? AND at > ?').bind(key, Date.now() - windowMs).first();
  return !!(r && r.n >= max);
}
const note = (env, key) => env.DB.prepare('INSERT INTO attempts (k, at) VALUES (?, ?)').bind(key, Date.now()).run();
function tooMany(minutes) {
  fail(429, 'too_many', 'Demasiados intentos seguidos. Espera ' + minutes + ' minutos y vuelve a probar.', { 'Retry-After': String(minutes * 60) });
}
const clientIp = (req) => req.headers.get('CF-Connecting-IP') || 'local';

function sweep(env, ctx) {               // limpieza de vez en cuando
  if (Math.random() > 0.05) return;
  const now = Date.now();
  ctx.waitUntil(env.DB.batch([
    env.DB.prepare('DELETE FROM attempts WHERE at < ?').bind(now - DAY),
    env.DB.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(now),
  ]).catch(() => null));
}

/* ---------- sesiones ---------- */
async function newSession(env, userId) {
  const token = b64u(rand(32)), now = Date.now();
  const th = hex(await sha256('vl-ses|', token));
  return { token, stmt: env.DB.prepare('INSERT INTO sessions (token_hash, user_id, created_at, expires_at, last_seen) VALUES (?, ?, ?, ?, ?)').bind(th, userId, now, now + SESSION_MS, now) };
}
async function auth(req, env, ctx) {
  const m = /^Bearer ([A-Za-z0-9_-]{43})$/.exec(req.headers.get('Authorization') || '');
  if (!m) fail(401, 'no_session', 'Tu sesión ha caducado. Vuelve a entrar.');
  const th = hex(await sha256('vl-ses|', m[1]));
  const row = await env.DB.prepare(
    'SELECT s.user_id, s.expires_at, s.last_seen, u.email, u.created_at, u.consent_v, u.consent_at, u.pw_salt, u.pw_hash, u.plan, u.plan_until FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?'
  ).bind(th).first();
  const now = Date.now();
  if (!row || row.expires_at < now) fail(401, 'no_session', 'Tu sesión ha caducado. Vuelve a entrar.');
  if (now - row.last_seen > DAY) {
    ctx.waitUntil(env.DB.prepare('UPDATE sessions SET last_seen = ?, expires_at = ? WHERE token_hash = ?').bind(now, now + SESSION_MS, th).run().catch(() => null));
  }
  return { th, id: row.user_id, email: row.email, created_at: row.created_at, consent_v: row.consent_v, consent_at: row.consent_at, pw_salt: row.pw_salt, pw_hash: row.pw_hash, plan: row.plan, plan_until: row.plan_until };
}
const publicUser = (u) => ({ id: u.id, email: u.email, created_at: u.created_at, consent_v: u.consent_v, consent_at: u.consent_at });

async function checkKey(key, salt, hash) {
  if (!KEY_RE.test(String(key || ''))) return false;
  return same(await hashKey(key, fromB64u(salt)), fromB64u(hash));
}

/* ---------- perfil ---------- */
function profileOut(r) {
  if (!r) return null;
  return {
    alias: r.alias, bio: r.bio, project: r.project, pitch: r.pitch,
    sector: r.sector, stage: r.stage, model: r.model,
    skills: parseList(r.skills), needs: parseList(r.needs), looking: parseList(r.looking),
    updated_at: r.updated_at,
  };
}
function profileIn(b) {
  const sector = String(b.sector || '');
  return {
    alias: txt(b.alias, 40), bio: txt(b.bio, 200), project: txt(b.project, 80), pitch: txt(b.pitch, 240),
    sector: SLUG_RE.test(sector) ? sector : '',
    stage: pick(String(b.stage || ''), STAGES), model: pick(String(b.model || ''), MODELS),
    skills: list(b.skills, AREAS, 6), needs: list(b.needs, NEEDS, 6), looking: list(b.looking, LOOKING, 5),
  };
}
const getProfile = (env, id) => env.DB.prepare('SELECT * FROM profiles WHERE user_id = ?').bind(id).first();

/* ---------- rutas ---------- */
async function register(req, env, ctx) {
  const b = await readBody(req);
  const email = normEmail(b.email);
  if (!email) fail(422, 'email', 'Escribe un email válido.');
  if (!KEY_RE.test(String(b.key || ''))) fail(422, 'key', 'No se pudo preparar tu contraseña. Recarga la página y prueba de nuevo.');
  if (b.adult !== true) fail(422, 'adult', 'Para crear una cuenta tienes que tener 18 años o más.');
  if (b.consent !== true || b.consent_v !== CONSENT_V) fail(422, 'consent', 'Tienes que aceptar la política de privacidad (versión actual) para crear la cuenta.');

  const ipKey = await bucket('reg', clientIp(req));
  if (await overLimit(env, ipKey, 5, HOUR)) tooMany(60);
  await note(env, ipKey);

  const exists = await env.DB.prepare('SELECT 1 AS x FROM users WHERE email = ?').bind(email).first();
  if (exists) fail(409, 'email_taken', 'Ya hay una cuenta con ese email. Entra con tu contraseña o recupérala con tu código.');

  const id = hex(rand(16)), now = Date.now();
  const salt = rand(16), rcSalt = rand(16), code = makeCode();
  const pw = await hashKey(b.key, salt), rc = await hashCode(cleanCode(code), rcSalt);
  const ses = await newSession(env, id);
  try {
    await env.DB.batch([
      env.DB.prepare('INSERT INTO users (id, email, pw_salt, pw_hash, rc_salt, rc_hash, consent_v, consent_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(id, email, b64u(salt), b64u(pw), b64u(rcSalt), b64u(rc), CONSENT_V, now, now, now),
      env.DB.prepare('INSERT INTO profiles (user_id, updated_at) VALUES (?, ?)').bind(id, now),
      ses.stmt,
    ]);
  } catch (e) {
    if (/UNIQUE/i.test(String(e && e.message))) fail(409, 'email_taken', 'Ya hay una cuenta con ese email. Entra con tu contraseña o recupérala con tu código.');
    throw e;
  }
  sweep(env, ctx);
  return { status: 201, data: { token: ses.token, recovery: code, user: { id, email, created_at: now, consent_v: CONSENT_V, consent_at: now } } };
}

async function login(req, env, ctx) {
  const b = await readBody(req);
  const email = normEmail(b.email);
  if (!email || !KEY_RE.test(String(b.key || ''))) fail(401, 'bad_login', 'Email o contraseña incorrectos.');
  const emKey = await bucket('lem', email), ipKey = await bucket('lip', clientIp(req));
  if (await overLimit(env, emKey, 8, 15 * MIN) || await overLimit(env, ipKey, 40, 15 * MIN)) tooMany(15);

  const u = await env.DB.prepare('SELECT id, email, pw_salt, pw_hash, created_at, consent_v, consent_at FROM users WHERE email = ?').bind(email).first();
  const ok = u ? await checkKey(b.key, u.pw_salt, u.pw_hash) : (await hashKey(b.key, rand(16)), false);
  if (!ok) {
    await env.DB.batch([env.DB.prepare('INSERT INTO attempts (k, at) VALUES (?, ?)').bind(emKey, Date.now()), env.DB.prepare('INSERT INTO attempts (k, at) VALUES (?, ?)').bind(ipKey, Date.now())]);
    fail(401, 'bad_login', 'Email o contraseña incorrectos.');
  }
  const ses = await newSession(env, u.id);
  await ses.stmt.run();
  sweep(env, ctx);
  return { data: { token: ses.token, user: publicUser(u) } };
}

async function recover(req, env, ctx) {
  const b = await readBody(req);
  const email = normEmail(b.email), code = cleanCode(b.code);
  if (!KEY_RE.test(String(b.key || ''))) fail(422, 'key', 'No se pudo preparar tu contraseña nueva. Recarga la página y prueba de nuevo.');
  const emKey = await bucket('rem', email || '-'), ipKey = await bucket('rip', clientIp(req));
  if (await overLimit(env, emKey, 5, HOUR) || await overLimit(env, ipKey, 20, HOUR)) tooMany(60);

  const u = email ? await env.DB.prepare('SELECT id, email, rc_salt, rc_hash, created_at, consent_v, consent_at FROM users WHERE email = ?').bind(email).first() : null;
  const ok = !!u && code.length === 20 && same(await hashCode(code, fromB64u(u.rc_salt)), fromB64u(u.rc_hash));
  if (!ok) {
    await env.DB.batch([env.DB.prepare('INSERT INTO attempts (k, at) VALUES (?, ?)').bind(emKey, Date.now()), env.DB.prepare('INSERT INTO attempts (k, at) VALUES (?, ?)').bind(ipKey, Date.now())]);
    fail(401, 'bad_code', 'El email o el código de recuperación no coinciden.');
  }
  const now = Date.now(), salt = rand(16), rcSalt = rand(16), next = makeCode();
  const pw = await hashKey(b.key, salt), rc = await hashCode(cleanCode(next), rcSalt);
  const ses = await newSession(env, u.id);
  await env.DB.batch([
    env.DB.prepare('UPDATE users SET pw_salt = ?, pw_hash = ?, rc_salt = ?, rc_hash = ?, updated_at = ? WHERE id = ?').bind(b64u(salt), b64u(pw), b64u(rcSalt), b64u(rc), now, u.id),
    env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(u.id),
    ses.stmt,
  ]);
  return { data: { token: ses.token, recovery: next, user: publicUser(u) } };
}

async function needPassword(env, req, me, key) {
  const emKey = await bucket('lem', me.email);
  if (await overLimit(env, emKey, 8, 15 * MIN)) tooMany(15);
  if (!(await checkKey(key, me.pw_salt, me.pw_hash))) {
    await note(env, emKey);
    fail(403, 'bad_password', 'La contraseña no es correcta.');
  }
}

async function changePassword(req, env, ctx) {
  const me = await auth(req, env, ctx);
  const b = await readBody(req);
  await needPassword(env, req, me, b.key);
  if (!KEY_RE.test(String(b.new_key || ''))) fail(422, 'key', 'No se pudo preparar tu contraseña nueva. Recarga la página y prueba de nuevo.');
  const salt = rand(16), pw = await hashKey(b.new_key, salt), now = Date.now();
  await env.DB.batch([
    env.DB.prepare('UPDATE users SET pw_salt = ?, pw_hash = ?, updated_at = ? WHERE id = ?').bind(b64u(salt), b64u(pw), now, me.id),
    env.DB.prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash <> ?').bind(me.id, me.th),
  ]);
  return { data: { ok: true } };
}

async function logout(req, env, ctx, all) {
  const me = await auth(req, env, ctx);
  if (all) await env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(me.id).run();
  else await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(me.th).run();
  return { data: { ok: true } };
}

async function me(req, env, ctx) {
  const u = await auth(req, env, ctx);
  return { data: { user: publicUser(u), profile: profileOut(await getProfile(env, u.id)), plan: planOut(u) } };
}

async function saveProfile(req, env, ctx) {
  const u = await auth(req, env, ctx);
  const p = profileIn(await readBody(req)), now = Date.now();
  await env.DB.prepare(
    'INSERT INTO profiles (user_id, alias, bio, project, pitch, sector, stage, model, skills, needs, looking, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ' +
    'ON CONFLICT(user_id) DO UPDATE SET alias = excluded.alias, bio = excluded.bio, project = excluded.project, pitch = excluded.pitch, sector = excluded.sector, stage = excluded.stage, model = excluded.model, skills = excluded.skills, needs = excluded.needs, looking = excluded.looking, updated_at = excluded.updated_at'
  ).bind(u.id, p.alias, p.bio, p.project, p.pitch, p.sector, p.stage, p.model, JSON.stringify(p.skills), JSON.stringify(p.needs), JSON.stringify(p.looking), now).run();
  return { data: { profile: profileOut(await getProfile(env, u.id)) } };
}

async function exportData(req, env, ctx) {
  const u = await auth(req, env, ctx);
  const ses = await env.DB.prepare('SELECT created_at, last_seen, expires_at FROM sessions WHERE user_id = ? ORDER BY created_at DESC').bind(u.id).all();
  return {
    data: {
      servicio: 'ValidLance', exportado: new Date().toISOString(),
      nota: 'Estos son todos los datos que el servidor de ValidLance guarda de tu cuenta. Tu contraseña no está guardada: solo una huella cifrada que no permite recuperarla.',
      cuenta: publicUser(u),
      plan: planOut(u),
      perfil: profileOut(await getProfile(env, u.id)),
      sesiones_abiertas: (ses.results || []).map((s) => ({ creada: s.created_at, ultimo_uso: s.last_seen, caduca: s.expires_at })),
      comunidad: await COM.exportData(env, u.id),
    },
  };
}

async function deleteAccount(req, env, ctx) {
  const u = await auth(req, env, ctx);
  const b = await readBody(req);
  await needPassword(env, req, u, b.key);
  await env.DB.batch(COM.deleteStatements(env, u.id, Date.now()).concat([
    env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(u.id),
    env.DB.prepare('DELETE FROM profiles WHERE user_id = ?').bind(u.id),
    env.DB.prepare('DELETE FROM users WHERE id = ?').bind(u.id),
  ]));
  return { data: { ok: true, borrada: true } };
}

const COM = comunidad({ auth, readBody, fail, tooMany, txt, pick, list, parseList, hex, rand, bucket, overLimit, note, SLUG_RE, STAGES, MODELS, DAY, HOUR });

const ROUTES = Object.assign({
  'POST /v1/auth/register': register,
  'POST /v1/auth/login': login,
  'POST /v1/auth/recover': recover,
  'POST /v1/auth/password': changePassword,
  'POST /v1/auth/logout': (r, e, c) => logout(r, e, c, false),
  'POST /v1/auth/logout-all': (r, e, c) => logout(r, e, c, true),
  'GET /v1/me': me,
  'PUT /v1/me/profile': saveProfile,
  'GET /v1/me/export': exportData,
  'DELETE /v1/me': deleteAccount,
}, COM.routes);
const PARAM_ROUTES = COM.paramRoutes;   // [método, expresión, función(req, env, ctx, id)]

function findRoute(method, path) {
  const h = ROUTES[method + ' ' + path];
  if (h) return { h };
  for (const [m, re, fn] of PARAM_ROUTES) {
    const r = re.exec(path);
    if (r && m === method) return { h: (req, env, ctx) => fn(req, env, ctx, r[1]) };
  }
  const known = Object.keys(ROUTES).some((k) => k.split(' ')[1] === path) || PARAM_ROUTES.some((x) => x[1].test(path));
  return { known };
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';
    const cors = corsFor(req, env);

    if (req.method === 'OPTIONS') {
      if (!cors.ok) return new Response(null, { status: 403, headers: { Vary: 'Origin' } });
      return new Response(null, {
        status: 204,
        headers: Object.assign({
          'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization',
          'Access-Control-Max-Age': '600',
        }, cors.headers),
      });
    }

    if (path === '/health' || path === '/') {
      return respond({ status: 'ok', service: 'validlance-api', version: VERSION, consent_v: CONSENT_V, db: !!env.DB }, 200, cors.headers);
    }

    // Desde un navegador, solo la web de ValidLance.
    if (!cors.ok) return respond({ error: 'origin', detail: 'Este servidor solo atiende a la web de ValidLance.' }, 403, cors.headers);

    const route = findRoute(req.method, path), handler = route.h;
    if (!handler) {
      const known = route.known;
      return respond({ error: known ? 'method' : 'not_found', detail: 'Esta dirección no existe.' }, known ? 405 : 404, cors.headers);
    }
    if (!env.DB) return respond({ error: 'no_db', detail: 'El servidor no tiene la base de datos conectada.' }, 503, cors.headers);

    try {
      const out = await handler(req, env, ctx);
      return respond(out.data, out.status || 200, cors.headers);
    } catch (e) {
      if (e instanceof HttpError) return respond({ error: e.code, detail: e.detail }, e.status, cors.headers, e.headers);
      console.error('error', e && e.message);
      return respond({ error: 'server', detail: 'Error del servidor. Prueba de nuevo en un momento.' }, 500, cors.headers);
    }
  },
};

