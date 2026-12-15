// Pruebas de la comunidad (Fase 2) contra «wrangler dev».
// Uso: node test/comunidad.test.mjs http://127.0.0.1:8787 http://127.0.0.1:8765 [carpeta-de-la-base-local]
// Con la carpeta de la base local (--persist-to) también prueba los planes y el tope del mes.
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';

const API = process.argv[2] || 'http://127.0.0.1:8787';
const ORIGIN = process.argv[3] || 'http://127.0.0.1:8765';
const DB_DIR = process.argv[4] || '';
let pass = 0, failN = 0;
const ok = (cond, msg) => { if (cond) { pass++; console.log('  ✔', msg); } else { failN++; console.log('  ✘', msg); } };

let ipN = 0;
async function call(method, path, body, opt = {}) {
  const h = { Origin: ORIGIN, 'CF-Connecting-IP': opt.ip || '10.9.9.9' };
  if (body !== undefined) h['Content-Type'] = 'application/json';
  if (opt.token) h.Authorization = 'Bearer ' + opt.token;
  const r = await fetch(API + path, { method, headers: h, body: body === undefined ? undefined : (typeof body === 'string' ? body : JSON.stringify(body)) });
  let j = null; try { j = await r.json(); } catch (e) {}
  return { s: r.status, j };
}
const run = Date.now().toString(36);
async function user(name, sector) {
  const email = name.toLowerCase() + '.' + run + '@ejemplo.com';
  const key = randomBytes(32).toString('base64url');            // la clave real la deriva el navegador; aquí basta una de 43 caracteres
  const r = await call('POST', '/v1/auth/register', { email, key, adult: true, consent: true, consent_v: '2026-12' }, { ip: '10.8.' + (++ipN) + '.1' });
  if (r.s !== 201) throw new Error('registro ' + name + ': ' + r.s + ' ' + JSON.stringify(r.j));
  const u = { name, email, key, token: r.j.token };
  await call('PUT', '/v1/me/profile', { alias: name, sector: sector || 'tecnologia', stage: 'validando' }, { token: u.token });
  return u;
}
function d1(sql) {
  const W = process.env.WRANGLER || 'npx wrangler';
  const [bin, ...pre] = W.split(' ');
  return execFileSync(bin, pre.concat(['d1', 'execute', 'validlance', '--local', '--persist-to', DB_DIR, '--command', sql]), { stdio: 'pipe', env: Object.assign({}, process.env, { WRANGLER_SEND_METRICS: 'false', WRANGLER_HIDE_BANNER: 'true' }) }).toString();
}
const QUESTIONS = [
  { id: 'q1', text: '¿Con qué frecuencia tienes este problema?', type: 'choice', required: true, options: ['Todos los días', 'Cada semana', 'Casi nunca'] },
  { id: 'q2', text: '¿Qué probabilidad hay de que lo uses?', type: 'scale', min: 1, max: 10, required: true, lowLabel: 'Nada', highLabel: 'Mucho' },
  { id: 'q3', text: '¿Qué herramienta usas hoy?', type: 'text' },
  { id: 'q4', text: 'Déjanos tu email', type: 'email', required: true },
  { id: 'q5', text: '¿Qué te importa más?', type: 'multi', options: ['Precio', 'Rapidez', 'Soporte'] },
];
const LANDING = '<!doctype html><html><head><meta http-equiv="refresh" content="0;url=https://malo.example"><link rel="stylesheet" href="https://cdn.example/x.css">' +
  '<style>@import url("https://x.example/a.css"); .h{background:url(https://tracker.example/p.gif)} .ok{background:url(data:image/png;base64,iVBOR)}</style></head>' +
  '<body><h1 onclick="alert(1)">Huerto Vecinal</h1><a href="https://fuera.example">fuera</a><a href="#encuesta">ir</a>' +
  '<img src="https://tracker.example/pixel.gif"><img src="data:image/png;base64,iVBORw0KGgo=">' +
  '<form action="https://script.google.com/macros/s/SECRETO/exec"><input name="e"></form><script>var ENDPOINT="https://hooks.example/abc"</script>' +
  '<iframe src="https://x.example"></iframe><a href="javascript:alert(1)">x</a></body></html>';
