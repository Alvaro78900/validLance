/* ValidLance API · Fase 2: comunidad con feedback por créditos.
 *
 * - Publicas tu proyecto (landing + encuesta) y otros lo prueban y opinan.
 * - Créditos: das una opinión completa → +1; recibes una → −1. Con 0
 *   créditos (o al llegar al tope del mes de tu plan) tu proyecto queda en
 *   pausa: no sale en el muro de los demás hasta que vuelvas a opinar.
 * - Funciona sin estar conectados a la vez: todo queda guardado y el autor
 *   ve las opiniones nuevas cuando vuelve.
 * - Pagar nunca da opiniones sin darlas: el plan solo cambia topes.
 * - La landing se guarda limpia (sin scripts, sin enlaces externos ni
 *   direcciones de formularios) y la app la muestra además en un marco aislado.
 */
import { CREDITS, planOf, planOut, limitsOut, publicPlans } from './planes.js';

const VERDICTS = ['yes', 'maybe', 'no'];
const RATINGS = ['clarity', 'interest', 'price'];
const ASKS = ['valor', 'precio', 'landing', 'publico', 'marca'];
const REASONS = ['spam', 'falso', 'rentabilidad', 'personal', 'otro'];
const QTYPES = ['choice', 'multi', 'scale', 'text'];   // las preguntas de email no se piden nunca aquí
const ID = '([a-f0-9]{24})';
const ID_RE = /^[a-f0-9]{24}$/;
const QID_RE = /^[A-Za-z0-9_-]{1,16}$/;
const MAX_POST_BODY = 450000;     // la landing viaja dentro
const MAX_LANDING = 300000;
const HIDE_AT = 3;                // denuncias de personas distintas para ocultar un proyecto

