/* ValidLance · planes y límites (estructura preparada; los pagos aún no existen).
 *
 * - Hoy todo el mundo está en «free». Para probar otro plan a mano:
 *     UPDATE users SET plan = 'pro', plan_until = NULL WHERE email = '...';
 *   (plan_until es una fecha en milisegundos; NULL = sin fecha de fin).
 * - null en un límite significa «sin límite».
 * - Los créditos funcionan IGUAL en todos los planes: pagar nunca da
 *   opiniones sin darlas. Un plan solo cambia topes (proyectos, opiniones
 *   que puedes recibir al mes, chats…), nunca regala créditos.
 */

export const PLANS = {
  free: {
    id: 'free', name: 'Gratis', price_eur_month: 0,
    projects: 1,          // proyectos publicados a la vez
    fb_month: 10,         // opiniones que puedes recibir al mes (además, cada una cuesta 1 crédito)
    metrics: 'basic',     // basic: resumen y encuesta · full: + desglose por sector y descarga CSV
    seal: false,          // sello «Proyecto validado» (Fase 3)
    chats: 3,             // chats abiertos a la vez (Fase 4)
    matches_day: 3,       // propuestas de match al día (Fase 4)
    agents: false,        // agentes de IA especializados
    match_priority: false,
  },
  pro: {
    id: 'pro', name: 'Pro', price_eur_month: 5,
    projects: 3, fb_month: 40, metrics: 'full', seal: true,
    chats: null, matches_day: 10, agents: false, match_priority: false,
  },
  ultra: {
    id: 'ultra', name: 'Ultra', price_eur_month: null,   // precio por decidir
    projects: 3, fb_month: 40, metrics: 'full', seal: true,
    chats: null, matches_day: 20, agents: true, match_priority: true,
  },
};

// Reglas de créditos (iguales para todos los planes).
export const CREDITS = {
  welcome: 3,      // al entrar por primera vez en la comunidad
  give: 1,         // por cada opinión completa que das
  helpful: 1,      // extra si el autor marca tu opinión como útil
  receive: 1,      // lo que cuesta cada opinión que recibes
  earn_day: 5,     // máximo de opiniones al día que suman créditos (contra las trampas)
  min_text: 40,    // caracteres mínimos del comentario
};

export function planOf(u, now) {
  const id = u && PLANS[u.plan] ? u.plan : 'free';
  if (id !== 'free' && u.plan_until && u.plan_until < (now || Date.now())) return PLANS.free;
  return PLANS[id];
}

export function planOut(u, now) {
  const p = planOf(u, now);
  return { id: p.id, name: p.name, until: p.id !== 'free' && u && u.plan_until ? u.plan_until : null };
}

export function limitsOut(p) {
  const out = {};
  for (const k of ['projects', 'fb_month', 'metrics', 'seal', 'chats', 'matches_day', 'agents', 'match_priority']) out[k] = p[k];
  return out;
}

export function publicPlans() {
  return Object.keys(PLANS).map((k) => Object.assign({ limits: limitsOut(PLANS[k]) }, { id: PLANS[k].id, name: PLANS[k].name, price_eur_month: PLANS[k].price_eur_month, available: k === 'free' }));
}