const GOOD = (extra) => Object.assign({ verdict: 'yes', ratings: { clarity: 4, interest: 5, price: 3, otra: 9 }, text: 'Me convence la idea, pero cambiaría el titular para que se entienda a quién va dirigido.', answers: { q1: 'Cada semana', q2: 8, q3: 'Una hoja de cálculo', q4: 'yo@robado.com', q5: ['Precio', 'Rapidez'] } }, extra || {});
const pub = (u, extra) => call('POST', '/v1/community/posts', Object.assign({ name: 'Proyecto de ' + u.name, pitch: 'Una frase para ' + u.name, sector: 'tecnologia', stage: 'validando', model: 'saas', ask: ['valor', 'precio', 'malo'], questions: QUESTIONS.slice(0, 2), landingHtml: '<h1>' + u.name + '</h1>' }, extra || {}), { token: u.token });

console.log('Planes');
let r = await call('GET', '/v1/plans');
ok(r.s === 200 && r.j.plans.length === 3 && r.j.plans[0].id === 'free' && r.j.plans[0].available && !r.j.plans[1].available, 'tres planes; solo Gratis disponible');
ok(r.j.credits.welcome === 3 && r.j.credits.give === 1 && r.j.credits.receive === 1 && r.j.credits.min_text === 40, 'reglas de créditos publicadas');
ok(r.j.plans[1].limits.projects > r.j.plans[0].limits.projects && r.j.plans[1].limits.fb_month > r.j.plans[0].limits.fb_month, 'Pro tiene más proyectos y más opiniones al mes');

console.log('Acceso');
r = await call('GET', '/v1/community/posts');
ok(r.s === 401, 'sin sesión no se ve la comunidad');
const A = await user('Ana'), B = await user('Beto'), C = await user('Carla', 'salud'), D = await user('Dani'), E = await user('Eva');
r = await call('GET', '/v1/me', undefined, { token: A.token });
ok(r.s === 200 && r.j.plan && r.j.plan.id === 'free', '/v1/me dice el plan: Gratis');
r = await call('GET', '/v1/community/me', undefined, { token: A.token });
ok(r.s === 200 && r.j.credits === 3 && r.j.limits.projects === 1 && r.j.limits.fb_month === 10 && r.j.posts.length === 0, 'al entrar: 3 créditos de bienvenida y límites del plan');
r = await call('GET', '/v1/community/me', undefined, { token: A.token });
ok(r.j.credits === 3, 'la bienvenida no se repite');