export function comunidad(h) {
  const { auth, readBody, fail, tooMany, txt, pick, list, parseList, hex, rand, bucket, overLimit, note, SLUG_RE, STAGES, MODELS, DAY, HOUR } = h;

  /* ---------- utilidades ---------- */
  const newId = () => hex(rand(12));
  const monthStart = (now) => { const d = new Date(now); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1); };
  function parseObj(s, dflt) { try { const o = JSON.parse(s); return o && typeof o === 'object' && !Array.isArray(o) ? o : dflt; } catch (e) { return dflt; } }

  async function balance(env, uid) {
    const r = await env.DB.prepare('SELECT COALESCE(SUM(delta), 0) AS b FROM credits WHERE user_id = ?').bind(uid).first();
    return r ? r.b : 0;
  }
  function ensureWelcome(env, uid, now) {
    return env.DB.prepare("INSERT INTO credits (user_id, delta, reason, ref, at) SELECT ?, ?, 'welcome', '', ? WHERE NOT EXISTS (SELECT 1 FROM credits WHERE user_id = ? AND reason = 'welcome')")
      .bind(uid, CREDITS.welcome, now, uid).run();
  }
  async function receivedThisMonth(env, uid, now) {   // por el libro de créditos: retirar y volver a publicar no reinicia el cupo
    const r = await env.DB.prepare("SELECT COUNT(*) AS n FROM credits WHERE user_id = ? AND reason = 'receive' AND at >= ?").bind(uid, monthStart(now)).first();
    return r ? r.n : 0;
  }
  async function earnedToday(env, uid, now) {
    const r = await env.DB.prepare("SELECT COUNT(*) AS n FROM credits WHERE user_id = ? AND reason = 'give' AND at > ?").bind(uid, now - DAY).first();
    return r ? r.n : 0;
  }
  function pauseOf(hidden, credits, month, plan) {
    if (hidden) return 'reported';
    if (credits < CREDITS.receive) return 'credits';
    if (plan.fb_month != null && month >= plan.fb_month) return 'month';
    return '';
  }

  /* ---------- limpieza de lo que llega ---------- */
  function cleanQuestions(v) {
    if (!Array.isArray(v)) return [];
    const out = [], ids = [];
    for (const q of v.slice(0, 20)) {
      if (out.length >= 12) break;
      if (!q || typeof q !== 'object') continue;
      const type = pick(String(q.type || ''), QTYPES);
      if (!type) continue;
      const text = txt(q.text, 200);
      if (text.length < 3) continue;
      let id = QID_RE.test(String(q.id || '')) ? String(q.id) : 'q' + (out.length + 1);
      while (ids.indexOf(id) >= 0) id += 'b';
      const item = { id, type, text, required: q.required === true };
      if (q.m) item.m = txt(q.m, 40);
      if (type === 'choice' || type === 'multi') {
        const opts = [];
        if (Array.isArray(q.options)) for (const o of q.options) { const s = txt(o, 100); if (s && opts.indexOf(s) < 0) opts.push(s); if (opts.length >= 8) break; }
        if (opts.length < 2) continue;
        item.options = opts;
      } else if (type === 'scale') {
        const min = q.min === 0 ? 0 : 1;
        const max = Number.isInteger(q.max) ? Math.max(min + 2, Math.min(10, q.max)) : 10;
        item.min = min; item.max = max;
        item.lowLabel = txt(q.lowLabel, 40); item.highLabel = txt(q.highLabel, 40);
      }
      ids.push(id); out.push(item);
    }
    return out;
  }

  function cleanAnswers(qs, a) {
    a = a && typeof a === 'object' && !Array.isArray(a) ? a : {};
    const bad = () => fail(422, 'survey', 'Una respuesta de la encuesta no es válida. Vuelve a elegirla.');
    const out = {};
    for (const q of qs) {
      const v = a[q.id];
      const empty = v == null || v === '' || (Array.isArray(v) && !v.length);
      if (empty) { if (q.required) fail(422, 'survey', 'Responde las preguntas obligatorias de la encuesta (las marcadas con *).'); continue; }
      if (q.type === 'choice') {
        const s = typeof v === 'number' ? q.options[v] : txt(v, 100);
        if (q.options.indexOf(s) < 0) bad();
        out[q.id] = s;
      } else if (q.type === 'multi') {
        if (!Array.isArray(v)) bad();
        const sel = [];
        for (const x of v.slice(0, 8)) { const s = typeof x === 'number' ? q.options[x] : txt(x, 100); if (q.options.indexOf(s) < 0) bad(); if (sel.indexOf(s) < 0) sel.push(s); }
        out[q.id] = sel;
      } else if (q.type === 'scale') {
        const n = Number(v);
        if (!Number.isInteger(n) || n < q.min || n > q.max) bad();
        out[q.id] = n;
      } else if (q.type === 'text') {
        const s = txt(v, 300);
        if (!s) { if (q.required) fail(422, 'survey', 'Responde las preguntas obligatorias de la encuesta (las marcadas con *).'); continue; }
        out[q.id] = s;
      }
    }
    return out;
  }

  function cleanMetrics(m) {
    if (!m || typeof m !== 'object' || Array.isArray(m)) return null;
    const n = (x, max) => { const v = Number(x); return x !== null && x !== '' && Number.isFinite(v) && v >= 0 && v <= max ? v : null; };
    const out = {};
    const vi = n(m.visits, 1e7); if (vi != null) out.visits = Math.round(vi);
    const re = n(m.regs, 1e7); if (re != null) out.regs = Math.round(re);
    const co = n(m.conv, 1); if (co != null) out.conv = Math.round(co * 10000) / 10000;
    return Object.keys(out).length ? out : null;
  }

  // Igual que hace la app al mostrarla, pero ya en el servidor: nada que se ejecute ni que llame fuera.
  function cleanLanding(html) {
    let s = String(html == null ? '' : html);
    if (!s.trim()) return '';
    s = s.replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<script[\s\S]*?<\/script\s*>/gi, '').replace(/<\/?script\b[^>]*>/gi, '')
      .replace(/<(iframe|frame|frameset|object|embed|applet|link|base|meta|portal)\b[^>]*>/gi, '')
      .replace(/<\/(iframe|frame|frameset|object|embed|applet|portal)\s*>/gi, '')
      .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
      .replace(/\s(src|srcset|poster|background|action|formaction|data|href|xlink:href|ping|manifest|lowsrc|dynsrc)\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, (m, attr, v) => {
        const val = v.replace(/^["']|["']$/g, '').trim(), a = attr.toLowerCase();
        if (/^(src|srcset|poster|background)$/.test(a) && /^data:image\//i.test(val)) return m;
        if (a === 'href' && val.charAt(0) === '#') return m;
        return '';
      })
      .replace(/@import[^;]*;?/gi, '')
      .replace(/url\(\s*(['"]?)(?!data:image\/)[^)]*\)/gi, 'none')
      .replace(/(java|vb)script\s*:/gi, '');
    if (s.length > MAX_LANDING) fail(413, 'too_big', 'Tu landing es demasiado grande para publicarla (máximo 300 KB). Quita imágenes pesadas y vuelve a probar.');
    return s;
  }

  function postOut(r, meId) {
    return {
      id: r.id, name: r.name, pitch: r.pitch, sector: r.sector, stage: r.stage, model: r.model,
      ask: parseList(r.ask).filter((x) => ASKS.indexOf(x) >= 0),
      metrics: parseObj(r.metrics, null),
      landingUrl: r.landing_url || '', hasLanding: !!r.has_landing,
      at: r.updated_at,
      author: { alias: r.alias || '', sector: r.author_sector || '' },
      feedback: { n: r.n || 0, yes: r.yes || 0 },
      questions: parseList(r.questions).length,
      own: r.user_id === meId, done: !!r.done,
    };
  }

  /* ---------- rutas ---------- */
  async function plans() { return { data: { plans: publicPlans(), credits: CREDITS } }; }

  async function communityMe(req, env, ctx) {
    const me = await auth(req, env, ctx), now = Date.now();
    await ensureWelcome(env, me.id, now);
    const plan = planOf(me, now);
    const [bal, month, today, posts] = await Promise.all([
      balance(env, me.id), receivedThisMonth(env, me.id, now), earnedToday(env, me.id, now),
      env.DB.prepare('SELECT p.id, p.name, p.hidden, p.updated_at, ' +
        '(SELECT COUNT(*) FROM feedback f WHERE f.post_id = p.id AND f.hidden = 0) AS n, ' +
        '(SELECT COUNT(*) FROM feedback f WHERE f.post_id = p.id AND f.hidden = 0 AND f.created_at > p.seen_at) AS unread ' +
        'FROM posts p WHERE p.user_id = ? ORDER BY p.updated_at DESC').bind(me.id).all(),
    ]);
    const items = (posts.results || []).map((p) => ({ id: p.id, name: p.name, n: p.n, unread: p.unread, at: p.updated_at, status: pauseOf(p.hidden, bal, month, plan) }));
    return {
      data: {
        plan: planOut(me, now), limits: limitsOut(plan), rules: CREDITS, credits: bal,
        usage: { projects: items.length, fb_month: month, earned_today: today },
        posts: items, unread: items.reduce((a, p) => a + p.unread, 0),
      },
    };
  }

  async function listPosts(req, env, ctx) {
    const me = await auth(req, env, ctx), now = Date.now();
    const [rows, mine] = await Promise.all([
      env.DB.prepare(
        'SELECT p.id, p.user_id, p.name, p.pitch, p.sector, p.stage, p.model, p.ask, p.metrics, p.landing_url, p.has_landing, p.questions, p.updated_at, p.hidden, ' +
        'pr.alias, pr.sector AS author_sector, u.plan, u.plan_until, ' +
        '(SELECT COUNT(*) FROM feedback f WHERE f.post_id = p.id AND f.hidden = 0) AS n, ' +
        "(SELECT COUNT(*) FROM feedback f WHERE f.post_id = p.id AND f.hidden = 0 AND f.verdict = 'yes') AS yes, " +
        'EXISTS (SELECT 1 FROM feedback f WHERE f.post_id = p.id AND f.author_id = ?1) AS done, ' +
        '(SELECT COALESCE(SUM(c.delta), 0) FROM credits c WHERE c.user_id = p.user_id) AS owner_credits, ' +
        "(SELECT COUNT(*) FROM credits c WHERE c.user_id = p.user_id AND c.reason = 'receive' AND c.at >= ?2) AS owner_month " +
        'FROM posts p JOIN users u ON u.id = p.user_id LEFT JOIN profiles pr ON pr.user_id = p.user_id ' +
        "WHERE (p.hidden = 0 OR p.user_id = ?1) AND NOT EXISTS (SELECT 1 FROM reports r WHERE r.reporter_id = ?1 AND r.kind = 'post' AND r.target_id = p.id) " +
        'ORDER BY p.updated_at DESC LIMIT 200'
      ).bind(me.id, monthStart(now)).all(),
      env.DB.prepare('SELECT sector FROM profiles WHERE user_id = ?').bind(me.id).first(),
    ]);
    const mySector = (mine && mine.sector) || '';
    const items = [];
    for (const r of rows.results || []) {
      const paused = pauseOf(r.hidden, r.owner_credits, r.owner_month, planOf(r, now));
      const own = r.user_id === me.id;
      if (paused && !own && !r.done) continue;            // en pausa: no se ofrece para opinar
      const o = postOut(r, me.id);
      if (own) o.paused = paused;
      items.push(o);
    }
    // Primero lo que puedes opinar: los que menos opiniones tienen, luego tu sector, luego los que más esperan.
    const rank = (x) => (x.own ? 1 : x.done ? 2 : 0);
    const same = (x) => (mySector && x.sector === mySector ? 1 : 0);
    items.sort((a, b) => rank(a) - rank(b) || (rank(a) === 0 ? (a.feedback.n - b.feedback.n) || (same(b) - same(a)) || (a.at - b.at) : (b.at - a.at)));
    return { data: { items } };
  }

  async function postDetail(req, env, ctx, id) {
    const me = await auth(req, env, ctx);
    const r = await env.DB.prepare(
      'SELECT p.*, pr.alias, pr.sector AS author_sector, ' +
      '(SELECT COUNT(*) FROM feedback f WHERE f.post_id = p.id AND f.hidden = 0) AS n, ' +
      "(SELECT COUNT(*) FROM feedback f WHERE f.post_id = p.id AND f.hidden = 0 AND f.verdict = 'yes') AS yes, " +
      'EXISTS (SELECT 1 FROM feedback f WHERE f.post_id = p.id AND f.author_id = ?2) AS done ' +
      'FROM posts p LEFT JOIN profiles pr ON pr.user_id = p.user_id WHERE p.id = ?1'
    ).bind(id, me.id).first();
    if (!r || (r.hidden && r.user_id !== me.id)) fail(404, 'not_found', 'Este proyecto ya no está publicado.');
    return { data: Object.assign(postOut(r, me.id), { survey: parseList(r.questions) }) };
  }

  async function publish(req, env, ctx) {
    const me = await auth(req, env, ctx), now = Date.now(), plan = planOf(me, now);
    const rl = await bucket('pub', me.id);
    if (await overLimit(env, rl, 30, HOUR)) tooMany(60);
    const b = await readBody(req, MAX_POST_BODY);
    const name = txt(b.name, 80);
    if (name.length < 2) fail(422, 'name', 'Tu proyecto necesita un nombre: ponlo en el Panel o en el generador de landings.');
    const url = String(b.landingUrl || '').trim();
    const landingUrl = /^https:\/\/[^\s"'<>]{4,200}$/i.test(url) ? url : '';
    if (url && !landingUrl) fail(422, 'url', 'La dirección de tu landing debe empezar por https:// (máximo 200 caracteres).');
    const sector = SLUG_RE.test(String(b.sector || '')) ? String(b.sector) : '';
    const p = {
      name, pitch: txt(b.pitch, 240), sector,
      stage: pick(String(b.stage || ''), STAGES), model: pick(String(b.model || ''), MODELS),
      ask: JSON.stringify(list(b.ask, ASKS, 5)), metrics: JSON.stringify(cleanMetrics(b.metrics)),
      landingUrl, questions: JSON.stringify(cleanQuestions(b.questions)),
    };
    const html = cleanLanding(b.landingHtml);
    await note(env, rl);
    await ensureWelcome(env, me.id, now);

    let id = ID_RE.test(String(b.id || '')) ? String(b.id) : '';
    if (id) {
      const ex = await env.DB.prepare('SELECT user_id FROM posts WHERE id = ?').bind(id).first();
      if (ex && ex.user_id !== me.id) fail(403, 'not_yours', 'Ese proyecto no es tuyo.');
      if (!ex) id = '';
    }
    const landing = (pid) => (html
      ? env.DB.prepare('INSERT INTO post_landing (post_id, html) VALUES (?, ?) ON CONFLICT(post_id) DO UPDATE SET html = excluded.html').bind(pid, html)
      : env.DB.prepare('DELETE FROM post_landing WHERE post_id = ?').bind(pid));
    if (id) {
      await env.DB.batch([
        env.DB.prepare('UPDATE posts SET name = ?, pitch = ?, sector = ?, stage = ?, model = ?, ask = ?, metrics = ?, landing_url = ?, questions = ?, has_landing = ?, updated_at = ? WHERE id = ? AND user_id = ?')
          .bind(p.name, p.pitch, p.sector, p.stage, p.model, p.ask, p.metrics, p.landingUrl, p.questions, html ? 1 : 0, now, id, me.id),
        landing(id),
      ]);
      return { data: { id, at: now } };
    }
    const c = await env.DB.prepare('SELECT COUNT(*) AS n FROM posts WHERE user_id = ?').bind(me.id).first();
    if (plan.projects != null && c.n >= plan.projects) {
      fail(403, 'plan_limit', 'Tu plan ' + plan.name + ' permite ' + plan.projects + (plan.projects === 1 ? ' proyecto publicado' : ' proyectos publicados') + ' a la vez. Retira uno para publicar otro.');
    }
    id = newId();
    await env.DB.batch([
      env.DB.prepare('INSERT INTO posts (id, user_id, name, pitch, sector, stage, model, ask, metrics, landing_url, questions, has_landing, seen_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(id, me.id, p.name, p.pitch, p.sector, p.stage, p.model, p.ask, p.metrics, p.landingUrl, p.questions, html ? 1 : 0, now, now, now),
      landing(id),
    ]);
    return { status: 201, data: { id, at: now } };
  }

  async function unpublish(req, env, ctx, id) {
    const me = await auth(req, env, ctx);
    const r = await env.DB.prepare('SELECT user_id FROM posts WHERE id = ?').bind(id).first();
    if (!r) return { data: { ok: true } };
    if (r.user_id !== me.id) fail(403, 'not_yours', 'Ese proyecto no es tuyo.');
    await env.DB.batch([
      env.DB.prepare("DELETE FROM reports WHERE (kind = 'post' AND target_id = ?) OR (kind = 'feedback' AND target_id IN (SELECT id FROM feedback WHERE post_id = ?))").bind(id, id),
      env.DB.prepare('DELETE FROM feedback WHERE post_id = ?').bind(id),
      env.DB.prepare('DELETE FROM post_landing WHERE post_id = ?').bind(id),
      env.DB.prepare('DELETE FROM posts WHERE id = ?').bind(id),
    ]);
    return { data: { ok: true } };
  }

  async function landing(req, env, ctx, id) {
    const me = await auth(req, env, ctx);
    const r = await env.DB.prepare('SELECT p.user_id, p.hidden, l.html FROM posts p LEFT JOIN post_landing l ON l.post_id = p.id WHERE p.id = ?').bind(id).first();
    if (!r || (r.hidden && r.user_id !== me.id)) fail(404, 'not_found', 'Este proyecto ya no está publicado.');
    return { data: { html: r.html || '' } };
  }

  async function listFeedback(req, env, ctx, id) {
    const me = await auth(req, env, ctx), now = Date.now();
    const p = await env.DB.prepare('SELECT user_id, sector, questions, seen_at FROM posts WHERE id = ?').bind(id).first();
    if (!p) fail(404, 'not_found', 'Este proyecto ya no está publicado.');
    if (p.user_id !== me.id) fail(403, 'not_yours', 'Solo el autor del proyecto ve sus opiniones.');
    const rows = await env.DB.prepare(
      'SELECT f.id, f.verdict, f.ratings, f.text, f.answers, f.helpful, f.created_at, pr.alias, pr.sector AS author_sector ' +
      'FROM feedback f LEFT JOIN profiles pr ON pr.user_id = f.author_id WHERE f.post_id = ? AND f.hidden = 0 ORDER BY f.created_at DESC LIMIT 200'
    ).bind(id).all();
    const items = (rows.results || []).map((r) => ({
      id: r.id, author: { alias: r.alias || '', sector: r.author_sector || '' },
      sameSector: !!(p.sector && r.author_sector === p.sector),
      verdict: r.verdict, ratings: parseObj(r.ratings, {}), text: r.text, answers: parseObj(r.answers, {}),
      helpful: !!r.helpful, new: r.created_at > p.seen_at, at: r.created_at,
    }));
    await env.DB.prepare('UPDATE posts SET seen_at = ? WHERE id = ?').bind(now, id).run();
    return { data: { items, survey: parseList(p.questions) } };
  }

  async function addFeedback(req, env, ctx, id) {
    const me = await auth(req, env, ctx), now = Date.now();
    const rl = await bucket('fbk', me.id);
    if (await overLimit(env, rl, 30, HOUR)) tooMany(60);
    const b = await readBody(req);
    const p = await env.DB.prepare('SELECT p.id, p.user_id, p.hidden, p.questions, u.plan, u.plan_until FROM posts p JOIN users u ON u.id = p.user_id WHERE p.id = ?').bind(id).first();
    if (!p || p.hidden) fail(404, 'not_found', 'Este proyecto ya no está publicado.');
    if (p.user_id === me.id) fail(403, 'own', 'No puedes opinar sobre tu propio proyecto.');
    const verdict = pick(String(b.verdict || ''), VERDICTS);
    if (!verdict) fail(422, 'verdict', 'Elige si lo usarías: sí, quizás o no.');
    const ratings = {};
    if (b.ratings && typeof b.ratings === 'object') for (const k of RATINGS) { const n = Number(b.ratings[k]); if (Number.isInteger(n) && n >= 1 && n <= 5) ratings[k] = n; }
    const text = txt(b.text, 600);
    if (text.length < CREDITS.min_text) fail(422, 'text', 'Escribe al menos ' + CREDITS.min_text + ' caracteres: qué te convence, qué cambiarías y por qué.');
    const answers = cleanAnswers(parseList(p.questions), b.answers);
    await note(env, rl);
    const dup = await env.DB.prepare('SELECT 1 AS x FROM feedback WHERE post_id = ? AND author_id = ?').bind(id, me.id).first();
    if (dup) fail(409, 'duplicate', 'Ya diste tu opinión sobre este proyecto. ¡Gracias!');

    await ensureWelcome(env, me.id, now);
    const ownerPlan = planOf(p, now), cap = ownerPlan.fb_month == null ? 1e9 : ownerPlan.fb_month;
    const earned = (await earnedToday(env, me.id, now)) < CREDITS.earn_day ? CREDITS.give : 0;
    const fid = newId();
    // Una sola transacción: la opinión solo entra si el autor del proyecto aún tiene crédito y cupo del mes.
    const res = await env.DB.batch([
      env.DB.prepare(
        'INSERT INTO feedback (id, post_id, author_id, verdict, ratings, text, answers, created_at) SELECT ?, ?, ?, ?, ?, ?, ?, ? ' +
        'WHERE (SELECT COALESCE(SUM(delta), 0) FROM credits WHERE user_id = ?) >= ? ' +
        "AND (SELECT COUNT(*) FROM credits WHERE user_id = ? AND reason = 'receive' AND at >= ?) < ? " +
        'AND NOT EXISTS (SELECT 1 FROM feedback WHERE post_id = ? AND author_id = ?)'
      ).bind(fid, id, me.id, verdict, JSON.stringify(ratings), text, JSON.stringify(answers), now, p.user_id, CREDITS.receive, p.user_id, monthStart(now), cap, id, me.id),
      env.DB.prepare("INSERT INTO credits (user_id, delta, reason, ref, at) SELECT ?, ?, 'receive', ?, ? WHERE EXISTS (SELECT 1 FROM feedback WHERE id = ?)").bind(p.user_id, -CREDITS.receive, fid, now, fid),
      env.DB.prepare("INSERT INTO credits (user_id, delta, reason, ref, at) SELECT ?, ?, 'give', ?, ? WHERE ? > 0 AND EXISTS (SELECT 1 FROM feedback WHERE id = ?)").bind(me.id, earned, fid, now, earned, fid),
    ]);
    if (!res[0] || !res[0].meta || !res[0].meta.changes) {
      fail(409, 'paused', 'Este proyecto está en pausa ahora mismo: su autor necesita créditos o llegó al límite de su plan este mes. Prueba con otro.');
    }
    return { status: 201, data: { ok: true, id: fid, earned, capped: !earned, credits: await balance(env, me.id) } };
  }

  async function helpful(req, env, ctx, fid) {
    const me = await auth(req, env, ctx), now = Date.now();
    const r = await env.DB.prepare('SELECT f.author_id, f.helpful, f.hidden, p.user_id AS owner FROM feedback f JOIN posts p ON p.id = f.post_id WHERE f.id = ?').bind(fid).first();
    if (!r || r.hidden) fail(404, 'not_found', 'Esa opinión ya no existe.');
    if (r.owner !== me.id) fail(403, 'not_yours', 'Solo el autor del proyecto puede marcar una opinión como útil.');
    if (r.helpful) return { data: { ok: true, already: true } };
    await env.DB.batch([
      env.DB.prepare('UPDATE feedback SET helpful = 1 WHERE id = ?').bind(fid),
      env.DB.prepare("INSERT INTO credits (user_id, delta, reason, ref, at) SELECT ?, ?, 'helpful', ?, ? WHERE NOT EXISTS (SELECT 1 FROM credits WHERE reason = 'helpful' AND ref = ?)")
        .bind(r.author_id, CREDITS.helpful, fid, now, fid),
    ]);
    return { data: { ok: true } };
  }

  async function report(req, env, ctx) {
    const me = await auth(req, env, ctx), now = Date.now();
    const rl = await bucket('rep', me.id);
    if (await overLimit(env, rl, 20, DAY)) fail(429, 'too_many', 'Has enviado muchas denuncias hoy. Vuelve a intentarlo mañana.', { 'Retry-After': '86400' });
    const b = await readBody(req);
    const kind = pick(String(b.kind || ''), ['post', 'feedback']);
    if (!kind) fail(422, 'kind', 'Por ahora solo se pueden denunciar proyectos y opiniones.');
    const id = String(b.id || '');
    if (!ID_RE.test(id)) fail(404, 'not_found', 'No se encontró lo que quieres denunciar.');
    const reason = pick(String(b.reason || ''), REASONS) || 'otro';
    await note(env, rl);
    if (kind === 'post') {
      const p = await env.DB.prepare('SELECT user_id FROM posts WHERE id = ?').bind(id).first();
      if (!p) fail(404, 'not_found', 'Este proyecto ya no está publicado.');
      if (p.user_id === me.id) fail(403, 'own', 'No puedes denunciar tu propio proyecto.');
      await env.DB.batch([
        env.DB.prepare("INSERT OR IGNORE INTO reports (reporter_id, kind, target_id, reason, at) VALUES (?, 'post', ?, ?, ?)").bind(me.id, id, reason, now),
        env.DB.prepare("UPDATE posts SET hidden = 1 WHERE id = ? AND (SELECT COUNT(*) FROM reports WHERE kind = 'post' AND target_id = ?) >= ?").bind(id, id, HIDE_AT),
      ]);
    } else {
      const f = await env.DB.prepare('SELECT p.user_id AS owner FROM feedback f JOIN posts p ON p.id = f.post_id WHERE f.id = ?').bind(id).first();
      if (!f) fail(404, 'not_found', 'Esa opinión ya no existe.');
      if (f.owner !== me.id) fail(403, 'not_yours', 'Solo puedes denunciar opiniones sobre tu proyecto.');
      await env.DB.batch([
        env.DB.prepare("INSERT OR IGNORE INTO reports (reporter_id, kind, target_id, reason, at) VALUES (?, 'feedback', ?, ?, ?)").bind(me.id, id, reason, now),
        env.DB.prepare('UPDATE feedback SET hidden = 1 WHERE id = ?').bind(id),
      ]);
    }
    return { status: 201, data: { ok: true } };
  }

  /* ---------- RGPD ---------- */
  async function exportData(env, uid) {
    const [bal, mov, posts, given, received, reps] = await Promise.all([
      balance(env, uid),
      env.DB.prepare('SELECT delta, reason, at FROM credits WHERE user_id = ? ORDER BY at').bind(uid).all(),
      env.DB.prepare('SELECT p.*, l.html FROM posts p LEFT JOIN post_landing l ON l.post_id = p.id WHERE p.user_id = ? ORDER BY p.created_at').bind(uid).all(),
      env.DB.prepare('SELECT f.*, p.name AS post_name FROM feedback f JOIN posts p ON p.id = f.post_id WHERE f.author_id = ? ORDER BY f.created_at').bind(uid).all(),
      env.DB.prepare('SELECT f.*, p.name AS post_name FROM feedback f JOIN posts p ON p.id = f.post_id WHERE p.user_id = ? ORDER BY f.created_at').bind(uid).all(),
      env.DB.prepare('SELECT kind, reason, at FROM reports WHERE reporter_id = ? ORDER BY at').bind(uid).all(),
    ]);
    const op = (f) => ({ proyecto: f.post_name, veredicto: f.verdict, notas: parseObj(f.ratings, {}), comentario: f.text, respuestas_encuesta: parseObj(f.answers, {}), marcada_util: !!f.helpful, oculta: !!f.hidden, fecha: f.created_at });
    return {
      creditos: { saldo: bal, movimientos: (mov.results || []).map((m) => ({ cambio: m.delta, motivo: m.reason, fecha: m.at })) },
      proyectos_publicados: (posts.results || []).map((p) => ({
        id: p.id, nombre: p.name, frase: p.pitch, sector: p.sector, etapa: p.stage, modelo: p.model,
        pide_opinion_sobre: parseList(p.ask), metricas_declaradas: parseObj(p.metrics, null), direccion_landing: p.landing_url,
        encuesta: parseList(p.questions), landing_html: p.html || '', oculto_por_denuncias: !!p.hidden, creado: p.created_at, actualizado: p.updated_at,
      })),
      opiniones_dadas: (given.results || []).map(op),
      opiniones_recibidas: (received.results || []).map(op),   // sin datos de quien opinó
      denuncias_enviadas: (reps.results || []).map((r) => ({ tipo: r.kind, motivo: r.reason, fecha: r.at })),
    };
  }

  function deleteStatements(env, uid, now) {
    return [
      // Quien recibió opiniones de esta persona recupera el crédito que le costaron.
      env.DB.prepare("INSERT INTO credits (user_id, delta, reason, ref, at) SELECT p.user_id, ?, 'refund', f.id, ? FROM feedback f JOIN posts p ON p.id = f.post_id WHERE f.author_id = ? AND p.user_id <> ?").bind(CREDITS.receive, now, uid, uid),
      env.DB.prepare("DELETE FROM reports WHERE kind = 'feedback' AND target_id IN (SELECT id FROM feedback WHERE author_id = ? OR post_id IN (SELECT id FROM posts WHERE user_id = ?))").bind(uid, uid),
      env.DB.prepare("DELETE FROM reports WHERE reporter_id = ? OR (kind = 'post' AND target_id IN (SELECT id FROM posts WHERE user_id = ?))").bind(uid, uid),
      env.DB.prepare('DELETE FROM feedback WHERE author_id = ? OR post_id IN (SELECT id FROM posts WHERE user_id = ?)').bind(uid, uid),
      env.DB.prepare('DELETE FROM post_landing WHERE post_id IN (SELECT id FROM posts WHERE user_id = ?)').bind(uid),
      env.DB.prepare('DELETE FROM posts WHERE user_id = ?').bind(uid),
      env.DB.prepare('DELETE FROM credits WHERE user_id = ?').bind(uid),
    ];
  }

  return {
    routes: {
      'GET /v1/plans': plans,
      'GET /v1/community/me': communityMe,
      'GET /v1/community/posts': listPosts,
      'POST /v1/community/posts': publish,
      'POST /v1/community/reports': report,
    },
    paramRoutes: [
      ['GET', new RegExp('^/v1/community/posts/' + ID + '$'), postDetail],
      ['DELETE', new RegExp('^/v1/community/posts/' + ID + '$'), unpublish],
      ['GET', new RegExp('^/v1/community/posts/' + ID + '/landing$'), landing],
      ['GET', new RegExp('^/v1/community/posts/' + ID + '/feedback$'), listFeedback],
      ['POST', new RegExp('^/v1/community/posts/' + ID + '/feedback$'), addFeedback],
      ['POST', new RegExp('^/v1/community/feedback/' + ID + '/helpful$'), helpful],
    ],
    exportData, deleteStatements,
  };
}