console.log('Publicar');
r = await pub(A, { questions: QUESTIONS, landingHtml: LANDING, metrics: { visits: 120, regs: 14, conv: 14 / 120, raro: 5 }, landingUrl: 'https://huerto.example' });
ok(r.s === 201 && /^[a-f0-9]{24}$/.test(r.j.id), 'Ana publica su proyecto');
const PA = r.j.id;
r = await call('GET', '/v1/community/posts/' + PA + '/landing', undefined, { token: B.token });
const html = (r.j && r.j.html) || '';
ok(r.s === 200 && html.includes('Huerto Vecinal'), 'la landing se puede ver');
ok(!/script|onclick|ENDPOINT|SECRETO|tracker\.example|fuera\.example|malo\.example|cdn\.example|x\.example|javascript:|<iframe|@import|http-equiv/i.test(html), 'la landing se guarda sin scripts, sin enlaces externos ni direcciones de formularios');
ok(html.includes('data:image/png') && html.includes('href="#encuesta"'), 'se conservan imágenes incrustadas y enlaces internos');
r = await call('GET', '/v1/community/posts/' + PA, undefined, { token: B.token });
ok(r.s === 200 && r.j.survey.length === 4 && !r.j.survey.some((q) => q.type === 'email') && r.j.survey[0].id === 'q1', 'la encuesta llega sin la pregunta de email');
ok(r.j.ask.join() === 'valor,precio' && r.j.metrics.visits === 120 && r.j.metrics.conv === 0.1167 && !('raro' in r.j.metrics), 'datos limpios: peticiones y métricas válidas');
ok(!JSON.stringify(r.j).includes(A.email) && !('user_id' in r.j), 'no se ve el email ni el id de la autora');
r = await pub(A);
ok(r.s === 403 && r.j.error === 'plan_limit' && /Gratis permite 1/.test(r.j.detail), 'plan Gratis: un solo proyecto publicado');
r = await pub(A, { id: PA, questions: QUESTIONS, landingHtml: LANDING, name: 'Huerto Vecinal' });
ok(r.s === 200 && r.j.id === PA, 'Ana actualiza su publicación');
r = await pub(B, { id: PA });
ok(r.s === 403 && r.j.error === 'not_yours', 'nadie puede cambiar el proyecto de otra persona');
r = await pub(B, { landingUrl: 'http://inseguro.example' });
ok(r.s === 422 && r.j.error === 'url', 'la dirección de la landing debe ser https');
r = await pub(B, { landingHtml: '<p>' + 'x'.repeat(310000) + '</p>' });
ok(r.s === 413, 'landing demasiado grande → aviso');
r = await pub(B, { name: 'x' });
ok(r.s === 422 && r.j.error === 'name', 'sin nombre no se publica');

console.log('Muro');
r = await call('GET', '/v1/community/posts', undefined, { token: B.token });
let it = r.j.items.find((x) => x.id === PA);
ok(r.s === 200 && it && !it.own && !it.done && it.author.alias === 'Ana' && it.feedback.n === 0 && it.questions === 4, 'Beto ve el proyecto de Ana con su alias');
ok(!JSON.stringify(r.j).includes('@ejemplo.com') && !('user_id' in it), 'el muro no muestra emails ni ids de usuario');
r = await call('GET', '/v1/community/posts', undefined, { token: A.token });
it = r.j.items.find((x) => x.id === PA);
ok(it && it.own && it.paused === '', 'Ana ve su proyecto marcado como suyo y activo');

console.log('Opinar');
const fbB = (extra, u, id) => call('POST', '/v1/community/posts/' + (id || PA) + '/feedback', GOOD(extra), { token: (u || B).token });
r = await fbB({ text: 'Muy bien' });
ok(r.s === 422 && r.j.error === 'text' && /40/.test(r.j.detail), 'comentario de menos de 40 caracteres → aviso');
r = await fbB({ answers: { q2: 8 } });
ok(r.s === 422 && r.j.error === 'survey', 'sin responder las preguntas obligatorias → aviso');
r = await fbB({ answers: { q1: 'Otra cosa', q2: 8 } });
ok(r.s === 422 && r.j.error === 'survey', 'opción que no existe → aviso');
r = await fbB({ answers: { q1: 'Cada semana', q2: 11 } });
ok(r.s === 422 && r.j.error === 'survey', 'escala fuera de rango → aviso');
r = await fbB({ verdict: 'quizas' });
ok(r.s === 422 && r.j.error === 'verdict', 'veredicto no válido → aviso');
r = await fbB({}, A);
ok(r.s === 403 && r.j.error === 'own', 'no puedes opinar sobre tu propio proyecto');
r = await fbB();
ok(r.s === 201 && r.j.earned === 1 && r.j.credits === 4, 'Beto opina: gana 1 crédito (tiene 4)');
const FB1 = r.j.id;
r = await fbB();
ok(r.s === 409 && r.j.error === 'duplicate', 'una sola opinión por persona y proyecto');
r = await call('GET', '/v1/community/me', undefined, { token: A.token });
ok(r.j.credits === 2 && r.j.unread === 1 && r.j.usage.fb_month === 1 && r.j.posts[0].unread === 1, 'Ana: −1 crédito (tiene 2) y 1 opinión nueva');
r = await call('GET', '/v1/community/posts/' + PA + '/feedback', undefined, { token: B.token });
ok(r.s === 403, 'solo la autora ve las opiniones de su proyecto');
r = await call('GET', '/v1/community/posts/' + PA + '/feedback', undefined, { token: A.token });
let f = r.j.items && r.j.items[0];
ok(r.s === 200 && r.j.items.length === 1 && f.new && f.sameSector && f.author.alias === 'Beto', 'Ana ve la opinión nueva, de su mismo sector');
ok(f.answers.q1 === 'Cada semana' && f.answers.q2 === 8 && f.answers.q5.join() === 'Precio,Rapidez' && !('q4' in f.answers) && !JSON.stringify(r.j).includes('robado'), 'respuestas guardadas; el email nunca se guarda');
ok(f.ratings.clarity === 4 && !('otra' in f.ratings) && r.j.survey.length === 4, 'notas válidas y encuesta para el resumen');
r = await call('GET', '/v1/community/me', undefined, { token: A.token });
ok(r.j.unread === 0, 'tras verlas ya no cuentan como nuevas');
r = await call('GET', '/v1/community/posts', undefined, { token: B.token });
it = r.j.items.find((x) => x.id === PA);
ok(it && it.done && it.feedback.n === 1 && it.feedback.yes === 1, 'Beto ve que ya opinó (1 opinión, 1 «sí»)');

console.log('Útil');
r = await call('POST', '/v1/community/feedback/' + FB1 + '/helpful', {}, { token: B.token });
ok(r.s === 403, 'solo la autora marca opiniones como útiles');
r = await call('POST', '/v1/community/feedback/' + FB1 + '/helpful', {}, { token: A.token });
ok(r.s === 200 && r.j.ok, 'Ana marca la opinión de Beto como útil');
r = await call('POST', '/v1/community/feedback/' + FB1 + '/helpful', {}, { token: A.token });
ok(r.s === 200 && r.j.already, 'marcar dos veces no suma dos veces');
r = await call('GET', '/v1/community/me', undefined, { token: B.token });
ok(r.j.credits === 5, 'Beto recibe +1 extra por opinión útil (tiene 5)');

console.log('Pausa sin créditos');
r = await fbB({}, C); ok(r.s === 201, 'Carla opina sobre Ana');
r = await fbB({}, D); ok(r.s === 201, 'Dani opina sobre Ana');
r = await call('GET', '/v1/community/me', undefined, { token: A.token });
ok(r.j.credits === 0 && r.j.posts[0].status === 'credits', 'Ana se queda sin créditos: su proyecto queda en pausa');
r = await call('GET', '/v1/community/posts', undefined, { token: E.token });
ok(!r.j.items.some((x) => x.id === PA), 'Eva ya no ve el proyecto de Ana para opinar');
r = await fbB({}, E);
ok(r.s === 409 && r.j.error === 'paused', 'opinar sobre un proyecto en pausa → aviso');
r = await call('GET', '/v1/community/posts', undefined, { token: C.token });
ok(r.j.items.some((x) => x.id === PA && x.done), 'quien ya opinó lo sigue viendo como «ya opinaste»');
r = await pub(B);
const PB = r.j.id;
ok(r.s === 201, 'Beto publica su proyecto');
r = await fbB({}, A, PB);
ok(r.s === 201 && r.j.credits === 1, 'Ana opina sobre Beto y recupera 1 crédito');
r = await call('GET', '/v1/community/posts', undefined, { token: E.token });
ok(r.j.items.some((x) => x.id === PA), 'el proyecto de Ana vuelve al muro');

console.log('Orden del muro');
r = await call('GET', '/v1/community/posts', undefined, { token: D.token });
const ids = r.j.items.map((x) => x.id), iA = ids.indexOf(PA), iB = ids.indexOf(PB);
ok(iB >= 0 && iA > iB, 'primero lo que aún puedes opinar; lo ya opinado va al final');

console.log('Tope de créditos al día');
const posters = [];
for (let i = 0; i < 6; i++) { const u = await user('Autor' + i); posters.push(u); const p = await pub(u); u.post = p.j.id; }
const R = await user('Rita');
const earned = [];
for (const u of posters) { const x = await fbB({}, R, u.post); earned.push(x.j && x.j.earned); }
ok(earned.slice(0, 5).every((e) => e === 1) && earned[5] === 0, 'solo 5 opiniones al día suman créditos (la 6.ª se guarda, sin crédito)');
r = await call('GET', '/v1/community/me', undefined, { token: R.token });
ok(r.j.credits === 8 && r.j.usage.earned_today === 5, 'Rita: 3 de bienvenida + 5 ganados');

console.log('Denuncias');
r = await call('POST', '/v1/community/reports', { kind: 'post', id: PB, reason: 'spam' }, { token: B.token });
ok(r.s === 403 && r.j.error === 'own', 'no puedes denunciar tu propio proyecto');
r = await call('POST', '/v1/community/reports', { kind: 'person', id: PB, reason: 'spam' }, { token: C.token });
ok(r.s === 422, 'denunciar perfiles aún no existe (Fase 4)');
for (const u of [C, C, D]) await call('POST', '/v1/community/reports', { kind: 'post', id: PB, reason: 'spam' }, { token: u.token });
r = await call('GET', '/v1/community/posts', undefined, { token: C.token });
ok(!r.j.items.some((x) => x.id === PB), 'quien denuncia deja de ver ese proyecto');
r = await call('GET', '/v1/community/posts', undefined, { token: E.token });
ok(r.j.items.some((x) => x.id === PB), 'con 2 denuncias (una repetida no cuenta) sigue visible para los demás');
await call('POST', '/v1/community/reports', { kind: 'post', id: PB, reason: 'falso' }, { token: E.token });
r = await call('GET', '/v1/community/posts', undefined, { token: A.token });
ok(!r.j.items.some((x) => x.id === PB), 'con 3 denuncias de personas distintas se oculta solo');
r = await call('GET', '/v1/community/me', undefined, { token: B.token });
ok(r.j.posts[0].status === 'reported', 'Beto ve que su proyecto está oculto por denuncias');
r = await fbB({}, R, PB);
ok(r.s === 404, 'no se puede opinar sobre un proyecto oculto');
r = await call('GET', '/v1/community/posts/' + PA + '/feedback', undefined, { token: A.token });
const fC = r.j.items.find((x) => x.author.alias === 'Carla');
r = await call('POST', '/v1/community/reports', { kind: 'feedback', id: fC.id, reason: 'spam' }, { token: B.token });
ok(r.s === 403, 'solo la autora del proyecto denuncia opiniones recibidas');
r = await call('POST', '/v1/community/reports', { kind: 'feedback', id: fC.id, reason: 'spam' }, { token: A.token });
ok(r.s === 201, 'Ana denuncia una opinión');
r = await call('GET', '/v1/community/posts/' + PA + '/feedback', undefined, { token: A.token });
ok(r.j.items.length === 2 && !r.j.items.some((x) => x.id === fC.id), 'la opinión denunciada desaparece de su panel');

console.log('Direcciones');
r = await call('GET', '/v1/community/posts/nope', undefined, { token: A.token });
ok(r.s === 404, 'id con formato malo → 404');
r = await call('GET', '/v1/community/posts/' + 'a'.repeat(24), undefined, { token: A.token });
ok(r.s === 404, 'proyecto que no existe → 404');
r = await call('PUT', '/v1/community/posts/' + PA, {}, { token: A.token });
ok(r.s === 405, 'método no permitido → 405');
r = await call('DELETE', '/v1/community/posts/' + PA, undefined, { token: B.token });
ok(r.s === 403, 'nadie puede retirar el proyecto de otra persona');

console.log('RGPD');
r = await call('GET', '/v1/me/export', undefined, { token: A.token });
const ex = r.j && r.j.comunidad;
ok(r.s === 200 && ex && ex.creditos.saldo === 1 && ex.proyectos_publicados.length === 1 && ex.proyectos_publicados[0].landing_html.includes('Huerto'), 'la descarga incluye créditos, proyecto y landing');
ok(ex.opiniones_dadas.length === 1 && ex.opiniones_recibidas.length === 3 && r.j.plan.id === 'free', 'incluye opiniones dadas y recibidas, y el plan');
ok(!JSON.stringify(r.j).includes(B.email) && !JSON.stringify(ex.opiniones_recibidas).includes('Beto'), 'no incluye datos de quien opinó');
r = await call('DELETE', '/v1/me', { key: D.key }, { token: D.token });
ok(r.s === 200, 'Dani borra su cuenta');
r = await call('GET', '/v1/community/me', undefined, { token: A.token });
ok(r.j.credits === 2, 'Ana recupera el crédito de la opinión de Dani');
r = await call('GET', '/v1/community/posts/' + PA + '/feedback', undefined, { token: A.token });
ok(!r.j.items.some((x) => x.author.alias === 'Dani'), 'la opinión de Dani se borra con su cuenta');
r = await call('DELETE', '/v1/me', { key: A.key }, { token: A.token });
ok(r.s === 200, 'Ana borra su cuenta');
r = await call('GET', '/v1/community/posts', undefined, { token: E.token });
ok(!r.j.items.some((x) => x.id === PA), 'su proyecto desaparece del muro');
r = await call('GET', '/v1/me/export', undefined, { token: B.token });
ok(r.j.comunidad.opiniones_dadas.every((x) => x.proyecto !== 'Huerto Vecinal'), 'y con él las opiniones que recibió');
r = await call('DELETE', '/v1/community/posts/' + posters[0].post, undefined, { token: posters[0].token });
ok(r.s === 200, 'retirar tu proyecto del muro');
r = await call('DELETE', '/v1/community/posts/' + posters[0].post, undefined, { token: posters[0].token });
ok(r.s === 200, 'retirarlo otra vez no da error');

if (DB_DIR) {
  console.log('Planes (con la base local)');
  const P = await user('Pablo');
  await pub(P);
  d1("UPDATE users SET plan = 'pro', plan_until = NULL WHERE email = '" + P.email + "'");
  r = await call('GET', '/v1/community/me', undefined, { token: P.token });
  ok(r.j.plan.id === 'pro' && r.j.limits.projects === 3 && r.j.limits.metrics === 'full' && r.j.credits === 3, 'plan Pro: más límites, mismos créditos');
  r = await pub(P, { name: 'Segundo proyecto' });
  ok(r.s === 201, 'con Pro puede publicar un segundo proyecto');
  d1("UPDATE users SET plan_until = 1 WHERE email = '" + P.email + "'");
  r = await call('GET', '/v1/community/me', undefined, { token: P.token });
  ok(r.j.plan.id === 'free', 'un plan caducado vuelve a Gratis');
  // tope del mes: 10 opiniones recibidas en el plan Gratis aunque tenga créditos
  const M = await user('Marta'); const pm = await pub(M);
  d1("INSERT INTO credits (user_id, delta, reason, ref, at) SELECT id, 20, 'welcome', 'prueba', 1 FROM users WHERE email = '" + M.email + "'");
  d1(Array.from({ length: 10 }, () => "INSERT INTO credits (user_id, delta, reason, ref, at) SELECT id, -1, 'receive', 'prueba', " + Date.now() + " FROM users WHERE email = '" + M.email + "'").join('; '));
  r = await call('GET', '/v1/community/me', undefined, { token: M.token });
  ok(r.j.credits > 0 && r.j.usage.fb_month === 10 && r.j.posts[0].status === 'month', 'al llegar a 10 opiniones en el mes, el proyecto se pausa aunque tenga créditos');
  r = await fbB({}, R, pm.j.id);
  ok(r.s === 409 && r.j.error === 'paused', 'nadie puede opinar hasta el mes siguiente (o con un plan con más cupo)');
}

console.log(`\n${pass} correctas, ${failN} fallos`);
process.exit(failN ? 1 : 0);
